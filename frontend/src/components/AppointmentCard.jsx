const statusColors = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
}

function formatDate(value) {
  if (!value) return '—'

  const dateOnly = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (dateOnly) {
    return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function AppointmentCard({
  appointmentId,
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const color = statusColors[status] || 'grey'

  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <div>
          <p className="eyebrow">Appointment {appointmentNo}</p>
          <h3>Dr. {doctorName}</h3>
        </div>
        <span className={`status-pill status-${color}`}>
          {status.replaceAll('-', ' ')}
        </span>
      </div>

      <div className="appointment-details">
        <div>
          <span className="detail-label">Date</span>
          <strong>{formatDate(date)}</strong>
        </div>
        <div>
          <span className="detail-label">Time</span>
          <strong>{timeSlot}</strong>
        </div>
        <div>
          <span className="detail-label">Visit type</span>
          <strong>{visitType === 'video' ? 'Video consultation' : 'In-person'}</strong>
        </div>
        <div>
          <span className="detail-label">Fee</span>
          <strong>₹{fee}</strong>
        </div>
      </div>

      <div className="appointment-card-bottom">
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        {status === 'booked' && (
          <button
            className="button button-outline button-small"
            type="button"
            onClick={() => onCancel(appointmentId)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  )
}

export default AppointmentCard
