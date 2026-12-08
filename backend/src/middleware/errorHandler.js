module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error)
  }

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((validationError) => validationError.message)
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors,
    })
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0]
    const message = field
      ? `A record with this ${field} already exists.`
      : 'A record with this value already exists.'
    return res.status(409).json({ success: false, message })
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${error.path}.`,
    })
  }

  const status =
    Number.isInteger(error.status) && error.status >= 400 && error.status < 500
      ? 400
      : 500
  const message =
    status === 500 ? 'Internal server error.' : 'Invalid request.'

  if (status === 500) {
    console.error('Request failed:', error.message)
  }

  return res.status(status).json({ success: false, message })
}
