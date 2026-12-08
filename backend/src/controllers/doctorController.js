const mongoose = require('mongoose')
const Doctor = require('../models/Doctor')
const cache = require('../utils/cache')

exports.listDoctors = async (req, res) => {
  const startedAt = Date.now()
  const cachedDoctors = cache.get('doctors:all')
  if (cachedDoctors) {
    res.set('X-Cache', 'HIT')
    res.set('X-Response-Time-Ms', String(Date.now() - startedAt))
    return res.status(200).json({ success: true, data: { doctors: cachedDoctors } })
  }

  const doctors = await Doctor.find()
    .select('name specialization consultationFee isAvailable')
    .lean()
    .sort({ name: 1 })

  cache.set('doctors:all', doctors)
  res.set('X-Cache', 'MISS')
  res.set('X-Response-Time-Ms', String(Date.now() - startedAt))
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
  if (
    req.user.role !== 'admin' &&
    (!doctor.userId || doctor.userId.toString() !== req.user.id)
  ) {
    return res.status(403).json({ success: false, message: 'You may only update your own availability.' })
  }

  doctor.isAvailable = !doctor.isAvailable
  await doctor.save()
  cache.del('doctors:all')

  return res.status(200).json({
    success: true,
    data: { doctor: { id: doctor._id.toString(), isAvailable: doctor.isAvailable } },
  })
}
