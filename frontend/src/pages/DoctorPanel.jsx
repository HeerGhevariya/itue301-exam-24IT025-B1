import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../lib/api.js'

const nextStatus = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
}

const statusColors = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

function DoctorPanel() {
  const { token, logout } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadAppointments() {
      try {
        const result = await apiRequest('/appointments/doctor', { token })
        if (active) {
          setAppointments(
            Array.isArray(result) ? result : result?.appointments || [],
          )
        }
      } catch (requestError) {
        if (active) {
          if (requestError.status === 401) {
            logout()
            return
          }
          setError(
            requestError.status === 404 && requestError.message === 'Route not found.'
              ? 'The appointments API is not loaded. Restart the backend server, then refresh this page.'
              : requestError.message || 'Unable to load patient appointments.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAppointments()
    return () => {
      active = false
    }
  }, [token, logout])

  async function advanceAppointment(appointment) {
    setError('')
    try {
      const result = await apiRequest(
        `/appointments/${encodeURIComponent(appointment._id)}/status`,
        {
          method: 'PATCH',
          token,
          body: JSON.stringify({ status: nextStatus[appointment.status] }),
        },
      )
      const updatedAppointment = result?.appointment ?? result
      setAppointments((current) =>
        current.map((item) =>
          item._id === updatedAppointment?._id
            ? {
                ...item,
                ...updatedAppointment,
                patientId: item.patientId?.name
                  ? item.patientId
                  : updatedAppointment.patientId,
              }
            : item,
        ),
      )
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        return
      }
      setError(requestError.message || 'Unable to update this appointment.')
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">CLINIC WORKSPACE</span>
          <h1>Doctor panel</h1>
          <p>Review and manage your patient visits.</p>
        </div>
        <div className="heading-icon" aria-hidden="true">＋</div>
      </div>

      {error && <p className="form-error page-error" role="alert">{error}</p>}
      {loading ? (
        <div className="page-loading" role="status">Loading patient appointments…</div>
      ) : error ? null : appointments.length > 0 ? (
        <div className="appointment-list">
          {appointments.map((appointment) => (
            <article className="appointment-card" key={appointment._id}>
              <div className="appointment-card-top">
                <div>
                  <p className="eyebrow">
                    Appointment {appointment.appointmentNo || appointment._id}
                  </p>
                  <h3>{appointment.patientId?.name || 'Patient'}</h3>
                  {appointment.patientId?.phone && (
                    <p className="patient-contact">{appointment.patientId.phone}</p>
                  )}
                </div>
                <span className={`status-pill status-${statusColors[appointment.status] || 'grey'}`}>
                  {appointment.status.replaceAll('-', ' ')}
                </span>
              </div>

              <div className="appointment-details">
                <div>
                  <span className="detail-label">Date</span>
                  <strong>{formatDate(appointment.date)}</strong>
                </div>
                <div>
                  <span className="detail-label">Time</span>
                  <strong>{appointment.timeSlot}</strong>
                </div>
                <div>
                  <span className="detail-label">Visit type</span>
                  <strong>
                    {appointment.visitType === 'video' ? 'Video consultation' : 'In-person'}
                  </strong>
                </div>
                <div>
                  <span className="detail-label">Fee</span>
                  <strong>₹{appointment.fee}</strong>
                </div>
              </div>

              {nextStatus[appointment.status] && (
                <div className="appointment-card-bottom">
                  <span />
                  <button
                    className="button button-outline button-small"
                    type="button"
                    onClick={() => advanceAppointment(appointment)}
                  >
                    Mark {nextStatus[appointment.status].replaceAll('-', ' ')}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state doctor-panel-state">
          <span className="empty-state-icon" aria-hidden="true">✚</span>
          <h2>No patient appointments yet</h2>
          <p>New bookings for your profile will appear here.</p>
        </div>
      )}
    </section>
  )
}

export default DoctorPanel
