const appointmentEvents = require('../events/appointmentEvents')

appointmentEvents.on('appointment-booked', async (appointment) => {
  try {
    console.log(
      `[REMINDER] start ${new Date().toISOString()} ${appointment.appointmentNo}`,
    )
    await new Promise((resolve) => setTimeout(resolve, 2000))
    console.log(
      `[REMINDER] done ${new Date().toISOString()} ${appointment.appointmentNo}`,
    )
  } catch (error) {
    console.error(
      `[REMINDER] error ${new Date().toISOString()} ${appointment.appointmentNo}:`,
      error,
    )
  }
})
