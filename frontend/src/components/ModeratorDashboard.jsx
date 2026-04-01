import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { moderatorAPI, utilityAPI } from '../services/api'
import EditQuestion from './EditQuestion'
// import dateTimeUtils from '../utils/dateTimeUtils'

const ModeratorDashboard = () => {
  const location = useLocation()
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [filters, setFilters] = useState({
    semester: '',
    subject_code: '',
    department: '',
    status: 'pending'
  })
  const [semesters, setSemesters] = useState([])
  const [subjects, setSubjects] = useState([])
  const [departments, setDepartments] = useState([])
  const [mappedSubjects, setMappedSubjects] = useState([])
  const [view, setView] = useState('questions') // 'questions' or 'subjects'
  const [reviewingQuestion, setReviewingQuestion] = useState(null)
  const [reviewForm, setReviewForm] = useState({
    action: '',
    remarks: ''
  })
  const [editingQuestion, setEditingQuestion] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [lastRefresh, setLastRefresh] = useState(new Date())

  useEffect(() => {
    // Parse URL parameters and set filters
    const urlParams = new URLSearchParams(location.search)
    const urlFilters = {
      semester: urlParams.get('semester') || '',
      subject_code: urlParams.get('subject_code') || '',
      department: urlParams.get('department') || '',
      status: urlParams.get('status') || 'pending'
    }
    setFilters(urlFilters)
    
    fetchDropdownData()
    // Get current user info
    const userData = localStorage.getItem('user')
    if (userData) {
      setCurrentUser(JSON.parse(userData))
    }
  }, [location.search])

  useEffect(() => {
    if (view === 'questions') {
      fetchQuestions()
    } else if (view === 'subjects') {
      fetchMappedSubjects()
    }
  }, [filters, view])

  // Auto-refresh questions every 30 seconds when on questions view
  useEffect(() => {
    let interval
    if (view === 'questions') {
      interval = setInterval(() => {
        fetchQuestions(true) // Show notification for new questions
      }, 30000) // 30 seconds
    }
    
    return () => {
      if (interval) {
        clearInterval(interval)
      }
    }
  }, [view, filters])

  const fetchDropdownData = async () => {
    try {
      // Get only mapped semesters and departments for moderator
      const mappedResponse = await moderatorAPI.getMappedSubjects()
      const mappedSubjects = mappedResponse.data
      
      // Extract unique semesters and departments from mapped subjects
      const uniqueSemesters = [...new Set(mappedSubjects.map(s => s.semester))].sort()
      const uniqueDepartments = [...new Set(mappedSubjects.map(s => s.department))].filter(Boolean)
      
      setSemesters(uniqueSemesters)
      setDepartments(uniqueDepartments)
    } catch (error) {
      console.error('Failed to fetch mapped dropdown data:', error)
      // Fallback to all options if API fails
      try {
        const [semResponse, deptResponse] = await Promise.all([
          utilityAPI.getSemesters(),
          utilityAPI.getDepartments()
        ])
        setSemesters(semResponse.data)
        // Extract department names from objects {id, code, name}
        const deptNames = deptResponse.data.map(dept => dept.name || dept)
        setDepartments(deptNames)
      } catch (fallbackError) {
        console.error('Failed to fetch fallback dropdown data:', fallbackError)
      }
    }
  }

  const fetchQuestions = async (showNewQuestionNotification = false) => {
    try {
      setLoading(true)
      const params = {}
      if (filters.semester) params.semester = filters.semester
      if (filters.subject_code) params.subject_code = filters.subject_code
      if (filters.department) params.department = filters.department
      if (filters.status) params.status = filters.status

      const response = await moderatorAPI.getQuestions(params)
      const newQuestions = response.data
      
      // Check for new questions if this is an auto-refresh
      if (showNewQuestionNotification && questions.length > 0) {
        const newQuestionCount = newQuestions.length - questions.length
        if (newQuestionCount > 0) {
          setMessage({ 
            type: 'success', 
            text: `${newQuestionCount} new question${newQuestionCount > 1 ? 's' : ''} available for review!` 
          })
          setTimeout(() => setMessage(''), 5000)
        }
      }
      
      setQuestions(newQuestions)
      setLastRefresh(new Date())
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch questions for review' })
    } finally {
      setLoading(false)
    }
  }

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

  const handleReview = (question) => {
    setReviewingQuestion(question)
    setReviewForm({ action: '', remarks: '' })
  }

  const submitReview = async () => {
    if (!reviewForm.action) {
      setMessage({ type: 'error', text: 'Please select approve or reject' })
      return
    }

    if (reviewForm.action === 'reject' && !reviewForm.remarks.trim()) {
      setMessage({ type: 'error', text: 'Remarks are mandatory when rejecting a question' })
      return
    }

    try {
      await moderatorAPI.reviewQuestion(reviewingQuestion.id, reviewForm)
      setMessage({ 
        type: 'success', 
        text: `Question ${reviewForm.action}d successfully and auto-locked from Faculty editing` 
      })
      setReviewingQuestion(null)
      fetchQuestions()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to review question' })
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

  const canEditQuestion = (question) => {
    if (!currentUser) return false
    if (question.final_status === 'approved') return false
    if (question.locked_by_hod) return false
    return true
  }

  const handleQuestionUpdate = (updatedQuestion) => {
    setQuestions(questions.map(q => q.id === updatedQuestion.id ? updatedQuestion : q))
    setEditingQuestion(null)
  }

  if (loading && questions.length === 0) {
    return <div className="loading">Loading questions for review...</div>
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2>Moderator Dashboard ({view === 'questions' ? `${questions.length} ${filters.status} questions` : `${mappedSubjects.length} assigned subjects`})</h2>
          {view === 'questions' && (
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', color: '#666' }}>
              Last updated: {lastRefresh.toLocaleTimeString()} • Auto-refresh every 30s
            </p>
          )}
        </div>
        
        {/* View Toggle and Refresh */}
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
            View Questions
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
            Assigned Subjects
          </button>
          {view === 'questions' && (
            <button
              onClick={() => {
                setMessage({ type: 'success', text: 'Refreshing questions...' })
                fetchQuestions()
                setTimeout(() => setMessage(''), 2000)
              }}
              style={{
                padding: '8px 16px',
                background: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              🔄 Refresh
            </button>
          )}
        </div>
        

      </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: '2rem', background: '#f8f9fa' }}>
        <h3>Filters</h3>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          {view === 'questions' && (
            <div className="form-group">
              <label>Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
                className="form-control"
              >
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All Questions</option>
              </select>
            </div>
          )}

          <div className="form-group">
            <label>Department</label>
            <select
              value={filters.department}
              onChange={(e) => setFilters({...filters, department: e.target.value})}
              className="form-control"
            >
              <option value="">All Departments</option>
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

          {view === 'questions' && (
            <div className="form-group">
              <label>Subject Code</label>
              <input
                type="text"
                value={filters.subject_code}
                onChange={(e) => setFilters({...filters, subject_code: e.target.value})}
                className="form-control"
                placeholder="e.g., CS101"
              />
            </div>
          )}
        </div>
      </div>

      {/* Questions List */}
      {view === 'questions' && (
        <>
          {questions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              No questions pending for review.
            </div>
          ) : (
            <div>
              {questions.map((question) => (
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
                
                <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                  {question.moderator_status === 'pending' ? (
                    <button
                      onClick={() => handleReview(question)}
                      className="btn btn-primary"
                      style={{ padding: '8px 16px' }}
                    >
                      Review
                    </button>
                  ) : (
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.8rem', color: '#666' }}>
                        Reviewed: {new Date(question.updated_at).toLocaleString()}
                      </div>
                      {question.moderator_status === 'approved' && (
                        <span style={{ color: '#28a745', fontWeight: 'bold' }}>✅ Approved</span>
                      )}
                      {question.moderator_status === 'rejected' && (
                        <span style={{ color: '#dc3545', fontWeight: 'bold' }}>❌ Rejected</span>
                      )}
                    </div>
                  )}
                  {canEditQuestion(question) && (
                    <button
                      onClick={() => setEditingQuestion(question)}
                      style={{
                        padding: '6px 12px',
                        background: '#17a2b8',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.8rem'
                      }}
                    >
                      Edit
                    </button>
                  )}
                </div>
              </div>
              
              <div 
                style={{ 
                  padding: '1rem',
                  background: '#f8f9fa',
                  borderRadius: '4px',
                  border: '1px solid #e9ecef'
                }}
                dangerouslySetInnerHTML={{ __html: question.question_text }}
              />
              
              {/* Show remarks if question has been reviewed */}
              {question.moderator_remarks && (
                <div style={{ 
                  padding: '1rem',
                  background: question.moderator_status === 'rejected' ? '#f8d7da' : '#d1ecf1',
                  borderRadius: '4px',
                  border: `1px solid ${question.moderator_status === 'rejected' ? '#f5c6cb' : '#bee5eb'}`,
                  marginTop: '1rem'
                }}>
                  <h5 style={{ margin: '0 0 0.5rem 0', color: question.moderator_status === 'rejected' ? '#721c24' : '#0c5460' }}>
                    My Remarks:
                  </h5>
                  <p style={{ margin: 0, color: question.moderator_status === 'rejected' ? '#721c24' : '#0c5460' }}>
                    {question.moderator_remarks}
                  </p>
                </div>
              )}

              <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.5rem' }}>
                Submitted: {new Date(question.created_at).toLocaleString()}
                {question.updated_at !== question.created_at && (
                  <span> | Last Updated: {new Date(question.updated_at).toLocaleString()}</span>
                )}
              </div>
            </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Subjects List */}
      {view === 'subjects' && (
        <>
          {mappedSubjects.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#666', background: '#f8f9fa', borderRadius: '8px' }}>
              <h4>No Subjects Assigned</h4>
              <p>You have not been assigned to moderate any subjects yet. Contact HOD for subject assignments.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              {mappedSubjects.map((subject, index) => (
                <div key={subject.mapping_id} className="card" style={{ border: '2px solid #dee2e6', padding: '2rem', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                  {/* Assignment Number */}
                  <div style={{ position: 'absolute', top: '1rem', right: '1rem', background: '#6c757d', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                    Assignment #{index + 1}
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '2rem' }}>
                    <div style={{ flex: 1 }}>
                      {/* Subject Title */}
                      <h3 style={{ margin: '0 0 1rem 0', color: '#212529', fontSize: '1.5rem' }}>
                        📚 {subject.code} - {subject.name}
                      </h3>
                      
                      {/* Badges */}
                      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                        <div style={{ background: '#0d6efd', color: 'white', padding: '8px 16px', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '500' }}>
                          📖 Semester {subject.semester}
                        </div>
                        <div style={{ background: '#17a2b8', color: 'white', padding: '8px 16px', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '500' }}>
                          🏛️ {subject.department}
                        </div>
                        <div style={{ background: subject.question_count > 0 ? '#28a745' : '#6c757d', color: 'white', padding: '8px 16px', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '500' }}>
                          📝 {subject.question_count || 0} Total Questions
                        </div>
                        {subject.pending_count > 0 && (
                          <div style={{ background: '#ffc107', color: '#000', padding: '8px 16px', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '600' }}>
                            ⏳ {subject.pending_count} Pending Review
                          </div>
                        )}
                        {subject.approved_count > 0 && (
                          <div style={{ background: '#28a745', color: 'white', padding: '8px 16px', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '500' }}>
                            ✅ {subject.approved_count} Approved
                          </div>
                        )}
                        {subject.rejected_count > 0 && (
                          <div style={{ background: '#dc3545', color: 'white', padding: '8px 16px', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '500' }}>
                            ❌ {subject.rejected_count} Rejected
                          </div>
                        )}
                      </div>
                      
                      {/* Faculty and HOD Info */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                        <div style={{ background: '#e7f3ff', padding: '1rem', borderRadius: '8px', border: '2px solid #0d6efd' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '1.5rem' }}>👨‍🏫</span>
                            <h5 style={{ margin: 0, color: '#0d6efd', fontSize: '0.9rem' }}>Faculty</h5>
                          </div>
                          <p style={{ margin: 0, fontWeight: '600', color: '#212529' }}>{subject.faculty_name || 'Not Assigned'}</p>
                        </div>
                        
                        {subject.hod_name && (
                          <div style={{ background: '#fff3cd', padding: '1rem', borderRadius: '8px', border: '2px solid #ffc107' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                              <span style={{ fontSize: '1.5rem' }}>👔</span>
                              <h5 style={{ margin: 0, color: '#856404', fontSize: '0.9rem' }}>HOD</h5>
                            </div>
                            <p style={{ margin: 0, fontWeight: '600', color: '#212529' }}>{subject.hod_name}</p>
                          </div>
                        )}
                      </div>
                      
                      {/* Assignment Date */}
                      {subject.created_at && (
                        <div style={{ fontSize: '0.85rem', color: '#6c757d', marginTop: '0.5rem' }}>
                          📅 Assigned on: {new Date(subject.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                      )}
                    </div>
                    
                    {/* Action Buttons */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: '180px' }}>
                      <button
                        onClick={() => {
                          setView('questions')
                          setFilters({
                            ...filters,
                            semester: subject.semester,
                            subject_code: subject.code,
                            status: 'pending'
                          })
                        }}
                        style={{
                          padding: '12px 20px',
                          background: subject.pending_count > 0 ? '#ffc107' : '#0d6efd',
                          color: subject.pending_count > 0 ? '#000' : 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.95rem',
                          fontWeight: '600',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                        }}
                      >
                        {subject.pending_count > 0 ? `⏳ Review ${subject.pending_count} Pending` : '📝 View Questions'}
                      </button>
                      
                      <button
                        onClick={() => {
                          setView('questions')
                          setFilters({
                            ...filters,
                            semester: subject.semester,
                            subject_code: subject.code,
                            status: 'all'
                          })
                        }}
                        style={{
                          padding: '10px 20px',
                          background: 'white',
                          color: '#0d6efd',
                          border: '2px solid #0d6efd',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          fontWeight: '500'
                        }}
                      >
                        📊 View All Questions
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Review Modal */}
      {reviewingQuestion && (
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
            <h3>Review Question</h3>
            
            <div style={{ marginBottom: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '4px' }}>
              <div dangerouslySetInnerHTML={{ __html: reviewingQuestion.question_text }} />
            </div>
            
            <div className="form-group">
              <label>Decision *</label>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="radio"
                    name="action"
                    value="approve"
                    checked={reviewForm.action === 'approve'}
                    onChange={(e) => setReviewForm({...reviewForm, action: e.target.value})}
                  />
                  Approve
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="radio"
                    name="action"
                    value="reject"
                    checked={reviewForm.action === 'reject'}
                    onChange={(e) => setReviewForm({...reviewForm, action: e.target.value})}
                  />
                  Reject
                </label>
              </div>
            </div>

            {reviewForm.action === 'reject' && (
              <div className="form-group">
                <label>Remarks for Rejection *</label>
                <textarea
                  value={reviewForm.remarks}
                  onChange={(e) => setReviewForm({...reviewForm, remarks: e.target.value})}
                  className="form-control"
                  rows={4}
                  placeholder="Please provide detailed feedback for rejection..."
                  required
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button onClick={submitReview} className="btn btn-primary">
                Submit Review
              </button>
              <button onClick={() => setReviewingQuestion(null)} className="btn btn-secondary">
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

export default ModeratorDashboard