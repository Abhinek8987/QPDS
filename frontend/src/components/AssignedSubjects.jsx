import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { moderatorAPI } from '../services/api'

const AssignedSubjects = () => {
  const navigate = useNavigate()
  const [mappedSubjects, setMappedSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [filters, setFilters] = useState({
    semester: '',
    department: ''
  })

  useEffect(() => {
    fetchMappedSubjects()
  }, [filters])

  const fetchMappedSubjects = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filters.semester) params.semester = filters.semester
      if (filters.department) params.department = filters.department

      const response = await moderatorAPI.getMappedSubjects(params)
      setMappedSubjects(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch mapped subjects' })
    } finally {
      setLoading(false)
    }
  }

  if (loading && mappedSubjects.length === 0) {
    return <div className="loading">Loading assigned subjects...</div>
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2>Assigned Subjects ({mappedSubjects.length})</h2>
          <p>Subjects assigned to you for moderation by HOD</p>
        </div>
      </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Filters - Only show mapped options */}
      <div className="card" style={{ marginBottom: '2rem', background: '#f8f9fa' }}>
        <h3>Filters</h3>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label>Department</label>
            <select
              value={filters.department}
              onChange={(e) => setFilters({...filters, department: e.target.value})}
              className="form-control"
            >
              <option value="">All Assigned Departments</option>
              {[...new Set(mappedSubjects.map(s => s.department))].filter(Boolean).map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Semester</label>
            <select
              value={filters.semester}
              onChange={(e) => setFilters({...filters, semester: e.target.value})}
              className="form-control"
            >
              <option value="">All Assigned Semesters</option>
              {[...new Set(mappedSubjects.map(s => s.semester))].sort().map(sem => (
                <option key={sem} value={sem}>{sem}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Subjects List */}
      {mappedSubjects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#666', background: '#f8f9fa', borderRadius: '8px' }}>
          <h4>No Subjects Assigned</h4>
          <p>You have not been assigned to moderate any subjects yet. Contact HOD for subject assignments.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {mappedSubjects.map((subject) => (
            <div key={subject.mapping_id} className="card" style={{ border: '1px solid #dee2e6', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ background: '#0d6efd', color: 'white', padding: '6px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                      Semester {subject.semester}
                    </div>
                    <div style={{ background: '#17a2b8', color: 'white', padding: '6px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                      {subject.department}
                    </div>
                    {subject.question_count > 0 && (
                      <div style={{ background: '#28a745', color: 'white', padding: '6px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                        {subject.question_count} Questions
                      </div>
                    )}
                    {subject.pending_count > 0 && (
                      <div style={{ background: '#ffc107', color: '#000', padding: '6px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                        {subject.pending_count} Pending Review
                      </div>
                    )}
                  </div>
                  
                  <h4 style={{ margin: '0 0 1rem 0', color: '#495057' }}>
                    {subject.code} - {subject.name}
                  </h4>
                  
                  <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '6px', border: '1px solid #e9ecef' }}>
                    <h5 style={{ margin: '0 0 0.5rem 0', color: '#28a745' }}>👨‍🏫 Faculty</h5>
                    <p style={{ margin: 0, fontWeight: '500' }}>{subject.faculty_name}</p>
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '1rem' }}>
                  <button
                    onClick={() => {
                      // Navigate to Review Questions with filters
                      navigate(`/moderate?semester=${subject.semester}&subject_code=${subject.code}&status=pending`)
                    }}
                    style={{
                      padding: '8px 16px',
                      background: '#0d6efd',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem'
                    }}
                  >
                    Review Questions
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AssignedSubjects