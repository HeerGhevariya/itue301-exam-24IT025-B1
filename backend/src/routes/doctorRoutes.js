const express = require('express')
const doctorController = require('../controllers/doctorController')
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')

const router = express.Router()

router.get('/', doctorController.listDoctors)
router.patch('/:id', authGuard, authorize('doctor'), doctorController.toggleAvailability)

module.exports = router
