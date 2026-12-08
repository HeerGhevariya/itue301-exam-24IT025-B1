const assert = require('node:assert/strict')
const test = require('node:test')
const Doctor = require('../src/models/Doctor')
const cache = require('../src/utils/cache')
const doctorController = require('../src/controllers/doctorController')

function createResponse() {
  return {
    headers: {},
    set(name, value) {
      this.headers[name] = value
      return this
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('doctor list is cached and availability updates invalidate it', async () => {
  const originalFind = Doctor.find
  const originalFindById = Doctor.findById
  const doctors = [{ name: 'Dr. Example', isAvailable: true }]
  let findCount = 0

  Doctor.find = () => ({
    select() {
      return this
    },
    lean() {
      return this
    },
    async sort() {
      findCount += 1
      return doctors
    },
  })

  try {
    cache.del('doctors:all')

    const firstResponse = createResponse()
    await doctorController.listDoctors({}, firstResponse)
    assert.equal(firstResponse.headers['X-Cache'], 'MISS')
    assert.match(firstResponse.headers['X-Response-Time-Ms'], /^\d+$/)

    const secondResponse = createResponse()
    await doctorController.listDoctors({}, secondResponse)
    assert.equal(secondResponse.headers['X-Cache'], 'HIT')
    assert.match(secondResponse.headers['X-Response-Time-Ms'], /^\d+$/)
    assert.equal(findCount, 1)

    const doctor = {
      _id: '507f1f77bcf86cd799439011',
      userId: 'patient-or-doctor-id',
      isAvailable: true,
      async save() {},
    }
    Doctor.findById = async () => doctor
    cache.set('doctors:all', doctors)

    const updateResponse = createResponse()
    await doctorController.toggleAvailability(
      {
        params: { id: '507f1f77bcf86cd799439011' },
        user: { id: doctor.userId },
      },
      updateResponse,
    )
    assert.equal(cache.get('doctors:all'), undefined)

    const refreshedResponse = createResponse()
    await doctorController.listDoctors({}, refreshedResponse)
    assert.equal(refreshedResponse.headers['X-Cache'], 'MISS')
    assert.match(refreshedResponse.headers['X-Response-Time-Ms'], /^\d+$/)
    assert.equal(findCount, 2)
  } finally {
    cache.del('doctors:all')
    Doctor.find = originalFind
    Doctor.findById = originalFindById
  }
})
