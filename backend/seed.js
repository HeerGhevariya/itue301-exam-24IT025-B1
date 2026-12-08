const path = require('node:path')
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })

const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const Doctor = require('./src/models/Doctor')
const User = require('./src/models/User')

const doctors = [
  { name: 'Asha Patel', specialization: 'Cardiology', consultationFee: 1000, isAvailable: true },
  { name: 'Rohan Shah', specialization: 'Dermatology', consultationFee: 1000, isAvailable: false },
  { name: 'Meera Joshi', specialization: 'Pediatrics', consultationFee: 1000, isAvailable: true },
]

async function seed() {
  const { MONGO_URI, DOCTOR_SEED_EMAIL, DOCTOR_SEED_PASSWORD } = process.env
  if (!MONGO_URI) throw new Error('MONGO_URI must be set.')
  if (!DOCTOR_SEED_EMAIL || !DOCTOR_SEED_PASSWORD) {
    throw new Error('DOCTOR_SEED_EMAIL and DOCTOR_SEED_PASSWORD must be set.')
  }
  if (DOCTOR_SEED_PASSWORD.length < 8) {
    throw new Error('DOCTOR_SEED_PASSWORD must contain at least 8 characters.')
  }

  await mongoose.connect(MONGO_URI)
  try {
    const email = DOCTOR_SEED_EMAIL.trim().toLowerCase()
    const password = await bcrypt.hash(DOCTOR_SEED_PASSWORD, 12)
    const user = await User.findOneAndUpdate(
      { email },
      {
        $set: { name: doctors[0].name, role: 'doctor' },
        $setOnInsert: { email, password },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )

    for (const [index, doctorData] of doctors.entries()) {
      const update = {
        $set: {
          specialization: doctorData.specialization,
          consultationFee: doctorData.consultationFee,
          isAvailable: doctorData.isAvailable,
        },
      }
      if (index === 0) update.$set.userId = user._id

      await Doctor.findOneAndUpdate(
        { name: doctorData.name },
        { ...update, $set: { ...update.$set, name: doctorData.name } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      )
    }

    console.log('Seeded three doctors; Rohan Shah is unavailable.')
  } finally {
    await mongoose.disconnect()
  }
}

seed().catch((error) => {
  console.error('Unable to seed doctors:', error.message)
  process.exitCode = 1
})