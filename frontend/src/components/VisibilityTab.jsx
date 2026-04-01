import React, { useState, useEffect } from 'react'
import { facultyAPI, moderatorAPI, hodAPI } from '../services/api'

const VisibilityTab = ({ userRole, userId }) => {
  const [visibilityData, setVisibilityData] = useState({
    assignedHOD: null,
    assignedModerator: null,
    assignedFaculty: [],
    assignedModerators: [],
    loading: true,
    error: null
  })

  useEffect(() => {
    fetchVisibilityData()
  }, [userRole, userId])

  const fetchVisibilityData = async () => {
    try {
      setVisibilityData(prev => ({ ...prev, loading: true, error: null }))
      
      let data = {}
      
      if (userRole === 'Faculty') {
        // Faculty can see their assigned HOD and Moderator
        const mappedSubjects = await facultyAPI.getMappedSubjects()
        if (mappedSubjects.data && mappedSubjects.data.length > 0) {
          const subject = mappedSubjects.data[0] // Get first mapped subject for HOD/Moderator info
          data.assignedHOD = subject.hod_name || 'Not assigned'
          data.assignedModerator = subject.moderator_name || 'Not assigned'
        }
      } else if (userRole === 'Moderator') {
        // Moderator can see their assigned HOD and Faculty
        const mappedSubjects = await moderatorAPI.getMappedSubjects()
        if (mappedSubjects.data && mappedSubjects.data.length > 0) {
          const subject = mappedSubjects.data[0]
          data.assignedHOD = subject.hod_name || 'Not assigned'
          
          // Get unique faculty names from all mapped subjects
          const facultyNames = [...new Set(mappedSubjects.data.map(s => s.faculty_name).filter(Boolean))]
          data.assignedFaculty = facultyNames
        }
      } else if (userRole === 'HOD') {
        // HOD can see all their assigned Faculty and Moderators
        try {
          const mappings = await hodAPI.getSubjectMappings()
          if (mappings.data && mappings.data.length > 0) {
            const facultyNames = [...new Set(mappings.data.map(m => m.faculty_name).filter(Boolean))]
            const moderatorNames = [...new Set(mappings.data.map(m => m.moderator_name).filter(Boolean))]
            
            data.assignedFaculty = facultyNames
            data.assignedModerators = moderatorNames
          }
        } catch (error) {
          console.error('Error fetching HOD mappings:', error)
          data.assignedFaculty = []
          data.assignedModerators = []
        }
      }
      
      setVisibilityData(prev => ({
        ...prev,
        ...data,
        loading: false
      }))
      
    } catch (error) {
      console.error('Error fetching visibility data:', error)
      setVisibilityData(prev => ({
        ...prev,
        loading: false,
        error: 'Failed to load visibility information'
      }))
    }
  }

  if (visibilityData.loading) {
    return (
      <div className="card">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <div>Loading visibility information...</div>
        </div>
      </div>
    )
  }

  if (visibilityData.error) {
    return (
      <div className="card">
        <div style={{ textAlign: 'center', padding: '2rem', color: '#dc3545' }}>
          <div>{visibilityData.error}</div>
          <button 
            onClick={fetchVisibilityData}
            style={{
              marginTop: '1rem',
              padding: '8px 16px',
              background: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <h2>Visibility & Assignments</h2>
      <p>View your role-based assignments and supervisory relationships</p>

      <div style={{ display: 'grid', gap: '2rem', marginTop: '2rem' }}>
        
        {/* Faculty View */}
        {userRole === 'Faculty' && (
          <>
            <div className="card" style={{ background: '#f8f9fa', border: '1px solid #dee2e6' }}>
              <h3 style={{ color: '#495057', marginBottom: '1rem' }}>🏛️ My HOD</h3>
              <div style={{ 
                padding: '1rem', 
                background: 'white', 
                borderRadius: '6px',
                border: '1px solid #e9ecef'
              }}>
                <div style={{ fontSize: '1.1rem', fontWeight: '500' }}>
                  Assigned HOD: <span style={{ color: '#28a745' }}>{visibilityData.assignedHOD}</span>
                </div>
              </div>
            </div>

            <div className="card" style={{ background: '#f8f9fa', border: '1px solid #dee2e6' }}>
              <h3 style={{ color: '#495057', marginBottom: '1rem' }}>👨‍🏫 My Moderator</h3>
              <div style={{ 
                padding: '1rem', 
                background: 'white', 
                borderRadius: '6px',
                border: '1px solid #e9ecef'
              }}>
                <div style={{ fontSize: '1.1rem', fontWeight: '500' }}>
                  Assigned Moderator: <span style={{ color: '#17a2b8' }}>{visibilityData.assignedModerator}</span>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Moderator View */}
        {userRole === 'Moderator' && (
          <>
            <div className="card" style={{ background: '#f8f9fa', border: '1px solid #dee2e6' }}>
              <h3 style={{ color: '#495057', marginBottom: '1rem' }}>🏛️ My HOD</h3>
              <div style={{ 
                padding: '1rem', 
                background: 'white', 
                borderRadius: '6px',
                border: '1px solid #e9ecef'
              }}>
                <div style={{ fontSize: '1.1rem', fontWeight: '500' }}>
                  Assigned HOD: <span style={{ color: '#28a745' }}>{visibilityData.assignedHOD}</span>
                </div>
              </div>
            </div>

            <div className="card" style={{ background: '#f8f9fa', border: '1px solid #dee2e6' }}>
              <h3 style={{ color: '#495057', marginBottom: '1rem' }}>👥 My Faculty</h3>
              <div style={{ 
                padding: '1rem', 
                background: 'white', 
                borderRadius: '6px',
                border: '1px solid #e9ecef'
              }}>
                {visibilityData.assignedFaculty.length > 0 ? (
                  <div>
                    <div style={{ fontSize: '1rem', fontWeight: '500', marginBottom: '0.5rem' }}>
                      Assigned Faculty ({visibilityData.assignedFaculty.length}):
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                      {visibilityData.assignedFaculty.map((faculty, index) => (
                        <li key={index} style={{ marginBottom: '0.25rem', color: '#495057' }}>
                          {faculty}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div style={{ color: '#6c757d', fontStyle: 'italic' }}>
                    No faculty assigned yet
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* HOD View */}
        {userRole === 'HOD' && (
          <>
            <div className="card" style={{ background: '#f8f9fa', border: '1px solid #dee2e6' }}>
              <h3 style={{ color: '#495057', marginBottom: '1rem' }}>👥 Faculty Assignments</h3>
              <div style={{ 
                padding: '1rem', 
                background: 'white', 
                borderRadius: '6px',
                border: '1px solid #e9ecef'
              }}>
                {visibilityData.assignedFaculty.length > 0 ? (
                  <div>
                    <div style={{ fontSize: '1rem', fontWeight: '500', marginBottom: '0.5rem' }}>
                      Assigned Faculty ({visibilityData.assignedFaculty.length}):
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem' }}>
                      {visibilityData.assignedFaculty.map((faculty, index) => (
                        <div key={index} style={{ 
                          padding: '0.5rem', 
                          background: '#e3f2fd', 
                          borderRadius: '4px',
                          color: '#1565c0',
                          fontWeight: '500'
                        }}>
                          {faculty}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ color: '#6c757d', fontStyle: 'italic' }}>
                    No faculty assigned yet
                  </div>
                )}
              </div>
            </div>

            <div className="card" style={{ background: '#f8f9fa', border: '1px solid #dee2e6' }}>
              <h3 style={{ color: '#495057', marginBottom: '1rem' }}>👨‍🏫 Moderator Assignments</h3>
              <div style={{ 
                padding: '1rem', 
                background: 'white', 
                borderRadius: '6px',
                border: '1px solid #e9ecef'
              }}>
                {visibilityData.assignedModerators.length > 0 ? (
                  <div>
                    <div style={{ fontSize: '1rem', fontWeight: '500', marginBottom: '0.5rem' }}>
                      Assigned Moderators ({visibilityData.assignedModerators.length}):
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem' }}>
                      {visibilityData.assignedModerators.map((moderator, index) => (
                        <div key={index} style={{ 
                          padding: '0.5rem', 
                          background: '#fff3cd', 
                          borderRadius: '4px',
                          color: '#856404',
                          fontWeight: '500'
                        }}>
                          {moderator}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ color: '#6c757d', fontStyle: 'italic' }}>
                    No moderators assigned yet
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Refresh Button */}
        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button
            onClick={fetchVisibilityData}
            style={{
              padding: '10px 20px',
              background: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: '500'
            }}
          >
            🔄 Refresh Assignments
          </button>
        </div>
      </div>
    </div>
  )
}

export default VisibilityTab