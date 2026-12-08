function DoctorPanel() {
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
      <div className="empty-state doctor-panel-state">
        <span className="empty-state-icon" aria-hidden="true">✚</span>
        <h2>Your visit queue will appear here</h2>
        <p>Patient appointment management is coming in the next task.</p>
      </div>
    </section>
  )
}

export default DoctorPanel
