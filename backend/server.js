const path = require('node:path')
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })

const mongoose = require('mongoose')
const app = require('./src/app')
require('./src/listeners/reminderListener')

const port = Number(process.env.PORT) || 5000

async function startServer() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be set.')
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set.')
  }

  await mongoose.connect(process.env.MONGO_URI)
  app.listen(port, () => {
    console.log(`MediSlot API listening on port ${port}`)
  })
}

startServer().catch((error) => {
  console.error('Unable to start MediSlot API:', error.message)
  process.exitCode = 1
})
