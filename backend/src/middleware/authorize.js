module.exports = function authorize(...roles) {
  return function authorizeRole(req, res, next) {
    if (!req.user || (req.user.role !== 'admin' && !roles.includes(req.user.role))) {
      return res.status(403).json({ success: false, message: 'Forbidden.' })
    }
    return next()
  }
}
