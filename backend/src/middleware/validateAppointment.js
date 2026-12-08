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

function localDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

module.exports = function validateAppointment(req, res, next) {
  const body = req.body
  const validDateFormat =
    typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
  const parsedDate = validDateFormat ? new Date(`${body.date}T00:00:00`) : null
  const isValidDate =
    parsedDate &&
    !Number.isNaN(parsedDate.getTime()) &&
    localDateString(parsedDate) === body.date

  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !mongoose.isValidObjectId(body.doctorId) ||
    !isValidDate ||
    body.date < localDateString(new Date()) ||
    !allowedTimeSlots.has(body.timeSlot) ||
    !allowedVisitTypes.has(body.visitType)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Provide a valid doctorId, non-past date, timeSlot, and visitType.',
    })
  }

  return next()
}
