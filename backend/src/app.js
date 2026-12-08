const express = require('express')
const cors = require('cors')
const requestLogger = require('./middleware/requestLogger')
const notFound = require('./middleware/notFound')
const errorHandler = require('./middleware/errorHandler')
const authRoutes = require('./routes/authRoutes')
const doctorRoutes = require('./routes/doctorRoutes')
const appointmentRoutes = require('./routes/appointmentRoutes')

const app = express()

app.use(requestLogger)
app.use(cors())
app.use(express.json())

app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/doctors', doctorRoutes)
app.use('/api/v1/appointments', appointmentRoutes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
