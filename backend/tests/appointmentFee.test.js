const assert = require('node:assert/strict')
const test = require('node:test')
const calculateAppointmentFee = require('../src/utils/calculateAppointmentFee')

test('calculates in-person and video appointment fees from the doctor rate', () => {
  assert.equal(calculateAppointmentFee(1000, 'in-person'), 1000)
  assert.equal(calculateAppointmentFee(1000, 'video'), 800)
  assert.equal(calculateAppointmentFee(1200, 'in-person'), 1200)
  assert.equal(calculateAppointmentFee(1200, 'video'), 960)
  assert.equal(calculateAppointmentFee(101, 'video'), 81)
})

test('rejects doctor fees outside the configured fee range', () => {
  for (const fee of [0, 99, 5001, Number.NaN]) {
    assert.throws(() => calculateAppointmentFee(fee, 'in-person'), RangeError)
  }
})
