const mongoose = require('mongoose')

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    visitType: {
      type: String,
      enum: ['in-person', 'video'],
      required: true,
    },
    status: {
      type: String,
      enum: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
      default: 'booked',
    },
    fee: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
)

appointmentSchema.virtual('appointmentNo').get(function appointmentNumber() {
  return this._id.toString()
})

module.exports = mongoose.model('Appointment', appointmentSchema)
