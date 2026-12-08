const jwt = require('jsonwebtoken')

module.exports = function authGuard(req, res, next) {
  const authorization = req.get('Authorization') || ''
  const match = authorization.match(/^Bearer\s+(\S+)$/i)
  const secret = process.env.JWT_SECRET

  if (!match || !secret) {
    return res.status(401).json({ success: false, message: 'Authentication required.' })
  }

  try {
    const payload = jwt.verify(match[1], secret)
    if (
      typeof payload !== 'object' ||
      typeof payload.id !== 'string' ||
      !['patient', 'doctor', 'admin'].includes(payload.role)
    ) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token.' })
    }

    req.user = { id: payload.id, role: payload.role }
    return next()
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' })
  }
}
