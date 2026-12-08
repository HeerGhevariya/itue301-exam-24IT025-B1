const assert = require('node:assert/strict')
const test = require('node:test')
const validateAppointment = require('../src/middleware/validateAppointment')

const validBody = () => ({
  doctorId: '507f1f77bcf86cd799439011',
  date: new Date().toISOString().slice(0, 10),
  timeSlot: '09:00',
  visitType: 'in-person',
})

function runValidation(body) {
  let statusCode
  let responseBody
  let nextCalled = false
  const res = {
    status(code) {
      statusCode = code
      return this
    },
    json(payload) {
      responseBody = payload
      return this
    },
  }

  validateAppointment({ body }, res, () => {
    nextCalled = true
  })

  return { statusCode, responseBody, nextCalled }
}

test('accepts a valid appointment without rejecting it downstream', () => {
  const result = runValidation(validBody())

  assert.equal(result.nextCalled, true)
  assert.equal(result.statusCode, undefined)
})

test('rejects invalid doctor ids before calling next', () => {
  const result = runValidation({ ...validBody(), doctorId: 'not-an-object-id' })

  assert.equal(result.statusCode, 400)
  assert.equal(result.responseBody.success, false)
  assert.equal(result.nextCalled, false)
})

test('rejects malformed, past, and impossible dates', () => {
  for (const date of ['yesterday', '2000-01-01', '2026-02-31']) {
    const result = runValidation({ ...validBody(), date })
    assert.equal(result.statusCode, 400, `expected ${date} to be rejected`)
    assert.equal(result.nextCalled, false)
  }
})

test('rejects unsupported appointment slots and visit types', () => {
  for (const body of [
    { ...validBody(), timeSlot: '13:00' },
    { ...validBody(), visitType: 'phone' },
  ]) {
    const result = runValidation(body)
    assert.equal(result.statusCode, 400)
    assert.equal(result.nextCalled, false)
  }
})

test('allows visit type to use the schema default when omitted', () => {
  const body = validBody()
  delete body.visitType

  const result = runValidation(body)
  assert.equal(result.nextCalled, true)
  assert.equal(result.statusCode, undefined)
})
