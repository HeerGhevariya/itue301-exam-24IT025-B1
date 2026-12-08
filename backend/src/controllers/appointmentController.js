const mongoose = require('mongoose')
const Appointment = require('../models/Appointment')
const User = require('../models/User')

const nextStatus = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
}

exports.bookAppointment = async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body
  const doctor = await User.findOne({ _id: doctorId, role: 'doctor' })
    .select('consultationFee isAvailable')

  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' })
  }
  if (!doctor.isAvailable) {
    return res.status(409).json({ success: false, message: 'This doctor is not currently available.' })
  }

  const existingAppointment = await Appointment.findOne({
    doctorId,
    date,
    timeSlot,
    status: { $nin: ['cancelled', 'completed'] },
  })
  if (existingAppointment) {
    return res.status(409).json({ success: false, message: 'This appointment slot is already booked.' })
  }

  const fee =
    visitType === 'video'
      ? Math.round((doctor.consultationFee || 0) * 0.8)
      : doctor.consultationFee || 0
  const appointment = await Appointment.create({
    patientId: req.user.id,
    doctorId,
    date,
    timeSlot,
    visitType,
    fee,
  })

  return res.status(201).json({ success: true, data: { appointment } })
}

exports.listMyAppointments = async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .populate('doctorId', 'name specialization')
    .sort({ date: 1, timeSlot: 1 })

  return res.status(200).json({ success: true, data: { appointments } })
}

async function findAppointment(id) {
  if (!mongoose.isValidObjectId(id)) {
    return null
  }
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
    return res.status(409).json({ success: false, message: 'Only booked appointments can be cancelled.' })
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
  if (appointment.doctorId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You may only update your own appointments.' })
  }

  const status = nextStatus[appointment.status]
  if (!status) {
    return res.status(409).json({ success: false, message: 'This appointment cannot move to another status.' })
  }
  appointment.status = status
  await appointment.save()

  return res.status(200).json({ success: true, data: { appointment } })
}
