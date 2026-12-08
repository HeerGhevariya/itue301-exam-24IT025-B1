const crypto = require('node:crypto')
const mongoose = require('mongoose')
const Appointment = require('../models/Appointment')
const Doctor = require('../models/Doctor')
const User = require('../models/User')
const appointmentEvents = require('../events/appointmentEvents')
const calculateAppointmentFee = require('../utils/calculateAppointmentFee')

const nextStatus = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
}

function addDoctorIdAliases(doctorById, doctor) {
  doctorById.set(doctor._id.toString(), doctor)
  if (doctor.userId) doctorById.set(doctor.userId.toString(), doctor)
}

async function findDoctorForUser(userId) {
  const linkedDoctor = await Doctor.findOne({ userId })
  if (linkedDoctor) return linkedDoctor

  const user = await User.findById(userId).select('name role')
  if (!user || user.role !== 'doctor') return null

  const matchingDoctors = await Doctor.find({ name: user.name }).limit(2)
  if (
    matchingDoctors.length !== 1 ||
    (matchingDoctors[0].userId &&
      matchingDoctors[0].userId.toString() !== userId)
  ) {
    return null
  }

  matchingDoctors[0].userId = user._id
  await matchingDoctors[0].save()
  return matchingDoctors[0]
}

async function repairMissingFees(appointments, fallbackDoctor, doctorByAppointmentId) {
  for (const appointment of appointments) {
    const appointmentDoctorId =
      appointment.doctorId?._id?.toString() || appointment.doctorId?.toString()
    const doctor =
      doctorByAppointmentId?.get(appointmentDoctorId) ||
      (appointment.doctorId?.consultationFee ? appointment.doctorId : fallbackDoctor)
    const hasFee = Number.isFinite(appointment.fee) && appointment.fee > 0
    const needsAppointmentNo = !appointment.appointmentNo
    const needsDoctorLink = !appointment.doctorId && fallbackDoctor
    if (hasFee && !needsAppointmentNo && !needsDoctorLink) continue

    if (!hasFee) {
      appointment.fee = calculateAppointmentFee(
        doctor?.consultationFee,
        appointment.visitType,
      )
    }
    if (needsAppointmentNo) {
      appointment.appointmentNo = `MS${Date.now()}${crypto.randomInt(100000, 1000000)}`
    }
    if (needsDoctorLink || (doctor && doctor.userId?.toString() === appointmentDoctorId)) {
      appointment.doctorId = doctor._id
    }
    await appointment.save()
  }
}

exports.bookAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body
  let patientId = req.user.id
  if (req.user.role === 'admin' && req.body.patientId !== undefined) {
    if (!mongoose.isValidObjectId(req.body.patientId)) {
      return res.status(400).json({ success: false, message: 'Invalid patient id.' })
    }

    const patient = await User.findById(req.body.patientId).select('role')
    if (!patient || patient.role !== 'patient') {
      return res.status(400).json({ success: false, message: 'Patient not found.' })
    }
    patientId = patient._id
  }

  const doctor = await Doctor.findById(doctorId)
    .select('name consultationFee isAvailable')

  if (!doctor) {
    return res.status(400).json({ success: false, message: 'Doctor not found.' })
  }
  if (!doctor.isAvailable) {
    return res.status(400).json({ success: false, message: 'This doctor is not currently available.' })
  }

  if (
    !Number.isFinite(doctor.consultationFee) ||
    doctor.consultationFee < 100 ||
    doctor.consultationFee > 5000
  ) {
    return res.status(409).json({
      success: false,
      message: 'This doctor does not have a valid consultation fee configured.',
    })
  }

  const existingAppointment = await Appointment.findOne({
    doctorId,
    date: new Date(`${date}T00:00:00.000Z`),
    timeSlot,
    status: { $ne: 'cancelled' },
  })
  if (existingAppointment) {
    return res.status(409).json({ success: false, message: 'This appointment slot is already booked.' })
  }

  const fee = calculateAppointmentFee(doctor.consultationFee, visitType)
  const appointment = await Appointment.create({
    appointmentNo: `MS${Date.now()}${crypto.randomInt(100000, 1000000)}`,
    patientId,
    doctorId,
    date: new Date(`${date}T00:00:00.000Z`),
    timeSlot,
    visitType,
    fee,
  })

  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
  })

  return res.status(201).json({ success: true, data: { appointment } })
}

async function listAllAppointments(res) {
  const appointments = await Appointment.find()
    .populate('doctorId', 'name specialization consultationFee')
    .populate('patientId', 'name phone')
    .sort({ date: -1 })

  await repairMissingFees(appointments, null, new Map())
  return res.status(200).json({ success: true, data: { appointments } })
}

exports.listMyAppointments = async (req, res) => {
  if (req.user.role === 'admin') return listAllAppointments(res)

  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1 })

  const appointmentDoctorIds = appointments.map((appointment) => appointment.doctorId.toString())
  const doctors = await Doctor.find({
    $or: [
      { _id: { $in: appointmentDoctorIds } },
      { userId: { $in: appointmentDoctorIds } },
    ],
  }).select('name specialization consultationFee userId')
  const doctorById = new Map()
  for (const doctor of doctors) addDoctorIdAliases(doctorById, doctor)

  await repairMissingFees(appointments, null, doctorById)
  const appointmentsWithDoctors = appointments.map((appointment) => ({
    ...appointment.toObject(),
    doctorId:
      doctorById.get(appointment.doctorId.toString()) || appointment.doctorId,
  }))
  return res.status(200).json({
    success: true,
    data: { appointments: appointmentsWithDoctors },
  })
}

exports.listDoctorAppointments = async (req, res) => {
  if (req.user.role === 'admin') return listAllAppointments(res)

  const doctor = await findDoctorForUser(req.user.id)
  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: 'No unique doctor profile is linked to this account.',
    })
  }

  const appointments = await Appointment.find({
    doctorId: { $in: [doctor._id, req.user.id] },
  })
    .populate('doctorId', 'consultationFee')
    .populate('patientId', 'name phone')
    .sort({ date: 1, timeSlot: 1 })

  await repairMissingFees(appointments, doctor.consultationFee)
  return res.status(200).json({ success: true, data: { appointments } })
}

async function findAppointment(id) {
  return Appointment.findById(id)
}

exports.cancelAppointment = async (req, res) => {
  const appointment = await findAppointment(req.params.id)
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' })
  }
  if (
    req.user.role !== 'admin' &&
    appointment.patientId.toString() !== req.user.id
  ) {
    return res.status(403).json({ success: false, message: 'You may only cancel your own appointment.' })
  }
  if (appointment.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' })
  }

  appointment.status = 'cancelled'
  await appointment.save()
  return res.status(200).json({ success: true, data: { appointment } })
}

exports.advanceStatus = async (req, res) => {
  const appointment = await findAppointment(req.params.id)
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' })
  }
  if (req.user.role !== 'admin') {
    const doctor = await findDoctorForUser(req.user.id)
    const appointmentDoctorId = appointment.doctorId.toString()
    if (
      !doctor ||
      (appointmentDoctorId !== doctor._id.toString() &&
        appointmentDoctorId !== req.user.id)
    ) {
      return res.status(403).json({ success: false, message: 'You may only update your own appointments.' })
    }
  }

  const next = nextStatus[appointment.status]
  const requestedStatus = req.body?.status
  if (!next || (requestedStatus !== undefined && requestedStatus !== next)) {
    return res.status(400).json({ success: false, message: 'Appointment status must advance one step at a time.' })
  }
  appointment.status = next
  await appointment.save()

  return res.status(200).json({ success: true, data: { appointment } })
}
