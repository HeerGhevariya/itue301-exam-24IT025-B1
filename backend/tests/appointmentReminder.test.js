const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const test = require('node:test')
const Appointment = require('../src/models/Appointment')
const Doctor = require('../src/models/Doctor')
const appointmentEvents = require('../src/events/appointmentEvents')
const requestLogger = require('../src/middleware/requestLogger')
require('../src/listeners/reminderListener')
const appointmentController = require('../src/controllers/appointmentController')

test('booking responds before the simulated reminder completes', async () => {
  const originalFindById = Doctor.findById
  const originalCreate = Appointment.create
  const originalFindOne = Appointment.findOne
  const originalLog = console.log
  const logs = []
  let emittedAppointment
  const captureAppointment = (appointment) => {
    emittedAppointment = appointment
  }
  appointmentEvents.once('appointment-booked', captureAppointment)
  console.log = (...args) => logs.push(args.join(' '))
  Doctor.findById = () => ({
    select: async () => ({
      name: 'Dr. Example',
      consultationFee: 1000,
      isAvailable: true,
    }),
  })
  Appointment.findOne = async () => null
  Appointment.create = async (data) => data

  try {
    const response = Object.assign(new EventEmitter(), {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code
        return this
      },
      json(body) {
        this.body = body
        this.emit('finish')
        return this
      },
    })
    requestLogger(
      { method: 'POST', originalUrl: '/api/v1/appointments' },
      response,
      () => {},
    )
    const startedAt = Date.now()
    await appointmentController.bookAppointment(
      {
        body: {
          doctorId: '507f191e810c19729de860ea',
          date: '2027-01-01',
          timeSlot: '09:00',
          visitType: 'in-person',
        },
        user: { id: '507f1f77bcf86cd799439011' },
      },
      response,
    )

    assert.equal(response.statusCode, 201)
    assert.ok(Date.now() - startedAt < 1000)
    assert.equal(emittedAppointment.appointmentNo, response.body.data.appointment.appointmentNo)
    assert.equal(emittedAppointment.doctorName, 'Dr. Example')
    assert.equal(emittedAppointment.date.toISOString(), '2027-01-01T00:00:00.000Z')
    assert.equal(emittedAppointment.timeSlot, '09:00')
    const reminderStart = logs.findIndex((line) => line.includes('[REMINDER] start'))
    const requestComplete = logs.findIndex((line) =>
      line.includes('[POST] [/api/v1/appointments] [201]'),
    )
    assert.ok(reminderStart >= 0)
    assert.ok(requestComplete > reminderStart)
    assert.equal(logs.some((line) => line.includes('[REMINDER] done')), false)
    await new Promise((resolve) => setTimeout(resolve, 2100))
    const reminderDone = logs.findIndex((line) => line.includes('[REMINDER] done'))
    assert.ok(reminderDone > requestComplete)
  } finally {
    console.log = originalLog
    Doctor.findById = originalFindById
    Appointment.create = originalCreate
    Appointment.findOne = originalFindOne
    appointmentEvents.removeListener('appointment-booked', captureAppointment)
  }
})
