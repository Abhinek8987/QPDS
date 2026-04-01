import React, { useState, useEffect } from 'react'
import { facultyAPI, utilityAPI } from '../services/api'
import EditQuestion from './EditQuestion'
// import dateTimeUtils from '../utils/dateTimeUtils'

const FacultyDashboard = () => {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [filters, setFilters] = useState({
    semester: '',
    subject_code: '',
    department: '',
    status: 'all'
  })
  const [semesters, setSemesters] = useState([])
  const [subjects, setSubjects] = useState([])
  const [departments, setDepartments] = useState([])
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  })
  const [editingQuestion, setEditingQuestion] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    fetchQuestions()
    fetchSemesters()
    fetchDepartments()
    // Get current user info
    const userData = localStorage.getItem('user')
    if (userData) {
      setCurrentUser(JSON.parse(userData))
    }
  }, [])
  
  const fetchSemesters = async () => {
    try {
      // Get only mapped semesters for faculty
      const response = await facultyAPI.getMappedSubjects()
      const mappedSubjects = response.data
      
      // Extract unique semesters from mapped subjects
      const uniqueSemesters = [...new Set(mappedSubjects.map(s => s.semester))].sort()
      setSemesters(uniqueSemesters)
    } catch (error) {
      console.error('Failed to fetch mapped semesters:', error)
      // Fallback to all semesters if API fails
      const response = await utilityAPI.getSemesters()
      setSemesters(response.data)
    }
  }

  const fetchDepartments = async () => {
    try {
      // Get only mapped departments for faculty
      const response = await facultyAPI.getMappedSubjects()
      const mappedSubjects = response.data
      
      // Extract unique departments from mapped subjects
      const uniqueDepartments = [...new Set(mappedSubjects.map(s => s.department))].filter(Boolean)
      setDepartments(uniqueDepartments)
      
      // If no departments found, fallback to all departments
      if (uniqueDepartments.length === 0) {
        const fallbackResponse = await utilityAPI.getBranches()
        setDepartments(fallbackResponse.data)
      }
    } catch (error) {
      console.error('Failed to fetch mapped departments:', error)
      // Fallback to all departments if API fails
      const response = await utilityAPI.getBranches()
      setDepartments(response.data)
    }
  }

  const fetchMappedSubjects = async () => {
    try {
      const params = {}
      if (filters.semester) params.semester = filters.semester
      
      const response = await facultyAPI.getMappedSubjects(params)
      setSubjects(response.data)
    } catch (error) {
      console.error('Failed to fetch mapped subjects:', error)
      // Don't show error message as this is a fallback
    }
  }

  useEffect(() => {
    fetchQuestions()
  }, [filters])



  const fetchQuestions = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filters.semester) params.semester = filters.semester
      if (filters.subject_code) params.subject_code = filters.subject_code
      if (filters.department) params.department = filters.department
      if (filters.status) params.status = filters.status

      const response = await facultyAPI.getQuestions(params)
      setQuestions(response.data)
      
      // Calculate stats
      const newStats = {
        total: response.data.length,
        pending: response.data.filter(q => q.moderator_status === 'pending').length,
        approved: response.data.filter(q => q.moderator_status === 'approved').length,
        rejected: response.data.filter(q => q.moderator_status === 'rejected').length
      }
      setStats(newStats)
      
      // Fetch mapped subjects for faculty
      fetchMappedSubjects()
      
      // Update subjects dropdown with unique subjects from questions (fallback)
      const uniqueSubjects = []
      if (response.data.length > 0) {
        const subjectCodes = [...new Set(response.data.map(q => q.subject_code))]
        subjectCodes.forEach(code => {
          const question = response.data.find(q => q.subject_code === code)
          if (question && question.subject_name) {
            uniqueSubjects.push({
              code: code,
              name: question.subject_name
            })
          }
        })
      }
      // Only use question-based subjects if no mapped subjects are available
      if (subjects.length === 0) {
        setSubjects(uniqueSubjects)
      }
      
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch your questions' })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    const colors = {
      'pending': '#ffc107',
      'approved': '#28a745',
      'rejected': '#dc3545'
    }
    return {
      background: colors[status] || '#6c757d',
      color: 'white',
      padding: '4px 8px',
      borderRadius: '12px',
      fontSize: '0.8rem',
      fontWeight: 'bold'
    }
  }

  const getDifficultyBadge = (difficulty) => {
    const colors = {
      'Easy': '#28a745',
      'Moderate': '#ffc107',
      'Hard': '#dc3545'
    }
    return {
      background: colors[difficulty] || '#6c757d',
      color: 'white',
      padding: '4px 8px',
      borderRadius: '12px',
      fontSize: '0.8rem'
    }
  }

  const getWorkflowStatus = (question) => {
    if (question.final_status === 'approved') {
      return { text: 'Final Approved', color: '#28a745', icon: '✅' }
    } else if (question.hod_status === 'approved') {
      return { text: 'HOD Approved', color: '#17a2b8', icon: '🏛️' }
    } else if (question.hod_status === 'rejected') {
      return { text: 'HOD Rejected', color: '#dc3545', icon: '❌' }
    } else if (question.moderator_status === 'approved') {
      return { text: 'Moderator Approved', color: '#28a745', icon: '✅' }
    } else if (question.moderator_status === 'rejected') {
      return { text: 'Moderator Rejected', color: '#dc3545', icon: '❌' }
    } else {
      return { text: 'Under Review', color: '#ffc107', icon: '⏳' }
    }
  }

  const canEditQuestion = (question) => {
    if (!currentUser) return false
    if (question.final_status === 'approved') return false
    if (question.faculty_id !== currentUser.id) return false
    if (question.locked_by_moderator || question.locked_by_hod) return false
    return true
  }

  const handleQuestionUpdate = (updatedQuestion) => {
    setQuestions(questions.map(q => q.id === updatedQuestion.id ? updatedQuestion : q))
    setEditingQuestion(null)
  }

  if (loading && questions.length === 0) {
    return <div className="loading">Loading your questions...</div>
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>My Questions Dashboard ({stats.total} questions)</h2>
      </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Statistics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: '#17a2b8', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.total}</h3>
          <p style={{ margin: 0 }}>Total Questions</p>
        </div>
        <div style={{ background: '#ffc107', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.pending}</h3>
          <p style={{ margin: 0 }}>Under Review</p>
        </div>
        <div style={{ background: '#28a745', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.approved}</h3>
          <p style={{ margin: 0 }}>Approved</p>
        </div>
        <div style={{ background: '#dc3545', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.rejected}</h3>
          <p style={{ margin: 0 }}>Rejected</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '2rem', background: '#f8f9fa' }}>
        <h3>Filters</h3>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label>Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              className="form-control"
            >
              <option value="all">All Questions</option>
              <option value="pending">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="form-group">
            <label>Department</label>
            <select
              value={filters.department}
              onChange={(e) => setFilters({...filters, department: e.target.value})}
              className="form-control"
            >
              <option value="">All Mapped Departments</option>
              {departments.map(dept => (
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
              <option value="">All Mapped Semesters</option>
              {semesters.map(sem => (
                <option key={sem} value={sem}>Semester {sem}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Subject Code</label>
            <select
              value={filters.subject_code}
              onChange={(e) => setFilters({...filters, subject_code: e.target.value})}
              className="form-control"
            >
              <option value="">All Mapped Subjects</option>
              {subjects.map(subj => (
                <option key={subj.code} value={subj.code}>{subj.code} - {subj.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Questions List */}
      {questions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
          {filters.status === 'all' ? 'No questions found. Start by adding some questions!' : `No ${filters.status} questions found.`}
        </div>
      ) : (
        <div>
          {questions.map((question) => {
            const workflowStatus = getWorkflowStatus(question)
            
            return (
              <div key={question.id} className="card" style={{ marginBottom: '1rem', border: '1px solid #dee2e6' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={getStatusBadge(question.moderator_status)}>
                        {question.moderator_status.toUpperCase()}
                      </span>
                      <span style={getDifficultyBadge(question.difficulty)}>
                        {question.difficulty}
                      </span>
                      <span style={{ background: '#17a2b8', color: 'white', padding: '4px 8px', borderRadius: '12px', fontSize: '0.8rem' }}>
                        {question.marks} marks
                      </span>
                      <span style={{ background: workflowStatus.color, color: 'white', padding: '4px 8px', borderRadius: '12px', fontSize: '0.8rem' }}>
                        {workflowStatus.icon} {workflowStatus.text}
                      </span>
                      {/* Lock Status Indicators */}
                      {question.locked_by_hod && (
                        <span style={{ background: '#dc3545', color: 'white', padding: '4px 8px', borderRadius: '12px', fontSize: '0.8rem' }}>
                          🔒 HOD Locked
                        </span>
                      )}
                      {question.locked_by_moderator && !question.locked_by_hod && (
                        <span style={{ background: '#ffc107', color: '#000', padding: '4px 8px', borderRadius: '12px', fontSize: '0.8rem' }}>
                          🔒 Moderator Locked
                        </span>
                      )}
                    </div>
                    
                    <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
                      <strong>Semester:</strong> {question.semester} | 
                      <strong> Subject:</strong> {question.subject_code} | 
                      <strong> Unit:</strong> {question.unit || 'N/A'}
                    </div>
                    
                    <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1rem' }}>
                      <strong>CO:</strong> {question.co} | 
                      <strong> KL:</strong> {question.kl} | 
                      <strong> Complexity:</strong> {question.complexity}
                    </div>
                  </div>
                  {/* Edit Button */}
                  {canEditQuestion(question) && (
                    <button
                      onClick={() => setEditingQuestion(question)}
                      style={{
                        padding: '8px 16px',
                        background: '#0d6efd',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.9rem',
                        fontWeight: '500'
                      }}
                    >
                      Edit
                    </button>
                  )}
                </div>
                
                <div 
                  style={{ 
                    padding: '1rem',
                    background: '#f8f9fa',
                    borderRadius: '4px',
                    border: '1px solid #e9ecef',
                    marginBottom: '1rem'
                  }}
                  dangerouslySetInnerHTML={{ __html: question.question_text }}
                />

                {/* Feedback Section */}
                {question.moderator_remarks && (
                  <div style={{ 
                    padding: '1rem',
                    background: question.moderator_status === 'rejected' ? '#f8d7da' : '#d1ecf1',
                    borderRadius: '4px',
                    border: `2px solid ${question.moderator_status === 'rejected' ? '#dc3545' : '#bee5eb'}`,
                    marginBottom: '1rem',
                    boxShadow: question.moderator_status === 'rejected' ? '0 2px 8px rgba(220, 53, 69, 0.2)' : 'none'
                  }}>
                    <h5 style={{ 
                      margin: '0 0 0.5rem 0', 
                      color: question.moderator_status === 'rejected' ? '#dc3545' : '#0c5460',
                      fontWeight: 'bold',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      {question.moderator_status === 'rejected' ? '❌' : '✅'} Moderator Feedback:
                    </h5>
                    <p style={{ 
                      margin: 0, 
                      color: question.moderator_status === 'rejected' ? '#dc3545' : '#0c5460',
                      fontWeight: question.moderator_status === 'rejected' ? 'bold' : 'normal',
                      fontSize: question.moderator_status === 'rejected' ? '1rem' : '0.9rem'
                    }}>
                      {question.moderator_remarks}
                    </p>
                  </div>
                )}

                <div style={{ fontSize: '0.8rem', color: '#666', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Created: {new Date(question.created_at).toLocaleString()}</span>
                  <span>Last Updated: {new Date(question.updated_at).toLocaleString()}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
      
      {/* Edit Question Modal */}
      {editingQuestion && (
        <EditQuestion
          question={editingQuestion}
          currentUser={currentUser}
          onClose={() => setEditingQuestion(null)}
          onUpdate={handleQuestionUpdate}
        />
      )}
    </div>
  )
}

export default FacultyDashboard