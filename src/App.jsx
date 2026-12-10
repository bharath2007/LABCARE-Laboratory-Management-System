import { useState, useEffect } from 'react'
import './App.css'
import { supabaseRest } from './supabaseClient'

function App() {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All Patients')
  const [showForm, setShowForm] = useState(false)
  const [showMedicalForm, setShowMedicalForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [errors, setErrors] = useState({})

  const emptyForm = {
    name: '',
    age: '',
    gender: '',
    phone: '',
    email: '',
    address: ''
  }

  const emptyMedicalForm = {
    conditions: '',
    allergies: '',
    medications: '',
    surgeries: '',
    notes: ''
  }

  const [form, setForm] = useState(emptyForm)
  const [medicalForm, setMedicalForm] = useState(emptyMedicalForm)

  const fetchPatients = async () => {
    try {
      setLoading(true)
      const rows = await supabaseRest.selectAll()
      const mapped = rows.map(row => ({
        ...row,
        medicalHistory: row.medical_history || { ...emptyMedicalForm }
      }))
      setPatients(mapped)
    } catch (err) {
      console.error('Failed to load patients:', err)
      alert('Could not load patients from Supabase: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPatients()
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
    setErrors(previousErrors => ({
      ...previousErrors,
      [name]: ''
    }))
  }

  const handleMedicalChange = (e) => {
    const { name, value } = e.target
    setMedicalForm(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const validateForm = () => {
    const newErrors = {}
    const cleanedName = form.name.trim()
    const cleanedAge = Number(form.age)
    const cleanedPhone = form.phone.trim()
    const cleanedEmail = form.email.trim()

    if (!cleanedName) {
      newErrors.name = 'Full name is required.'
    } else if (!/^[A-Za-z][A-Za-z .'-]*$/.test(cleanedName)) {
      newErrors.name = 'Name must contain letters only.'
    }

    if (!form.age) {
      newErrors.age = 'Age is required.'
    } else if (!Number.isInteger(cleanedAge) || cleanedAge < 1 || cleanedAge > 120) {
      newErrors.age = 'Age must be a whole number between 1 and 120.'
    }

    if (!form.gender) {
      newErrors.gender = 'Please select a gender.'
    }

    if (!/^[0-9]{10}$/.test(cleanedPhone)) {
      newErrors.phone = 'Enter a valid 10-digit phone number.'
    } else {
      const duplicatePhone = patients.some(
        patient => patient.phone === cleanedPhone && patient.id !== editingId
      )
      if (duplicatePhone) {
        newErrors.phone = 'This phone number is already registered.'
      }
    }

    if (cleanedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      newErrors.email = 'Enter a valid email address.'
    }

    if (!form.address.trim()) {
      newErrors.address = 'Address is required.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    const cleanedForm = {
      name: form.name.trim(),
      age: Number(form.age),
      gender: form.gender,
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim()
    }

    try {
      if (editingId) {
        const [updated] = await supabaseRest.update(editingId, cleanedForm)
        setPatients(previousPatients =>
          previousPatients.map(patient =>
            patient.id === editingId
              ? {
                  ...updated,
                  medicalHistory: updated.medical_history || patient.medicalHistory || emptyMedicalForm
                }
              : patient
          )
        )
      } else {
        const newRecord = {
          id: 'PT' + Date.now().toString().slice(-8),
          ...cleanedForm,
          status: 'Active',
          medical_history: { ...emptyMedicalForm }
        }
        const [inserted] = await supabaseRest.insert(newRecord)
        setPatients(previousPatients => [
          {
            ...inserted,
            medicalHistory: inserted.medical_history || { ...emptyMedicalForm }
          },
          ...previousPatients
        ])
      }

      setForm(emptyForm)
      setErrors({})
      setShowForm(false)
      setEditingId(null)
    } catch (err) {
      alert('Error saving patient: ' + err.message)
    }
  }

  const handleEdit = (patient) => {
    setForm({
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email || '',
      address: patient.address
    })
    setErrors({})
    setEditingId(patient.id)
    setSelectedPatient(null)
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this patient?')) return
    try {
      await supabaseRest.remove(id)
      setPatients(previousPatients =>
        previousPatients.filter(patient => patient.id !== id)
      )
      setSelectedPatient(null)
    } catch (err) {
      alert('Error deleting patient: ' + err.message)
    }
  }

  const handleToggleStatus = async (patient) => {
    const nextStatus = patient.status === 'Active' ? 'Inactive' : 'Active'
    try {
      const [updated] = await supabaseRest.update(patient.id, { status: nextStatus })
      const merged = {
        ...updated,
        medicalHistory: updated.medical_history || patient.medicalHistory || emptyMedicalForm
      }
      setPatients(previousPatients =>
        previousPatients.map(p => (p.id === patient.id ? merged : p))
      )
      if (selectedPatient?.id === patient.id) {
        setSelectedPatient(merged)
      }
    } catch (err) {
      alert('Error updating status: ' + err.message)
    }
  }

  const openMedicalForm = () => {
    setMedicalForm({
      ...emptyMedicalForm,
      ...(selectedPatient.medicalHistory || {})
    })
    setShowMedicalForm(true)
  }

  const handleMedicalSubmit = async (e) => {
    e.preventDefault()
    const updatedHistory = {
      conditions: medicalForm.conditions.trim(),
      allergies: medicalForm.allergies.trim(),
      medications: medicalForm.medications.trim(),
      surgeries: medicalForm.surgeries.trim(),
      notes: medicalForm.notes.trim()
    }

    try {
      const [updated] = await supabaseRest.update(selectedPatient.id, {
        medical_history: updatedHistory
      })
      const merged = {
        ...updated,
        medicalHistory: updated.medical_history || updatedHistory
      }
      setPatients(previousPatients =>
        previousPatients.map(patient =>
          patient.id === selectedPatient.id ? merged : patient
        )
      )
      setSelectedPatient(merged)
      setShowMedicalForm(false)
    } catch (err) {
      alert('Error saving medical history: ' + err.message)
    }
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    setErrors({})
  }

  const closeMedicalForm = () => {
    setShowMedicalForm(false)
    setMedicalForm(emptyMedicalForm)
  }

  const filteredPatients = patients.filter(patient => {
    const matchesSearch =
      patient.name.toLowerCase().includes(search.toLowerCase()) ||
      patient.id.toLowerCase().includes(search.toLowerCase()) ||
      patient.phone.includes(search)

    const matchesFilter =
      filter === 'All Patients' || patient.status === filter

    return matchesSearch && matchesFilter
  })

  const activeCount = patients.filter(p => p.status === 'Active').length
  const inactiveCount = patients.length - activeCount
  const medicalHistory = selectedPatient?.medicalHistory || emptyMedicalForm

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>LABCARE</h2>
        <p className="side-label">MAIN MENU</p>

        <nav>
          <a href="#" className="active">👥 Patients</a>
          <a href="#">🧪 Laboratory</a>
          <a href="#">📋 Test Orders</a>
          <a href="#">📊 Reports</a>
          <a href="#">⚙️ Settings</a>
        </nav>

        <div className="profile">
          <div className="avatar">A</div>
          <div>
            <strong>Administrator</strong>
            <small>Patient Manager</small>
          </div>
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <h1>Patient Management</h1>
            <p>Manage and monitor your patient records.</p>
          </div>

          <button
            className="add-btn"
            onClick={() => {
              setForm(emptyForm)
              setErrors({})
              setEditingId(null)
              setShowForm(true)
            }}
          >
            + Add New Patient
          </button>
        </header>

        <section className="stats">
          <div className="stat-card">
            <span>Total Patients</span>
            <h2>{patients.length}</h2>
            <small>Registered patients</small>
          </div>

          <div className="stat-card">
            <span>New Patients</span>
            <h2>{patients.length}</h2>
            <small>Synced with Supabase</small>
          </div>

          <div className="stat-card">
            <span>Active Patients</span>
            <h2>{activeCount}</h2>
            <small>Currently registered</small>
          </div>

          <div className="stat-card">
            <span>Inactive Patients</span>
            <h2>{inactiveCount}</h2>
            <small>Inactive records</small>
          </div>
        </section>

        <section className="patient-section">
          <div className="section-heading">
            <h2>Patient Records</h2>
            <p>View and manage registered patients.</p>
          </div>

          <div className="table-controls">
            <input
              type="text"
              placeholder="Search by name, ID or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option>All Patients</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="empty-row">
                      Loading patients from Supabase...
                    </td>
                  </tr>
                ) : filteredPatients.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="empty-row">
                      No patients found. Add your first patient!
                    </td>
                  </tr>
                ) : (
                  filteredPatients.map(patient => (
                    <tr key={patient.id}>
                      <td>{patient.id}</td>
                      <td>{patient.name}</td>
                      <td>{patient.age}</td>
                      <td>{patient.gender}</td>
                      <td>{patient.phone}</td>
                      <td>
                        <span className={patient.status === 'Active' ? 'status' : 'inactive'}>
                          {patient.status || 'Active'}
                        </span>
                      </td>
                      <td className="action-cell">
                        <button
                          className="view-btn"
                          onClick={() => setSelectedPatient(patient)}
                        >
                          View
                        </button>

                        <button
                          className="action-btn"
                          onClick={() => handleEdit(patient)}
                        >
                          Edit
                        </button>

                        <button
                          className={`status-action-btn ${patient.status === 'Active' ? 'deactivate-btn' : 'reactivate-btn'}`}
                          onClick={() => handleToggleStatus(patient)}
                        >
                          {patient.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>

                        <button
                          className="delete-btn"
                          onClick={() => handleDelete(patient.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {selectedPatient && (
          <div className="modal-overlay" onClick={() => setSelectedPatient(null)}>
            <div className="patient-profile" onClick={(e) => e.stopPropagation()}>
              <div className="profile-heading">
                <div>
                  <h2>Patient Profile</h2>
                  <p>Complete patient information</p>
                </div>

                <button
                  className="close-btn"
                  onClick={() => setSelectedPatient(null)}
                >
                  ✕
                </button>
              </div>

              <div className="patient-profile-top">
                <div className="patient-avatar">
                  {selectedPatient.name.charAt(0).toUpperCase()}
                </div>

                <div>
                  <h3>{selectedPatient.name}</h3>
                  <p>{selectedPatient.id}</p>
                  <span className={selectedPatient.status === 'Active' ? 'status' : 'inactive'}>
                    {selectedPatient.status || 'Active'}
                  </span>
                </div>
              </div>

              <h3 className="profile-section-title">Personal Information</h3>

              <div className="profile-details">
                <div className="detail-item">
                  <span>Full Name</span>
                  <strong>{selectedPatient.name}</strong>
                </div>

                <div className="detail-item">
                  <span>Patient ID</span>
                  <strong>{selectedPatient.id}</strong>
                </div>

                <div className="detail-item">
                  <span>Age</span>
                  <strong>{selectedPatient.age} years</strong>
                </div>

                <div className="detail-item">
                  <span>Gender</span>
                  <strong>{selectedPatient.gender}</strong>
                </div>

                <div className="detail-item">
                  <span>Phone Number</span>
                  <strong>{selectedPatient.phone}</strong>
                </div>

                <div className="detail-item">
                  <span>Email Address</span>
                  <strong>{selectedPatient.email || 'Not provided'}</strong>
                </div>

                <div className="detail-item full-detail">
                  <span>Address</span>
                  <strong>{selectedPatient.address || 'Not provided'}</strong>
                </div>
              </div>

              <div className="medical-history-section">
                <div className="medical-heading">
                  <div>
                    <h3>Medical History</h3>
                    <p>Patient's medical information</p>
                  </div>

                  <button
                    className="medical-edit-btn"
                    onClick={openMedicalForm}
                  >
                    Edit History
                  </button>
                </div>

                <div className="medical-details">
                  <div className="medical-detail-item">
                    <span>Medical Conditions</span>
                    <p>{medicalHistory.conditions || 'No information added'}</p>
                  </div>

                  <div className="medical-detail-item">
                    <span>Allergies</span>
                    <p>{medicalHistory.allergies || 'No information added'}</p>
                  </div>

                  <div className="medical-detail-item">
                    <span>Current Medications</span>
                    <p>{medicalHistory.medications || 'No information added'}</p>
                  </div>

                  <div className="medical-detail-item">
                    <span>Past Surgeries</span>
                    <p>{medicalHistory.surgeries || 'No information added'}</p>
                  </div>

                  <div className="medical-detail-item">
                    <span>Additional Notes</span>
                    <p>{medicalHistory.notes || 'No information added'}</p>
                  </div>
                </div>
              </div>

              <div className="profile-actions">
                <button
                  className="action-btn"
                  onClick={() => handleEdit(selectedPatient)}
                >
                  Edit Patient
                </button>

                <button
                  className={`status-action-btn ${selectedPatient.status === 'Active' ? 'deactivate-btn' : 'reactivate-btn'}`}
                  onClick={() => handleToggleStatus(selectedPatient)}
                >
                  {selectedPatient.status === 'Active' ? 'Deactivate Patient' : 'Reactivate Patient'}
                </button>

                <button
                  className="close-profile-btn"
                  onClick={() => setSelectedPatient(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {showMedicalForm && (
          <div className="modal-overlay">
            <div className="patient-form">
              <div className="form-heading">
                <div>
                  <h2>Medical History</h2>
                  <p className="medical-form-subtitle">
                    Patient: {selectedPatient?.name}
                  </p>
                </div>

                <button type="button" onClick={closeMedicalForm}>✕</button>
              </div>

              <form onSubmit={handleMedicalSubmit}>
                <label>Medical Conditions</label>
                <textarea
                  name="conditions"
                  value={medicalForm.conditions}
                  onChange={handleMedicalChange}
                  placeholder="Enter previous or existing medical conditions"
                />

                <label>Allergies</label>
                <textarea
                  name="allergies"
                  value={medicalForm.allergies}
                  onChange={handleMedicalChange}
                  placeholder="Enter known allergies"
                />

                <label>Current Medications</label>
                <textarea
                  name="medications"
                  value={medicalForm.medications}
                  onChange={handleMedicalChange}
                  placeholder="Enter current medications"
                />

                <label>Past Surgeries</label>
                <textarea
                  name="surgeries"
                  value={medicalForm.surgeries}
                  onChange={handleMedicalChange}
                  placeholder="Enter previous surgeries"
                />

                <label>Additional Notes</label>
                <textarea
                  name="notes"
                  value={medicalForm.notes}
                  onChange={handleMedicalChange}
                  placeholder="Enter any additional medical information"
                />

                <button className="submit-btn" type="submit">
                  Save Medical History
                </button>
              </form>
            </div>
          </div>
        )}

        {showForm && (
          <div className="modal-overlay">
            <div className="patient-form">
              <div className="form-heading">
                <h2>{editingId ? 'Edit Patient' : 'Register New Patient'}</h2>
                <button type="button" onClick={closeForm}>✕</button>
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <label>Full Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  className={errors.name ? 'input-error' : ''}
                  required
                />
                {errors.name && <small className="error-message">{errors.name}</small>}

                <div className="form-row">
                  <div>
                    <label>Age</label>
                    <input
                      name="age"
                      type="number"
                      min="1"
                      max="120"
                      step="1"
                      value={form.age}
                      onChange={handleChange}
                      placeholder="Age"
                      className={errors.age ? 'input-error' : ''}
                      required
                    />
                    {errors.age && <small className="error-message">{errors.age}</small>}
                  </div>

                  <div>
                    <label>Gender</label>
                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                      className={errors.gender ? 'input-error' : ''}
                      required
                    >
                      <option value="">Select gender</option>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                    {errors.gender && <small className="error-message">{errors.gender}</small>}
                  </div>
                </div>

                <label>Phone Number</label>
                <input
                  name="phone"
                  type="tel"
                  maxLength="10"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10-digit phone number"
                  className={errors.phone ? 'input-error' : ''}
                  required
                />
                {errors.phone && <small className="error-message">{errors.phone}</small>}

                <label>Email Address</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                  className={errors.email ? 'input-error' : ''}
                />
                {errors.email && <small className="error-message">{errors.email}</small>}

                <label>Address</label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter address"
                  className={errors.address ? 'input-error' : ''}
                  required
                />
                {errors.address && <small className="error-message">{errors.address}</small>}

                <button className="submit-btn" type="submit">
                  {editingId ? 'Update Patient' : 'Register Patient'}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App