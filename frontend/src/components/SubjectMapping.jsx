import React, { useState, useEffect } from 'react'
import { hodAPI, utilityAPI } from '../services/api'

const SubjectMapping = () => {
  const [mappings, setMappings] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [showMappingForm, setShowMappingForm] = useState(false)
  const [mappingForm, setMappingForm] = useState({
    semester: '',
    subject_code: '',
    subject_name: '',
    department: '',
    faculty_id: '',
    moderator_id: ''
  })
  const [facultyList, setFacultyList] = useState([])
  const [moderatorList, setModeratorList] = useState([])
  const [availableSubjects, setAvailableSubjects] = useState([])
  const [editingMapping, setEditingMapping] = useState(null)
  const [showOtherDepartments, setShowOtherDepartments] = useState(false)
  const [groupedFaculty, setGroupedFaculty] = useState({})
  const [groupedModerators, setGroupedModerators] = useState({})
  const [adminDepartments, setAdminDepartments] = useState([])
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    // Get current user info
    const userData = localStorage.getItem('user')
    if (userData) {
      const user = JSON.parse(userData)
      setCurrentUser(user)
    }
    
    fetchMappings()
  }, [])

  useEffect(() => {
    // Fetch departments after currentUser is set
    if (currentUser) {
      fetchAdminDepartments()
    }
  }, [currentUser])

  const fetchMappings = async () => {
    try {
      setLoading(true)
      const response = await hodAPI.getSubjectMappings()
      setMappings(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch subject mappings' })
    } finally {
      setLoading(false)
    }
  }

  const fetchAdminDepartments = async () => {
    try {
      const response = await utilityAPI.getDepartments()
      // Extract department names from objects {id, code, name}
      let validDepartments = response.data
        .filter(dept => 
          dept && 
          dept.name && 
          dept.name.trim() !== '' && 
          dept.name !== 'Administration'  // Exclude admin department
        )
        .map(dept => dept.name)  // Extract just the name
      
      // If current user is HOD, show only their department
      if (currentUser && currentUser.role === 'HOD' && currentUser.department) {
        validDepartments = validDepartments.filter(dept => dept === currentUser.department)
      }
      
      setAdminDepartments(validDepartments)
    } catch (error) {
      console.error('Failed to fetch admin departments:', error)
      setMessage({ type: 'error', text: 'Failed to fetch departments. Please refresh the page.' })
    }
  }

  const fetchFacultyByDepartment = async (department, includeOtherDepts = false) => {
    try {
      const params = { department }
      if (includeOtherDepts) {
        params.include_other_departments = 'true'
      }
      
      const response = await hodAPI.getFacultyByDepartment(params.department, params.include_other_departments)
      
      if (includeOtherDepts) {
        setGroupedFaculty(response.data)
        // Flatten for backward compatibility with existing dropdown logic
        const flatList = []
        Object.entries(response.data).forEach(([dept, faculty]) => {
          faculty.forEach(f => flatList.push(f))
        })
        setFacultyList(flatList)
      } else {
        setFacultyList(response.data)
        setGroupedFaculty({})
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch faculty list' })
    }
  }

  const fetchModeratorsByDepartment = async (department, includeOtherDepts = false) => {
    try {
      const params = { department }
      if (includeOtherDepts) {
        params.include_other_departments = 'true'
      }
      
      const response = await hodAPI.getModeratorsByDepartment(params.department, params.include_other_departments)
      
      if (includeOtherDepts) {
        setGroupedModerators(response.data)
        // Flatten for backward compatibility with existing dropdown logic
        const flatList = []
        Object.entries(response.data).forEach(([dept, moderators]) => {
          moderators.forEach(m => flatList.push(m))
        })
        setModeratorList(flatList)
      } else {
        setModeratorList(response.data)
        setGroupedModerators({})
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch moderator list' })
    }
  }

  const fetchSubjectsByDepartmentAndSemester = async (department, semester) => {
    try {
      const response = await utilityAPI.getSubjects({ department, semester })
      setAvailableSubjects(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch subjects' })
    }
  }

  const handleDepartmentChange = (department) => {
    setMappingForm({ ...mappingForm, department, faculty_id: '', moderator_id: '' })
    if (department) {
      fetchFacultyByDepartment(department, showOtherDepartments)
      fetchModeratorsByDepartment(department, showOtherDepartments)
      if (mappingForm.semester) {
        fetchSubjectsByDepartmentAndSemester(department, mappingForm.semester)
      }
    } else {
      setFacultyList([])
      setModeratorList([])
      setAvailableSubjects([])
      setGroupedFaculty({})
      setGroupedModerators({})
    }
  }

  const handleSemesterChange = (semester) => {
    setMappingForm({ ...mappingForm, semester, subject_code: '', subject_name: '' })
    if (semester && mappingForm.department) {
      fetchSubjectsByDepartmentAndSemester(mappingForm.department, semester)
    } else {
      setAvailableSubjects([])
    }
  }

  const handleSubjectChange = (subjectCode) => {
    const selectedSubject = availableSubjects.find(s => s.code === subjectCode)
    setMappingForm({
      ...mappingForm,
      subject_code: subjectCode,
      subject_name: selectedSubject ? selectedSubject.name : ''
    })
  }

  const handleToggleOtherDepartments = () => {
    const newShowOtherDepts = !showOtherDepartments
    setShowOtherDepartments(newShowOtherDepts)
    
    // Reset selections when toggling
    setMappingForm({ ...mappingForm, faculty_id: '', moderator_id: '' })
    
    // Refetch data with new setting
    if (mappingForm.department) {
      fetchFacultyByDepartment(mappingForm.department, newShowOtherDepts)
      fetchModeratorsByDepartment(mappingForm.department, newShowOtherDepts)
    }
  }

  const createMapping = async () => {
    try {
      if (!mappingForm.semester || !mappingForm.subject_code || !mappingForm.subject_name || 
          !mappingForm.department || !mappingForm.faculty_id || !mappingForm.moderator_id) {
        setMessage({ type: 'error', text: 'All fields are required' })
        return
      }

      // Validate that the selected department exists in admin departments
      if (!adminDepartments.includes(mappingForm.department)) {
        setMessage({ type: 'error', text: 'Selected department no longer exists. Please choose a valid department.' })
        return
      }

      const response = await hodAPI.createSubjectMapping(mappingForm)
      setMessage({ type: 'success', text: 'Subject mapping created successfully' })
      setShowMappingForm(false)
      resetForm()
      fetchMappings()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to create mapping' })
    }
  }

  const updateMapping = async () => {
    try {
      // Validate that the selected department exists in admin departments
      if (!adminDepartments.includes(mappingForm.department)) {
        setMessage({ type: 'error', text: 'Selected department no longer exists. Please choose a valid department.' })
        return
      }

      const response = await hodAPI.updateSubjectMapping(editingMapping.id, mappingForm)
      setMessage({ type: 'success', text: 'Subject mapping updated successfully' })
      setEditingMapping(null)
      setShowMappingForm(false)
      resetForm()
      fetchMappings()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update mapping' })
    }
  }

  const deleteMapping = async (mappingId) => {
    if (!confirm('Are you sure you want to delete this mapping?')) return
    
    try {
      await hodAPI.deleteSubjectMapping(mappingId)
      setMessage({ type: 'success', text: 'Subject mapping deleted successfully' })
      fetchMappings()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to delete mapping' })
    }
  }

  const startEditMapping = (mapping) => {
    setEditingMapping(mapping)
    
    // Check if this is a cross-department mapping
    const isCrossDepartment = (mapping.faculty && mapping.faculty.department !== mapping.department) ||
                             (mapping.moderator && mapping.moderator.department !== mapping.department)
    
    setShowOtherDepartments(isCrossDepartment)
    
    setMappingForm({
      semester: mapping.semester,
      subject_code: mapping.subject_code,
      subject_name: mapping.subject_name,
      department: mapping.department,
      faculty_id: mapping.faculty_id,
      moderator_id: mapping.moderator_id
    })
    
    // Load department-specific data
    fetchFacultyByDepartment(mapping.department, isCrossDepartment)
    fetchModeratorsByDepartment(mapping.department, isCrossDepartment)
    fetchSubjectsByDepartmentAndSemester(mapping.department, mapping.semester)
    
    setShowMappingForm(true)
  }

  const resetForm = () => {
    setShowOtherDepartments(false)
    setMappingForm({
      semester: '',
      subject_code: '',
      subject_name: '',
      department: '',
      faculty_id: '',
      moderator_id: ''
    })
    setGroupedFaculty({})
    setGroupedModerators({})
    setFacultyList([])
    setModeratorList([])
    setAvailableSubjects([])
  }

  if (loading && mappings.length === 0) {
    return <div className="loading">Loading subject mappings...</div>
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2>Subject-Faculty-Moderator Mappings</h2>
          <p>Manage subject assignments for faculty and moderators across departments</p>
        </div>
        <button
          onClick={() => {
            setShowMappingForm(true)
            setEditingMapping(null)
            resetForm()
          }}
          style={{
            padding: '12px 24px',
            background: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '1rem'
          }}
        >
          + Create New Mapping
        </button>
      </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Statistics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: '#17a2b8', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{mappings.length}</h3>
          <p style={{ margin: 0 }}>Total Mappings</p>
        </div>
        <div style={{ background: '#28a745', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{[...new Set(mappings.map(m => m.faculty_id))].length}</h3>
          <p style={{ margin: 0 }}>Assigned Faculty</p>
        </div>
        <div style={{ background: '#0d6efd', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{[...new Set(mappings.map(m => m.moderator_id))].length}</h3>
          <p style={{ margin: 0 }}>Assigned Moderators</p>
        </div>
        <div style={{ background: '#ffc107', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{[...new Set(mappings.map(m => m.department))].length}</h3>
          <p style={{ margin: 0 }}>Departments</p>
        </div>
      </div>

      {/* Mappings List */}
      {mappings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#666', background: '#f8f9fa', borderRadius: '8px' }}>
          <h4>No Subject Mappings Found</h4>
          <p>Create your first subject mapping to assign faculty and moderators to subjects.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {mappings.map((mapping) => (
            <div key={mapping.id} className="card" style={{ border: '1px solid #dee2e6', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ background: '#0d6efd', color: 'white', padding: '6px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                      Semester {mapping.semester}
                    </div>
                    <div style={{ background: '#17a2b8', color: 'white', padding: '6px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                      {mapping.department}
                    </div>
                  </div>
                  
                  <h4 style={{ margin: '0 0 1rem 0', color: '#495057' }}>
                    {mapping.subject_code} - {mapping.subject_name}
                  </h4>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '6px', border: '1px solid #e9ecef' }}>
                      <h5 style={{ margin: '0 0 0.5rem 0', color: '#28a745' }}>👨‍🏫 Faculty</h5>
                      <p style={{ margin: 0, fontWeight: '500' }}>{mapping.faculty_name}</p>
                      {mapping.faculty && mapping.faculty.department !== mapping.department && (
                        <small style={{ color: '#dc3545', fontWeight: 'bold', fontSize: '0.8rem' }}>
                          🔄 Cross-Department ({mapping.faculty.department})
                        </small>
                      )}
                    </div>
                    
                    <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '6px', border: '1px solid #e9ecef' }}>
                      <h5 style={{ margin: '0 0 0.5rem 0', color: '#0d6efd' }}>👨‍💼 Moderator</h5>
                      <p style={{ margin: 0, fontWeight: '500' }}>{mapping.moderator_name}</p>
                      {mapping.moderator && mapping.moderator.department !== mapping.department && (
                        <small style={{ color: '#dc3545', fontWeight: 'bold', fontSize: '0.8rem' }}>
                          🔄 Cross-Department ({mapping.moderator.department})
                        </small>
                      )}
                    </div>
                  </div>
                  
                  <div style={{ fontSize: '0.8rem', color: '#666' }}>
                    Created: {new Date(mapping.created_at).toLocaleString()}
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '1rem' }}>
                  <button
                    onClick={() => startEditMapping(mapping)}
                    style={{
                      padding: '8px 16px',
                      background: '#ffc107',
                      color: '#000',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem'
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteMapping(mapping.id)}
                    style={{
                      padding: '8px 16px',
                      background: '#dc3545',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem'
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Subject Mapping Form Modal */}
      {showMappingForm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '8px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h3>{editingMapping ? 'Edit Subject Mapping' : 'Create New Subject Mapping'}</h3>
            
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Semester *</label>
                <select
                  value={mappingForm.semester}
                  onChange={(e) => handleSemesterChange(e.target.value)}
                  className="form-control"
                  required
                >
                  <option value="">Select Semester</option>
                  {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].map(sem => (
                    <option key={sem} value={sem}>{sem}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Department *</label>
                <select
                  value={mappingForm.department}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                  className="form-control"
                  required
                >
                  <option value="">Select Department</option>
                  {adminDepartments.length === 0 ? (
                    <option value="" disabled>Loading departments...</option>
                  ) : (
                    adminDepartments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))
                  )}
                </select>
                {adminDepartments.length === 0 && (
                  <small style={{ color: '#dc3545', fontSize: '0.8rem', marginTop: '0.25rem', display: 'block' }}>
                    No departments found. Please ask Admin to create departments first.
                  </small>
                )}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Subject *</label>
              <select
                value={mappingForm.subject_code}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="form-control"
                required
                disabled={!mappingForm.semester || !mappingForm.department}
              >
                <option value="">Select Subject</option>
                {availableSubjects.map(subject => (
                  <option key={subject.code} value={subject.code}>
                    {subject.code} - {subject.name}
                  </option>
                ))}
              </select>
              {(!mappingForm.semester || !mappingForm.department) && (
                <small style={{ color: '#666', fontSize: '0.8rem' }}>
                  Please select semester and department first
                </small>
              )}
            </div>

            {/* Cross-Department Toggle */}
            {mappingForm.department && (
              <div style={{ marginBottom: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '6px', border: '1px solid #dee2e6' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="showOtherDepartments"
                    checked={showOtherDepartments}
                    onChange={handleToggleOtherDepartments}
                    style={{ transform: 'scale(1.2)' }}
                  />
                  <label htmlFor="showOtherDepartments" style={{ fontWeight: '500', color: '#495057' }}>
                    Show Other Department Faculty & Moderators
                  </label>
                </div>
                <small style={{ color: '#666', fontSize: '0.8rem', marginTop: '0.5rem', display: 'block' }}>
                  Enable this to assign faculty/moderators from other departments for cross-department teaching
                </small>
              </div>
            )}

            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Faculty *</label>
                <select
                  value={mappingForm.faculty_id}
                  onChange={(e) => setMappingForm({ ...mappingForm, faculty_id: e.target.value })}
                  className="form-control"
                  required
                  disabled={!mappingForm.department}
                  style={{ maxHeight: '200px', overflowY: 'auto' }}
                >
                  <option value="">Select Faculty</option>
                  {showOtherDepartments && Object.keys(groupedFaculty).length > 0 ? (
                    // Grouped display for cross-department
                    Object.entries(groupedFaculty).map(([dept, faculty]) => (
                      <optgroup key={dept} label={dept === mappingForm.department ? `${dept} (Same Department)` : `${dept} (Cross-Department)`}>
                        {faculty.map(f => (
                          <option key={f.id} value={f.id}>
                            {f.name} ({f.username})
                            {dept !== mappingForm.department ? ' - Cross-Dept' : ''}
                          </option>
                        ))}
                      </optgroup>
                    ))
                  ) : (
                    // Regular display for same department only
                    facultyList.map(faculty => (
                      <option key={faculty.id} value={faculty.id}>
                        {faculty.name} ({faculty.username})
                      </option>
                    ))
                  )}
                </select>
                {!mappingForm.department && (
                  <small style={{ color: '#666', fontSize: '0.8rem' }}>
                    Please select department first
                  </small>
                )}
                {showOtherDepartments && (
                  <small style={{ color: '#0d6efd', fontSize: '0.8rem' }}>
                    Cross-department faculty selection enabled
                  </small>
                )}
              </div>

              <div className="form-group">
                <label>Moderator *</label>
                <select
                  value={mappingForm.moderator_id}
                  onChange={(e) => setMappingForm({ ...mappingForm, moderator_id: e.target.value })}
                  className="form-control"
                  required
                  disabled={!mappingForm.department}
                  style={{ maxHeight: '200px', overflowY: 'auto' }}
                >
                  <option value="">Select Moderator</option>
                  {showOtherDepartments && Object.keys(groupedModerators).length > 0 ? (
                    // Grouped display for cross-department
                    Object.entries(groupedModerators).map(([dept, moderators]) => (
                      <optgroup key={dept} label={dept === mappingForm.department ? `${dept} (Same Department)` : `${dept} (Cross-Department)`}>
                        {moderators.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.username})
                            {dept !== mappingForm.department ? ' - Cross-Dept' : ''}
                          </option>
                        ))}
                      </optgroup>
                    ))
                  ) : (
                    // Regular display for same department only
                    moderatorList.map(moderator => (
                      <option key={moderator.id} value={moderator.id}>
                        {moderator.name} ({moderator.username})
                      </option>
                    ))
                  )}
                </select>
                {!mappingForm.department && (
                  <small style={{ color: '#666', fontSize: '0.8rem' }}>
                    Please select department first
                  </small>
                )}
                {showOtherDepartments && (
                  <small style={{ color: '#0d6efd', fontSize: '0.8rem' }}>
                    Cross-department moderator selection enabled
                  </small>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button 
                onClick={editingMapping ? updateMapping : createMapping}
                style={{
                  padding: '10px 20px',
                  background: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                {editingMapping ? 'Update Mapping' : 'Create Mapping'}
              </button>
              <button 
                onClick={() => {
                  setShowMappingForm(false)
                  setEditingMapping(null)
                  resetForm()
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SubjectMapping