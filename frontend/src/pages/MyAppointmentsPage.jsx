import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppointmentCard from '../components/AppointmentCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../lib/api.js'

function MyAppointmentsPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [visitTypeFilter, setVisitTypeFilter] = useState('All')

  useEffect(() => {
    let active = true

    async function loadAppointments() {
      try {
        const result = await apiRequest('/appointments/my', { token })
        if (active) {
          setAppointments(
            Array.isArray(result) ? result : result?.appointments || [],
          )
        }
      } catch (requestError) {
        if (active) {
          if (requestError.status === 401) {
            logout()
            navigate('/', { replace: true })
            return
          }
          setError('Unable to load your appointments. Please try again.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAppointments()

    return () => {
      active = false
    }
  }, [token, logout, navigate])

  async function handleCancel(appointmentId) {
    setError('')

    try {
      const result = await apiRequest(
        `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
        { method: 'PATCH', token },
      )
      const updatedAppointment = result?.appointment ?? result
      setAppointments((currentAppointments) =>
        currentAppointments.map((appointment) =>
          appointment._id === updatedAppointment?._id
            ? {
                ...appointment,
                ...updatedAppointment,
                doctorId: appointment.doctorId?.name
                  ? appointment.doctorId
                  : updatedAppointment.doctorId,
              }
            : appointment,
        ),
      )
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }
      setError(requestError.message || 'Unable to cancel this appointment.')
    }
  }

  const filteredAppointments = appointments.filter(
    (appointment) =>
      (statusFilter === 'All' || appointment.status === statusFilter) &&
      (visitTypeFilter === 'All' || appointment.visitType === visitTypeFilter),
  )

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
      ) : error ? null : appointments.length > 0 ? (
        <>
          <div className="appointment-filters">
            <label className="field">
              <span>Filter by status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option>All</option>
                <option>booked</option>
                <option>checked-in</option>
                <option>in-consultation</option>
                <option>completed</option>
                <option>cancelled</option>
              </select>
            </label>
            <label className="field">
              <span>Filter by visit type</span>
              <select
                value={visitTypeFilter}
                onChange={(event) => setVisitTypeFilter(event.target.value)}
              >
                <option>All</option>
                <option>in-person</option>
                <option>video</option>
              </select>
            </label>
          </div>
          {filteredAppointments.length > 0 ? (
            <div className="appointment-list">
              {filteredAppointments.map((appointment) => (
                <AppointmentCard
                  key={appointment._id || appointment.appointmentNo}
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
              <h2>No matching appointments</h2>
              <p>Try changing your appointment filters.</p>
            </div>
          )}
        </>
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
