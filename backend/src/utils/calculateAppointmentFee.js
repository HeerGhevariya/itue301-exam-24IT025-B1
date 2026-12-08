module.exports = function calculateAppointmentFee(consultationFee, visitType) {
  if (
    !Number.isFinite(consultationFee) ||
    consultationFee < 100 ||
    consultationFee > 5000
  ) {
    throw new RangeError('Doctor consultation fee must be between 100 and 5000.')
  }

  return visitType === 'video'
    ? Math.round(consultationFee * 0.8)
    : consultationFee
}
