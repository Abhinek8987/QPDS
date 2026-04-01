import React, { useState, useEffect } from 'react'
import { questionAPI, facultyAPI, moderatorAPI } from '../services/api'
import RichTextEditor from './RichTextEditor'

const EditQuestion = ({ question, onClose, onUpdate, currentUser }) => {
  const [formData, setFormData] = useState({
    question_text: '',
    marks: 5,
    unit: '',
    semester: '',
    subject_code: '',
    co: 1,
    kl: 1,
    complexity: 'Easy'
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [availableSemesters, setAvailableSemesters] = useState([])

  useEffect(() => {
    if (question) {
      setFormData({
        question_text: question.question_text || '',
        marks: question.marks || 5,
        unit: question.unit || '',
        semester: question.semester || '',
        subject_code: question.subject_code || '',
        co: question.co || 1,
        kl: question.kl || 1,
        complexity: question.complexity || 'Easy'
      })
    }
    fetchAvailableSemesters()
  }, [question])

  const fetchAvailableSemesters = async () => {
    try {
      let response
      if (currentUser?.role === 'Faculty') {
        response = await facultyAPI.getMappedSubjects()
      } else if (currentUser?.role === 'Moderator') {
        response = await moderatorAPI.getMappedSubjects()
      } else {
        // For HOD/Admin, show all semesters
        setAvailableSemesters(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'])
        return
      }
      
      const mappedSubjects = response.data
      const uniqueSemesters = [...new Set(mappedSubjects.map(s => s.semester))].sort()
      setAvailableSemesters(uniqueSemesters)
    } catch (error) {
      console.error('Failed to fetch available semesters:', error)
      // Fallback to all semesters
      setAvailableSemesters(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'])
    }
  }

  // Handle MathJax rendering in preview mode
  useEffect(() => {
    if (showPreview && window.MathJax && formData.question_text) {
      // Small delay to ensure DOM is updated
      setTimeout(() => {
        const previewElement = document.querySelector('.question-preview')
        if (previewElement) {
          window.MathJax.typesetPromise([previewElement]).catch((err) => {
            console.warn('MathJax rendering error:', err)
          })
        }
      }, 100)
    }
  }, [showPreview, formData.question_text])

  // Add CSS styles for preview mode
  useEffect(() => {
    const styleId = 'edit-question-preview-styles'
    
    if (showPreview) {
      // Add styles when preview mode is active
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style')
        style.id = styleId
        style.textContent = `
          .question-preview img {
            max-width: 100% !important;
            height: auto !important;
            border-radius: 4px;
            margin: 10px 0;
            display: block;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }
          
          .question-preview table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
            font-size: 0.95rem;
          }
          
          .question-preview table th,
          .question-preview table td {
            border: 1px solid #ddd;
            padding: 8px 12px;
            text-align: left;
          }
          
          .question-preview table th {
            background-color: #f8f9fa;
            font-weight: bold;
          }
          
          .question-preview table tr:nth-child(even) {
            background-color: #f9f9f9;
          }
          
          .question-preview ul, 
          .question-preview ol {
            margin: 10px 0;
            padding-left: 25px;
          }
          
          .question-preview li {
            margin: 5px 0;
          }
          
          .question-preview p {
            margin: 10px 0;
          }
          
          .question-preview h1, 
          .question-preview h2, 
          .question-preview h3, 
          .question-preview h4, 
          .question-preview h5, 
          .question-preview h6 {
            margin: 15px 0 10px 0;
            color: #333;
          }
          
          .question-preview strong {
            font-weight: bold;
          }
          
          .question-preview em {
            font-style: italic;
          }
          
          .question-preview u {
            text-decoration: underline;
          }
          
          .question-preview sub {
            vertical-align: sub;
            font-size: smaller;
          }
          
          .question-preview sup {
            vertical-align: super;
            font-size: smaller;
          }
          
          .question-preview code {
            background-color: #f1f3f4;
            padding: 2px 4px;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
          }
          
          .question-preview pre {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 4px;
            overflow-x: auto;
            margin: 15px 0;
          }
          
          .question-preview blockquote {
            border-left: 4px solid #007bff;
            padding-left: 15px;
            margin: 15px 0;
            color: #666;
            font-style: italic;
          }
        `
        document.head.appendChild(style)
      }
    }
    
    // Cleanup function to remove styles when component unmounts
    return () => {
      const existingStyle = document.getElementById(styleId)
      if (existingStyle && !showPreview) {
        existingStyle.remove()
      }
    }
  }, [showPreview])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const response = await questionAPI.updateQuestion(question.id, formData)
      setMessage({ type: 'success', text: '✅ Question updated successfully! You can continue editing or close this window.' })
      onUpdate(response.data)
      // Don't close automatically - let user decide when to close
      // setTimeout(() => onClose(), 1500)
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to update question' 
      })
    } finally {
      setLoading(false)
    }
  }

  const handleLockToggle = async () => {
    try {
      const lockData = {
        locked: currentUser.role === 'Moderator' 
          ? !question.locked_by_moderator 
          : !question.locked_by_hod
      }
      const response = await questionAPI.toggleQuestionLock(question.id, lockData)
      setMessage({ type: 'success', text: response.data.message })
      onUpdate(response.data.question)
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Failed to update lock status' 
      })
    }
  }

  const canEdit = () => {
    if (question.final_status === 'approved') return false
    if (currentUser.role === 'Admin') return true
    if (currentUser.role === 'Faculty') {
      return question.faculty_id === currentUser.id && 
             !question.locked_by_moderator && 
             !question.locked_by_hod
    }
    if (currentUser.role === 'Moderator') {
      return !question.locked_by_hod
    }
    if (currentUser.role === 'HOD') {
      return true
    }
    if (currentUser.role === 'COE') {
      return false // COE is view-only
    }
    return false
  }

  const canLock = () => {
    return ['Moderator', 'HOD'].includes(currentUser.role) && 
           question.final_status !== 'approved'
  }

  const getLockStatus = () => {
    if (question.final_status === 'approved') {
      return { text: 'Finally Approved - No Editing Allowed', color: '#28a745', icon: '🔒' }
    }
    if (question.locked_by_hod) {
      return { text: 'Locked by HOD', color: '#dc3545', icon: '🔒' }
    }
    if (question.locked_by_moderator) {
      return { text: 'Locked by Moderator', color: '#ffc107', icon: '🔒' }
    }
    return { text: 'Editable', color: '#28a745', icon: '✏️' }
  }

  const lockStatus = getLockStatus()

  return (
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
        borderRadius: '8px',
        width: '90%',
        maxWidth: '800px',
        maxHeight: '90vh',
        overflow: 'auto',
        padding: '2rem'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3>Edit Question</h3>
          <button 
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>

        {/* Lock Status */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '1rem', 
          marginBottom: '1.5rem',
          padding: '1rem',
          background: '#f8f9fa',
          borderRadius: '6px',
          border: `2px solid ${lockStatus.color}`
        }}>
          <span style={{ fontSize: '1.2rem' }}>{lockStatus.icon}</span>
          <div>
            <strong>Status: </strong>
            <span style={{ color: lockStatus.color, fontWeight: 'bold' }}>
              {lockStatus.text}
            </span>
          </div>
          {canLock() && (
            <button
              onClick={handleLockToggle}
              style={{
                marginLeft: 'auto',
                padding: '6px 12px',
                background: currentUser.role === 'Moderator' 
                  ? (question.locked_by_moderator ? '#28a745' : '#ffc107')
                  : (question.locked_by_hod ? '#28a745' : '#dc3545'),
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.9rem'
              }}
            >
              {currentUser.role === 'Moderator' 
                ? (question.locked_by_moderator ? 'Unlock for Faculty' : 'Lock from Faculty')
                : (question.locked_by_hod ? 'Unlock for All' : 'Lock from Faculty/Moderator')
              }
            </button>
          )}
        </div>

        {message && (
          <div className={message.type === 'error' ? 'error' : 'success'} style={{ marginBottom: '1rem' }}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Basic Info */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div>
              <label>Semester *</label>
              <select
                value={formData.semester}
                onChange={(e) => setFormData({...formData, semester: e.target.value})}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #dee2e6', borderRadius: '4px' }}
                required
                disabled={!canEdit()}
              >
                <option value="">
                  {availableSemesters.length === 0 ? 'No mapped semesters' : 'Select Semester'}
                </option>
                {availableSemesters.map(sem => (
                  <option key={sem} value={sem}>Semester {sem}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Subject Code *</label>
              <input
                type="text"
                value={formData.subject_code}
                onChange={(e) => setFormData({...formData, subject_code: e.target.value})}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #dee2e6', borderRadius: '4px' }}
                required
                disabled={!canEdit()}
              />
            </div>
            <div>
              <label>Marks *</label>
              <input
                type="number"
                value={formData.marks}
                onChange={(e) => setFormData({...formData, marks: parseInt(e.target.value)})}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #dee2e6', borderRadius: '4px' }}
                min="1"
                max="100"
                required
                disabled={!canEdit()}
              />
            </div>
            <div>
              <label>Unit/Chapter</label>
              <input
                type="text"
                value={formData.unit}
                onChange={(e) => setFormData({...formData, unit: e.target.value})}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #dee2e6', borderRadius: '4px' }}
                disabled={!canEdit()}
              />
            </div>
          </div>

          {/* Question Text */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <label>Question Text *</label>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setShowPreview(!showPreview)}
                  style={{
                    padding: '8px 16px',
                    background: showPreview ? '#28a745' : '#007bff',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: '500',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {showPreview ? '📝 Switch to Edit Mode' : '👁️ Switch to Preview Mode'}
                </button>
                <div style={{ 
                  fontSize: '0.85rem', 
                  color: '#666',
                  fontStyle: 'italic'
                }}>
                  {showPreview 
                    ? 'Preview shows exactly how question appears in PDF/View Questions' 
                    : canEdit() 
                      ? 'Edit mode allows you to modify the question content'
                      : 'View-only mode - you can switch to preview to see formatted content'
                  }
                </div>
              </div>
            </div>
            <div style={{ opacity: canEdit() ? 1 : 0.6, pointerEvents: canEdit() ? 'auto' : 'none' }}>
              {!showPreview ? (
                // Edit Mode - Show Editor
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                    Question Text *
                  </label>
                  <RichTextEditor
                    content={formData.question_text}
                    onChange={(content) => setFormData({...formData, question_text: content})}
                  />
                </div>
              ) : (
                // Preview Mode - Show Rendered Content
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
                    Question Preview (PDF/View Questions Format)
                  </label>
                  <div style={{ 
                    border: '2px solid #007bff', 
                    borderRadius: '8px', 
                    padding: '1.5rem',
                    background: 'white',
                    minHeight: '300px',
                    boxShadow: '0 2px 10px rgba(0,123,255,0.1)'
                  }}>
                    <div 
                      className="question-preview"
                      style={{ 
                        fontSize: '1rem',
                        lineHeight: '1.6',
                        color: '#333',
                        // Ensure proper rendering of all content types
                        wordWrap: 'break-word',
                        overflowWrap: 'break-word'
                      }}
                      dangerouslySetInnerHTML={{ 
                        __html: formData.question_text || '<em style="color: #666;">No content to preview...</em>' 
                      }}
                    />
                  </div>
                  

                  <div style={{ 
                    marginTop: '1rem', 
                    padding: '0.75rem', 
                    background: '#e3f2fd', 
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    color: '#1565c0'
                  }}>
                    <strong>📋 Preview Info:</strong> This shows exactly how the question will appear in View Questions page and PDF generation. 
                    Images, tables, equations, and formatting are rendered as they will be seen by users.
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Additional Details */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <div>
              <label>Course Outcome (CO) *</label>
              <select
                value={formData.co}
                onChange={(e) => setFormData({...formData, co: parseInt(e.target.value)})}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #dee2e6', borderRadius: '4px' }}
                required
                disabled={!canEdit()}
              >
                {[1, 2, 3, 4, 5].map(num => (
                  <option key={num} value={num}>CO{num}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Knowledge Level (KL) *</label>
              <select
                value={formData.kl}
                onChange={(e) => setFormData({...formData, kl: parseInt(e.target.value)})}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #dee2e6', borderRadius: '4px' }}
                required
                disabled={!canEdit()}
              >
                {[1, 2, 3, 4, 5].map(num => (
                  <option key={num} value={num}>KL{num}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Complexity Level *</label>
              <select
                value={formData.complexity}
                onChange={(e) => setFormData({...formData, complexity: e.target.value})}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #dee2e6', borderRadius: '4px' }}
                required
                disabled={!canEdit()}
              >
                <option value="Easy">Easy</option>
                <option value="Moderate">Moderate</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            {canEdit() && (
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '12px 24px',
                  background: loading ? '#6c757d' : '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '1rem',
                  fontWeight: '500'
                }}
              >
                {loading ? 'Updating...' : 'Update Question'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '12px 24px',
                background: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '500'
              }}
            >
              {canEdit() ? 'Cancel' : 'Close'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EditQuestion