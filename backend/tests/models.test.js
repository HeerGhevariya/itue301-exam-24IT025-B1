const assert = require('node:assert/strict')
const test = require('node:test')
const Appointment = require('../src/models/Appointment')
const Doctor = require('../src/models/Doctor')
const User = require('../src/models/User')

test('User schema validates required fields, phone format, and defaults', () => {
  const missingRequired = new User().validateSync()
  assert.ok(missingRequired.errors.name)
  assert.ok(missingRequired.errors.email)
  assert.ok(missingRequired.errors.password)
  assert.equal(User.schema.options.timestamps, true)

  const invalidPhone = new User({
    name: 'Test Patient',
    email: 'patient@example.com',
    password: 'hashed-password',
    phone: '12345',
  }).validateSync()
  assert.ok(invalidPhone.errors.phone)

  const user = new User({
    name: 'Test Patient',
    email: 'PATIENT@example.com',
    password: 'hashed-password',
  })
  assert.equal(user.role, 'patient')
  assert.equal(User.schema.path('password').options.select, false)
  assert.equal(User.schema.path('email').options.lowercase, true)
  assert.equal(User.schema.path('email').options.unique, true)
})

test('Doctor schema enforces consultation fee bounds and defaults availability', () => {
  assert.ok(new Doctor({
    name: 'Test Doctor',
    specialization: 'Cardiology',
    consultationFee: 99,
  }).validateSync().errors.consultationFee)
  assert.ok(new Doctor({
    name: 'Test Doctor',
    specialization: 'Cardiology',
    consultationFee: 5001,
  }).validateSync().errors.consultationFee)

  const doctor = new Doctor({
    name: 'Test Doctor',
    specialization: 'Cardiology',
    consultationFee: 100,
  })
  assert.equal(doctor.isAvailable, true)
  assert.equal(Doctor.schema.options.timestamps, true)
})

test('Appointment schema persists appointment number, references, enums, dates, and indexes', () => {
  const patientId = '507f1f77bcf86cd799439011'
  const doctorId = '507f191e810c19729de860ea'
  const invalid = new Appointment({
    appointmentNo: 'MS123',
    patientId,
    doctorId,
    date: new Date('2027-01-01T00:00:00.000Z'),
    timeSlot: '13:00',
  }).validateSync()
  assert.ok(invalid.errors.timeSlot)

  const appointment = new Appointment({
    appointmentNo: 'MS123',
    patientId,
    doctorId,
    date: new Date('2027-01-01T00:00:00.000Z'),
    timeSlot: '09:00',
  })
  assert.equal(appointment.visitType, 'in-person')
  assert.equal(appointment.status, 'booked')
  assert.equal(Appointment.schema.path('appointmentNo').options.required, true)
  assert.equal(Appointment.schema.path('appointmentNo').options.unique, true)
  assert.equal(Appointment.schema.path('doctorId').options.ref, 'Doctor')
  assert.equal(Appointment.schema.path('date').instance, 'Date')
  assert.equal(Appointment.schema.path('fee').options.required, true)
  assert.equal(new Appointment({
    appointmentNo: 'MS124',
    patientId,
    doctorId,
    date: new Date('2027-01-01T00:00:00.000Z'),
    timeSlot: '09:00',
    fee: 0,
  }).validateSync().errors.fee.kind, 'min')
  assert.equal(Appointment.schema.options.timestamps, true)

  const indexes = Appointment.schema.indexes().map(([fields]) => fields)
  assert.ok(indexes.some((fields) =>
    fields.doctorId === 1 && fields.date === 1 && fields.timeSlot === 1,
  ))
  assert.ok(indexes.some((fields) => fields.patientId === 1 && fields.date === -1))
})