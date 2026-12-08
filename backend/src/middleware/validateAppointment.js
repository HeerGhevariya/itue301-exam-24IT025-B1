const mongoose = require('mongoose')

const allowedTimeSlots = new Set([
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
])
const allowedVisitTypes = new Set(['in-person', 'video'])

function utcDateString(date) {
  return date.toISOString().slice(0, 10)
}

module.exports = function validateAppointment(req, res, next) {
  const body = req.body
  const validDateFormat =
    typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
  const parsedDate = validDateFormat ? new Date(`${body.date}T00:00:00.000Z`) : null
  const isValidDate =
    parsedDate &&
    !Number.isNaN(parsedDate.getTime()) &&
    utcDateString(parsedDate) === body.date
  const today = utcDateString(new Date())

  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !mongoose.isValidObjectId(body.doctorId) ||
    !isValidDate ||
    body.date < today ||
    !allowedTimeSlots.has(body.timeSlot) ||
    (body.visitType !== undefined && !allowedVisitTypes.has(body.visitType))
  ) {
    return res.status(400).json({
      success: false,
      message: 'Provide a valid doctorId, non-past date, timeSlot, and visitType.',
    })
  }

  return next()
}
