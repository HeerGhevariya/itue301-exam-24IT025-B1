const mongoose = require('mongoose')
const User = require('../models/User')

exports.listDoctors = async (req, res) => {
  const doctors = await User.find({ role: 'doctor' })
    .select('name specialization consultationFee isAvailable')
    .sort({ name: 1 })

  return res.status(200).json({ success: true, data: { doctors } })
}

exports.toggleAvailability = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid doctor id.' })
  }
  if (req.user.id !== new mongoose.Types.ObjectId(req.params.id).toString()) {
    return res.status(403).json({ success: false, message: 'You may only update your own availability.' })
  }

  const doctor = await User.findOne({ _id: req.params.id, role: 'doctor' })
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' })
  }

  doctor.isAvailable = !doctor.isAvailable
  await doctor.save()

  return res.status(200).json({
    success: true,
    data: { doctor: { id: doctor._id.toString(), isAvailable: doctor.isAvailable } },
  })
}
