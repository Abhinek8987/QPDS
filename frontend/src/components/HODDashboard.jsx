import React, { useState, useEffect } from 'react'
import { hodAPI, utilityAPI } from '../services/api'
import EditQuestion from './EditQuestion'

const HODDashboard = () => {
  const [questions, setQuestions] = useState([])
  const [subjects, setSubjects] = useState({})
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [view, setView] = useState('questions') // 'questions' or 'subjects'
  const [filters, setFilters] = useState({
    semester: '',
    subject_code: '',
    status: 'all'
  })
  const [semesters, setSemesters] = useState([])
  const [departments, setDepartments] = useState([])
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [approvalForm, setApprovalForm] = useState({
    action: '',
    remarks: ''
  })
  const [editingQuestion, setEditingQuestion] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  })



  useEffect(() => {
    fetchQuestions()
    fetchSubjects()
    fetchDropdownData()
    // Get current user info
    const userData = localStorage.getItem('user')
    if (userData) {
      setCurrentUser(JSON.parse(userData))
    }
  }, [])

  useEffect(() => {
    if (view === 'questions') {
      fetchQuestions()
    } else if (view === 'subjects') {
      fetchSubjects()
    }
  }, [filters, view])

  const fetchDropdownData = async () => {
    try {
      const [semResponse, deptResponse] = await Promise.all([
        utilityAPI.getSemesters(),
        utilityAPI.getDepartments()
      ])
      setSemesters(semResponse.data)
      // Extract department names from objects {id, code, name}
      const deptNames = deptResponse.data.map(dept => dept.name || dept)
      setDepartments(deptNames)
    } catch (error) {
      console.error('Failed to fetch dropdown data:', error)
    }
  }

  const fetchQuestions = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filters.semester) params.semester = filters.semester
      if (filters.subject_code) params.subject_code = filters.subject_code

      const response = await hodAPI.getQuestions(params)
      setQuestions(response.data)
      
      // Calculate stats
      const total = response.data.length
      const pending = response.data.filter(q => q.final_status === 'pending').length
      const approved = response.data.filter(q => q.final_status === 'approved').length
      const rejected = response.data.filter(q => q.final_status === 'rejected').length
      setStats({ total, pending, approved, rejected })
      
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch questions' })
    } finally {
      setLoading(false)
    }
  }

  const fetchSubjects = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filters.semester) params.semester = filters.semester

      const response = await hodAPI.getSubjects(params)
      setSubjects(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch subjects for approval' })
    } finally {
      setLoading(false)
    }
  }



  const handleSubjectApproval = (subjectCode, questions) => {
    setSelectedSubject({ code: subjectCode, questions })
    setApprovalForm({ action: '', remarks: '' })
  }

  const submitApproval = async () => {
    if (!approvalForm.action) {
      setMessage({ type: 'error', text: 'Please select approve or reject' })
      return
    }

    try {
      const semester = selectedSubject.questions[0]?.semester
      await hodAPI.approveSubject({
        subject_code: selectedSubject.code,
        semester: semester,
        action: approvalForm.action,
        remarks: approvalForm.remarks
      })
      
      setMessage({ 
        type: 'success', 
        text: `Subject ${selectedSubject.code} ${approvalForm.action}d successfully${approvalForm.action === 'approve' ? ' - All questions are now locked from editing' : ''}` 
      })
      setSelectedSubject(null)
      
      // Refresh both questions and subjects data
      fetchQuestions()
      fetchSubjects()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to process approval' })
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
      fontSize: '0.8rem'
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

  const getSubjectStats = (questions) => {
    const total = questions.length
    const approved = questions.filter(q => q.moderator_status === 'approved').length
    const pending = questions.filter(q => q.moderator_status === 'pending').length
    const rejected = questions.filter(q => q.moderator_status === 'rejected').length
    
    return { total, approved, pending, rejected }
  }

  const canEditQuestion = (question) => {
    if (!currentUser) return false
    if (question.final_status === 'approved') return false
    return true
  }

  const handleQuestionUpdate = (updatedQuestion) => {
    // Update the question in both questions array and subjects object
    setQuestions(questions.map(q => q.id === updatedQuestion.id ? updatedQuestion : q))
    
    const updatedSubjects = { ...subjects }
    Object.keys(updatedSubjects).forEach(subjectCode => {
      updatedSubjects[subjectCode] = updatedSubjects[subjectCode].map(q => 
        q.id === updatedQuestion.id ? updatedQuestion : q
      )
    })
    setSubjects(updatedSubjects)
    setEditingQuestion(null)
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

  const filteredQuestions = questions.filter(question => {
    if (filters.status === 'all') return true
    if (filters.status === 'pending') return question.final_status === 'pending'
    if (filters.status === 'approved') return question.final_status === 'approved'
    if (filters.status === 'rejected') return question.final_status === 'rejected'
    return true
  })

  if (loading && questions.length === 0 && Object.keys(subjects).length === 0) {
    return <div className="loading">Loading HOD dashboard...</div>
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>HOD Dashboard ({view === 'questions' ? `${stats.total} questions` : `${Object.keys(subjects).length} subjects`})</h2>
        
        {/* View Toggle */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setView('questions')}
            style={{
              padding: '8px 16px',
              background: view === 'questions' ? '#0d6efd' : '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            All Questions
          </button>
          <button
            onClick={() => setView('subjects')}
            style={{
              padding: '8px 16px',
              background: view === 'subjects' ? '#0d6efd' : '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Subject Review
          </button>
        </div>
      </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Statistics - Only show in questions view */}
      {view === 'questions' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ background: '#17a2b8', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.total}</h3>
            <p style={{ margin: 0 }}>Total Questions</p>
          </div>
          <div style={{ background: '#ffc107', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.pending}</h3>
            <p style={{ margin: 0 }}>Pending Final Approval</p>
          </div>
          <div style={{ background: '#28a745', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.approved}</h3>
            <p style={{ margin: 0 }}>Finally Approved</p>
          </div>
          <div style={{ background: '#dc3545', color: 'white', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>{stats.rejected}</h3>
            <p style={{ margin: 0 }}>Rejected</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: '2rem', background: '#f8f9fa' }}>
        <h3>Filters</h3>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div className="form-group">
            <label>Semester</label>
            <select
              value={filters.semester}
              onChange={(e) => setFilters({...filters, semester: e.target.value})}
              className="form-control"
            >
              <option value="">All Semesters</option>
              {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].map(sem => (
                <option key={sem} value={sem}>{sem}</option>
              ))}
            </select>
          </div>

          {view === 'questions' && (
            <>
              <div className="form-group">
                <label>Subject Code</label>
                <input
                  type="text"
                  value={filters.subject_code}
                  onChange={(e) => setFilters({...filters, subject_code: e.target.value})}
                  className="form-control"
                  placeholder="e.g., CS501"
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({...filters, status: e.target.value})}
                  className="form-control"
                >
                  <option value="all">All Questions</option>
                  <option value="pending">Pending Final Approval</option>
                  <option value="approved">Finally Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Questions List View */}
      {view === 'questions' && (
        <>
          {filteredQuestions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              {filters.status === 'all' ? 'No questions found.' : `No ${filters.status} questions found.`}
            </div>
          ) : (
            <div>
              {filteredQuestions.map((question) => {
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
                          <strong>Faculty:</strong> {question.faculty_name} | 
                          <strong> Semester:</strong> {question.semester} | 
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
                        border: `1px solid ${question.moderator_status === 'rejected' ? '#f5c6cb' : '#bee5eb'}`,
                        marginBottom: '1rem'
                      }}>
                        <h5 style={{ margin: '0 0 0.5rem 0', color: question.moderator_status === 'rejected' ? '#721c24' : '#0c5460' }}>
                          Moderator Feedback:
                        </h5>
                        <p style={{ margin: 0, color: question.moderator_status === 'rejected' ? '#721c24' : '#0c5460' }}>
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
        </>
      )}

      {/* Subjects List View */}
      {view === 'subjects' && (
        <>
          {Object.keys(subjects).length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              No subjects available for approval.
            </div>
          ) : (
            <div>
              {Object.entries(subjects).map(([subjectCode, subjectQuestions]) => {
                const stats = getSubjectStats(subjectQuestions)
                const semester = subjectQuestions[0]?.semester
                const department = subjectQuestions[0]?.faculty?.department || 'Unknown'
                
                return (
                  <div key={subjectCode} className="card" style={{ marginBottom: '1rem', border: '1px solid #dee2e6' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.5rem 0', color: '#495057' }}>
                          {subjectCode} - Semester {semester}
                        </h4>
                        
                        <div style={{ fontSize: '0.9rem', color: '#666', marginBottom: '1rem' }}>
                          <strong>Department:</strong> {department}
                        </div>
                        
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                          <div style={{ background: '#17a2b8', color: 'white', padding: '8px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                            Total: {stats.total}
                          </div>
                          <div style={{ background: '#28a745', color: 'white', padding: '8px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                            Approved: {stats.approved}
                          </div>
                          <div style={{ background: '#ffc107', color: 'white', padding: '8px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                            Pending: {stats.pending}
                          </div>
                          <div style={{ background: '#dc3545', color: 'white', padding: '8px 12px', borderRadius: '4px', fontSize: '0.9rem' }}>
                            Rejected: {stats.rejected}
                          </div>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleSubjectApproval(subjectCode, subjectQuestions)}
                        className="btn btn-primary"
                        style={{ padding: '8px 16px' }}
                      >
                        Review Subject
                      </button>
                    </div>
                    
                    {/* Sample Questions Preview */}
                    <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '4px' }}>
                      <h5 style={{ margin: '0 0 1rem 0' }}>Sample Questions ({Math.min(3, subjectQuestions.length)} of {subjectQuestions.length})</h5>
                      {subjectQuestions.slice(0, 3).map((question, index) => (
                        <div key={question.id} style={{ marginBottom: '0.5rem', padding: '0.5rem', background: 'white', borderRadius: '4px' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <span style={getStatusBadge(question.moderator_status)}>
                              {question.moderator_status}
                            </span>
                            <span style={getDifficultyBadge(question.difficulty)}>
                              {question.difficulty}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: '#666' }}>
                              {question.marks} marks
                            </span>
                          </div>
                          <div 
                            style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}
                            dangerouslySetInnerHTML={{ 
                              __html: question.question_text.length > 100 
                                ? question.question_text.substring(0, 100) + '...' 
                                : question.question_text 
                            }}
                          />
                          {question.moderator_remarks && (
                            <div style={{ 
                              fontSize: '0.8rem', 
                              color: '#666', 
                              fontStyle: 'italic',
                              background: '#e9ecef',
                              padding: '0.5rem',
                              borderRadius: '4px',
                              marginTop: '0.5rem'
                            }}>
                              <strong>Moderator Remarks:</strong> {question.moderator_remarks.length > 50 
                                ? question.moderator_remarks.substring(0, 50) + '...' 
                                : question.moderator_remarks}
                            </div>
                          )}
                        </div>
                      ))}
                      {subjectQuestions.length > 3 && (
                        <div style={{ fontSize: '0.8rem', color: '#666', fontStyle: 'italic' }}>
                          ... and {subjectQuestions.length - 3} more questions
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}





      {/* Approval Modal */}
      {selectedSubject && (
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
            maxWidth: '800px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h3>Subject Approval - {selectedSubject.code}</h3>
            
            <div style={{ marginBottom: '2rem' }}>
              <h4>All Questions in Subject ({selectedSubject.questions.length})</h4>
              <div style={{ maxHeight: '300px', overflow: 'auto', border: '1px solid #dee2e6', borderRadius: '4px' }}>
                {selectedSubject.questions.map((question, index) => (
                  <div key={question.id} style={{ 
                    padding: '1rem', 
                    borderBottom: index < selectedSubject.questions.length - 1 ? '1px solid #dee2e6' : 'none',
                    background: index % 2 === 0 ? '#f8f9fa' : 'white'
                  }}>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <span style={getStatusBadge(question.moderator_status)}>
                        {question.moderator_status}
                      </span>
                      <span style={getDifficultyBadge(question.difficulty)}>
                        {question.difficulty}
                      </span>
                      <div style={{ fontSize: '0.8rem', color: '#666', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{question.marks} marks | Faculty: {question.faculty_name}</span>
                        {canEditQuestion(question) && (
                          <button
                            onClick={() => setEditingQuestion(question)}
                            style={{
                              padding: '4px 8px',
                              background: '#17a2b8',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.7rem'
                            }}
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                    <div 
                      style={{ fontSize: '0.9rem' }}
                      dangerouslySetInnerHTML={{ __html: question.question_text }}
                    />
                    {question.moderator_remarks && (
                      <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#fff3cd', borderRadius: '4px', fontSize: '0.8rem' }}>
                        <strong>Moderator Remarks:</strong> {question.moderator_remarks}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            <div className="form-group">
              <label>Decision for Entire Subject *</label>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="radio"
                    name="action"
                    value="approve"
                    checked={approvalForm.action === 'approve'}
                    onChange={(e) => setApprovalForm({...approvalForm, action: e.target.value})}
                  />
                  Approve Subject
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="radio"
                    name="action"
                    value="reject"
                    checked={approvalForm.action === 'reject'}
                    onChange={(e) => setApprovalForm({...approvalForm, action: e.target.value})}
                  />
                  Reject Subject
                </label>
              </div>
            </div>

            {approvalForm.action === 'reject' && (
              <div className="form-group">
                <label>Remarks for Rejection *</label>
                <textarea
                  value={approvalForm.remarks}
                  onChange={(e) => setApprovalForm({...approvalForm, remarks: e.target.value})}
                  className="form-control"
                  rows={4}
                  placeholder="Please provide detailed feedback for subject rejection..."
                  required
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button onClick={submitApproval} className="btn btn-primary">
                Submit Decision
              </button>
              <button onClick={() => setSelectedSubject(null)} className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </div>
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

export default HODDashboard