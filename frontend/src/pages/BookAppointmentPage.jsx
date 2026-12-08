import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../lib/api.js'

const timeSlots = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
]

function BookAppointmentPage() {
  const { token } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [timeSlot, setTimeSlot] = useState('')
  const [visitType, setVisitType] = useState('in-person')
  const [loadingDoctors, setLoadingDoctors] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [appointmentNo, setAppointmentNo] = useState('')

  useEffect(() => {
    let active = true

    async function loadDoctors() {
      try {
        const result = await apiRequest('/doctors')
        const doctorList = Array.isArray(result)
          ? result
          : result?.doctors || []

        if (active) {
          setDoctors(doctorList.filter((doctor) => doctor.isAvailable !== false))
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || 'Unable to load the doctor list.')
        }
      } finally {
        if (active) setLoadingDoctors(false)
      }
    }

    loadDoctors()
    return () => {
      active = false
    }
  }, [])

  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId)
  const doctorFee = Number(selectedDoctor?.consultationFee)
  const hasValidFee = Number.isFinite(doctorFee) && doctorFee >= 100 && doctorFee <= 5000
  let payableFee = null
  if (hasValidFee) {
    payableFee = visitType === 'video' ? Math.round(doctorFee * 0.8) : doctorFee
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setAppointmentNo('')

    try {
      const result = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      })
      setAppointmentNo(result?.appointment?.appointmentNo || result?.appointmentNo)
    } catch (requestError) {
      setError(requestError.message || 'Unable to book this appointment.')
    } finally {
      setSubmitting(false)
    }
  }

  const today = new Date().toLocaleDateString('en-CA')

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <span className="section-kicker">PLAN YOUR VISIT</span>
          <h1>Book an appointment</h1>
          <p>Choose your specialist and a convenient time for your visit.</p>
        </div>
        <div className="heading-icon" aria-hidden="true">＋</div>
      </div>

      <div className="booking-layout">
        <form className="form-panel booking-form" onSubmit={handleSubmit}>
          <div className="panel-heading">
            <h2>Appointment details</h2>
            <p>All fields are required to reserve your slot.</p>
          </div>

          <div className="form-stack">
            <label className="field">
              <span>Choose a doctor</span>
              <select
                value={doctorId}
                onChange={(event) => setDoctorId(event.target.value)}
                required
                disabled={loadingDoctors}
              >
                <option value="">
                  {loadingDoctors ? 'Loading doctors…' : 'Select a specialist'}
                </option>
                {doctors.map((doctor) => (
                  <option key={doctor._id} value={doctor._id}>
                    Dr. {doctor.name} · {doctor.specialization} · ₹
                    {doctor.consultationFee}
                  </option>
                ))}
              </select>
            </label>

            {!loadingDoctors && doctors.length === 0 && !error && (
              <p className="empty-note">No doctors are currently available.</p>
            )}

            <label className="field">
              <span>Date</span>
              <input
                type="date"
                min={today}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Time slot</span>
              <select
                value={timeSlot}
                onChange={(event) => setTimeSlot(event.target.value)}
                required
              >
                <option value="">Select a time slot</option>
                {timeSlots.map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </label>

            <fieldset className="visit-type-field">
              <legend>Visit type</legend>
              <label className={`visit-choice ${visitType === 'in-person' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="visitType"
                  value="in-person"
                  checked={visitType === 'in-person'}
                  onChange={(event) => setVisitType(event.target.value)}
                />
                <span className="visit-choice-icon" aria-hidden="true">⌂</span>
                <span>
                  <strong>In-person</strong>
                  <small>Visit the clinic</small>
                </span>
              </label>
              <label className={`visit-choice ${visitType === 'video' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="visitType"
                  value="video"
                  checked={visitType === 'video'}
                  onChange={(event) => setVisitType(event.target.value)}
                />
                <span className="visit-choice-icon" aria-hidden="true">▣</span>
                <span>
                  <strong>Video visit</strong>
                  <small>20% lower consultation fee</small>
                </span>
              </label>
            </fieldset>

            {error && <p className="form-error" role="alert">{error}</p>}
            {appointmentNo && (
              <p className="booking-success" role="status">
                Appointment booked. Your appointment number is {appointmentNo}.
              </p>
            )}
            {selectedDoctor && !hasValidFee && (
              <p className="form-error" role="alert">
                This doctor’s consultation fee is unavailable. Please contact the clinic.
              </p>
            )}

            <div className="fee-summary">
              <span>Payable fee</span>
              <strong>{payableFee === null ? '—' : `₹${payableFee}`}</strong>
            </div>

            <button
              className="button button-primary button-full"
              disabled={
                submitting || loadingDoctors || doctors.length === 0 ||
                (Boolean(selectedDoctor) && !hasValidFee)
              }
            >
              {submitting ? 'Booking…' : 'Confirm appointment'}
            </button>
          </div>
        </form>

        <aside className="booking-aside">
          <div className="aside-card">
            <span className="aside-number">01</span>
            <h3>Choose your specialist</h3>
            <p>Browse available doctors and select the care you need.</p>
          </div>
          <div className="aside-card">
            <span className="aside-number">02</span>
            <h3>Pick a time that suits you</h3>
            <p>Appointments are available in convenient 30-minute slots.</p>
          </div>
          <div className="aside-help">
            <span aria-hidden="true">ⓘ</span>
            <p>Video consultations cost 80% of the doctor’s in-person fee.</p>
          </div>
        </aside>
      </div>
    </section>
  )
}

export default BookAppointmentPage
