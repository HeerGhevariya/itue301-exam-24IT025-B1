const mongoose = require('mongoose')

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    specialization: { type: String, required: true, trim: true },
    consultationFee: { type: Number, required: true, min: 100, max: 5000 },
    isAvailable: { type: Boolean, default: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true, collection: 'doctors' },
)

module.exports = mongoose.model('Doctor', doctorSchema)