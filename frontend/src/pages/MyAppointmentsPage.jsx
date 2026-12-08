import { useEffect, useState } from 'react'
import AppointmentCard from '../components/AppointmentCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../lib/api.js'

function MyAppointmentsPage() {
  const { token } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    apiRequest('/appointments/my', { token })
      .then((result) => {
        if (active) {
          setAppointments(
            Array.isArray(result) ? result : result?.appointments || [],
          )
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Unable to load your appointments.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token])

  async function handleCancel(appointmentId) {
    setError('')

    try {
      await apiRequest(
        `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
        { method: 'PATCH', token },
      )
      const result = await apiRequest('/appointments/my', { token })
      setAppointments(
        Array.isArray(result) ? result : result?.appointments || [],
      )
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel this appointment.')
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">YOUR CARE AT A GLANCE</span>
          <h1>My appointments</h1>
          <p>Keep track of upcoming visits and your appointment history.</p>
        </div>
        <span className="appointment-count">
          {appointments.length} {appointments.length === 1 ? 'visit' : 'visits'}
        </span>
      </div>

      {error && <p className="form-error page-error" role="alert">{error}</p>}
      {loading ? (
        <div className="page-loading" role="status">Loading your appointments…</div>
      ) : appointments.length > 0 ? (
        <div className="appointment-list">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment.appointmentNo}
              appointmentNo={appointment.appointmentNo}
              appointmentId={appointment._id}
              doctorName={
                appointment.doctorId?.name ||
                appointment.doctorName ||
                'Doctor'
              }
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">□</span>
          <h2>No appointments yet</h2>
          <p>Your booked visits will appear here.</p>
        </div>
      )}
    </section>
  )
}

export default MyAppointmentsPage
