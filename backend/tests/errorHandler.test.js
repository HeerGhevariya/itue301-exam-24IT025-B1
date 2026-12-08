const assert = require('node:assert/strict')
const test = require('node:test')
const errorHandler = require('../src/middleware/errorHandler')

function handle(error) {
  let statusCode
  let body
  const res = {
    headersSent: false,
    status(code) {
      statusCode = code
      return this
    },
    json(payload) {
      body = payload
      return this
    },
  }

  errorHandler(error, {}, res, (nextError) => {
    throw nextError
  })
  return { statusCode, body }
}

test('maps validation errors to a list of messages', () => {
  const result = handle({
    name: 'ValidationError',
    errors: { phone: { message: 'Phone must contain 10 digits.' } },
  })

  assert.equal(result.statusCode, 400)
  assert.deepEqual(result.body.errors, ['Phone must contain 10 digits.'])
})

test('maps duplicate keys and invalid ObjectIds without exposing raw errors', () => {
  const duplicate = handle({ code: 11000, keyPattern: { email: 1 } })
  assert.equal(duplicate.statusCode, 409)
  assert.match(duplicate.body.message, /email already exists/)

  const cast = handle({ name: 'CastError', path: '_id', value: 'bad-id' })
  assert.equal(cast.statusCode, 400)
  assert.equal(cast.body.message, 'Invalid value for _id.')
  assert.equal(JSON.stringify(cast.body).includes('bad-id'), false)
})
