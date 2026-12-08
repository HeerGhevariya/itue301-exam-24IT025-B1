const crypto = require('node:crypto')
const mongoose = require('mongoose')
const Appointment = require('../models/Appointment')
const Doctor = require('../models/Doctor')

const nextStatus = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
}

exports.bookAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body
  const doctor = await Doctor.findById(doctorId)
    .select('consultationFee isAvailable')

  if (!doctor) {
    return res.status(400).json({ success: false, message: 'Doctor not found.' })
  }
  if (!doctor.isAvailable) {
    return res.status(400).json({ success: false, message: 'This doctor is not currently available.' })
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

  const fee =
    visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee
  const appointment = await Appointment.create({
    appointmentNo: `MS${Date.now()}${crypto.randomInt(100000, 1000000)}`,
    patientId: req.user.id,
    doctorId,
    date: new Date(`${date}T00:00:00.000Z`),
    timeSlot,
    visitType,
    fee,
  })

  return res.status(201).json({ success: true, data: { appointment } })
}

exports.listMyAppointments = async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .populate('doctorId', 'name specialization')
    .sort({ date: -1 })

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
  if (appointment.patientId.toString() !== req.user.id) {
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
  const doctor = await Doctor.findOne({ userId: req.user.id }).select('_id')
  if (!doctor || appointment.doctorId.toString() !== doctor._id.toString()) {
    return res.status(403).json({ success: false, message: 'You may only update your own appointments.' })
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
