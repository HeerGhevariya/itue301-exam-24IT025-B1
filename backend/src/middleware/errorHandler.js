module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error)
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
