const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')
const test = require('node:test')
const authGuard = require('../src/middleware/authGuard')
const authorize = require('../src/middleware/authorize')

function response() {
  return {
    statusCode: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('admin tokens pass authentication and every role authorization check', () => {
  const previousSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'test-secret'

  try {
    const token = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'admin' },
      process.env.JWT_SECRET,
    )
    const req = {
      get: () => `Bearer ${token}`,
    }
    const res = response()
    let authenticationPassed = false
    authGuard(req, res, () => {
      authenticationPassed = true
    })

    assert.equal(authenticationPassed, true)
    assert.deepEqual(req.user, {
      id: '507f1f77bcf86cd799439011',
      role: 'admin',
    })

    let authorizationPassed = false
    authorize('patient')(req, res, () => {
      authorizationPassed = true
    })
    assert.equal(authorizationPassed, true)
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})

test('patient tokens remain restricted to their authorized roles', () => {
  const req = { user: { id: '507f1f77bcf86cd799439011', role: 'patient' } }
  const res = response()
  let nextCalled = false

  authorize('doctor')(req, res, () => {
    nextCalled = true
  })

  assert.equal(nextCalled, false)
  assert.equal(res.statusCode, 403)
})
