const express = require('express')
const appointmentController = require('../controllers/appointmentController')
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')
const validateAppointment = require('../middleware/validateAppointment')

const router = express.Router()

router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  appointmentController.bookAppointment,
)
router.get('/my', authGuard, authorize('patient'), appointmentController.listMyAppointments)
router.get(
  '/doctor',
  authGuard,
  authorize('doctor'),
  appointmentController.listDoctorAppointments,
)
router.patch(
  '/:id/cancel',
  authGuard,
  authorize('patient'),
  appointmentController.cancelAppointment,
)
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  appointmentController.advanceStatus,
)

module.exports = router
