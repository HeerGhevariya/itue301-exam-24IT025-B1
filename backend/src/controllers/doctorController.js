const mongoose = require('mongoose')
const Doctor = require('../models/Doctor')

exports.listDoctors = async (req, res) => {
  const doctors = await Doctor.find()
    .select('name specialization consultationFee isAvailable')
    .sort({ name: 1 })

  return res.status(200).json({ success: true, data: { doctors } })
}

exports.toggleAvailability = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid doctor id.' })
  }
  const doctor = await Doctor.findById(req.params.id)
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' })
  }
  if (!doctor.userId || doctor.userId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You may only update your own availability.' })
  }

  doctor.isAvailable = !doctor.isAvailable
  await doctor.save()

  return res.status(200).json({
    success: true,
    data: { doctor: { id: doctor._id.toString(), isAvailable: doctor.isAvailable } },
  })
}
