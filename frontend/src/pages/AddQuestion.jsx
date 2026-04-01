import React, { useState, useEffect, useRef } from 'react'
import RichTextEditor from '../components/RichTextEditor'
import { facultyAPI, utilityAPI } from '../services/api'

const AddQuestion = () => {
  const [questionText, setQuestionText] = useState('')
  const [marks, setMarks] = useState(5)
  const [unit, setUnit] = useState('')
  const [department, setDepartment] = useState(() => {
    return localStorage.getItem('addQuestion_department') || ''
  })
  const [semester, setSemester] = useState(() => {
    return localStorage.getItem('addQuestion_semester') || ''
  })
  const [subjectName, setSubjectName] = useState(() => {
    return localStorage.getItem('addQuestion_subjectName') || ''
  })
  const [subjectCode, setSubjectCode] = useState(() => {
    return localStorage.getItem('addQuestion_subjectCode') || ''
  })
  const [co, setCo] = useState(1)
  const [kl, setKl] = useState(1)
  const [complexity, setComplexity] = useState('Easy')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [semesters, setSemesters] = useState([])
  const [subjects, setSubjects] = useState([])
  const [departments, setDepartments] = useState([])
  const [autoCorrectSuggestions, setAutoCorrectSuggestions] = useState([])
  const [editorKey, setEditorKey] = useState(0) // Key to force editor re-render
  const editorRef = useRef(null)

  useEffect(() => {
    fetchSemesters()
    fetchDepartments()
  }, [])

  // Save form state to localStorage
  useEffect(() => {
    if (department) {
      localStorage.setItem('addQuestion_department', department)
    }
  }, [department])

  useEffect(() => {
    if (semester) {
      localStorage.setItem('addQuestion_semester', semester)
    }
  }, [semester])

  useEffect(() => {
    if (subjectName) {
      localStorage.setItem('addQuestion_subjectName', subjectName)
    }
  }, [subjectName])

  useEffect(() => {
    if (subjectCode) {
      localStorage.setItem('addQuestion_subjectCode', subjectCode)
    }
  }, [subjectCode])

  // Ensure editor content is cleared when questionText is empty
  useEffect(() => {
    if (questionText === '' && editorRef.current) {
      // Additional check to ensure editor is truly empty
      setTimeout(() => {
        if (editorRef.current && editorRef.current.getHTML && editorRef.current.getHTML() !== '<p></p>') {
          editorRef.current.commands.clearContent()
        }
      }, 50)
    }
  }, [questionText, editorKey])

  useEffect(() => {
    if (department && semester) {
      fetchSubjects()
    } else {
      setSubjects([])
      setSubjectName('')
      setSubjectCode('')
    }
  }, [department, semester])

  useEffect(() => {
    // Auto-select subject code when subject name is selected
    if (subjectName) {
      const selectedSubject = subjects.find(s => s.name === subjectName)
      if (selectedSubject) {
        setSubjectCode(selectedSubject.code)
      }
    }
  }, [subjectName, subjects])

  const fetchSemesters = async () => {
    try {
      // For faculty, get only mapped semesters
      const response = await facultyAPI.getMappedSubjects()
      const mappedSubjects = response.data
      
      // Extract unique semesters from mapped subjects
      const uniqueSemesters = [...new Set(mappedSubjects.map(s => s.semester))].sort()
      setSemesters(uniqueSemesters)
      
      // If no mapped subjects, show message
      if (mappedSubjects.length === 0) {
        setMessage({ 
          type: 'warning', 
          text: 'No subjects mapped to you. Please contact HOD for subject assignments.' 
        })
      }
    } catch (error) {
      console.error('Failed to fetch mapped semesters:', error)
      // Fallback to all semesters if API fails
      const response = await utilityAPI.getSemesters()
      setSemesters(response.data)
    }
  }

  const fetchDepartments = async () => {
    try {
      // For faculty, get only mapped departments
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

  const fetchSubjects = async () => {
    try {
      // Get only mapped subjects for faculty
      const mappedResponse = await facultyAPI.getMappedSubjects({ department, semester })
      
      if (mappedResponse.data && mappedResponse.data.length > 0) {
        setSubjects(mappedResponse.data)
        setMessage('') // Clear any previous messages
      } else {
        setSubjects([])
        setMessage({ 
          type: 'warning', 
          text: `No subjects mapped for ${department}, Semester ${semester}. Contact HOD for subject mapping.` 
        })
      }
    } catch (error) {
      console.error('Failed to fetch mapped subjects:', error)
      setSubjects([])
      setMessage({ 
        type: 'error', 
        text: 'Failed to load mapped subjects. Please contact HOD for subject mapping.' 
      })
    }
  }

  const handleTabKeyPress = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      // Simple auto-correction suggestions (can be enhanced with AI)
      const suggestions = getAutoCorrectSuggestions(questionText)
      if (suggestions.length > 0) {
        setAutoCorrectSuggestions(suggestions)
      }
    }
  }

  const getAutoCorrectSuggestions = (text) => {
    // Basic grammar and spelling suggestions
    const corrections = [
      { original: 'teh', corrected: 'the' },
      { original: 'adn', corrected: 'and' },
      { original: 'waht', corrected: 'what' },
      { original: 'hwo', corrected: 'how' },
      { original: 'whihc', corrected: 'which' }
    ]
    
    const suggestions = []
    corrections.forEach(correction => {
      if (text.toLowerCase().includes(correction.original)) {
        suggestions.push(correction)
      }
    })
    
    return suggestions
  }

  const applySuggestion = (original, corrected) => {
    const newText = questionText.replace(new RegExp(original, 'gi'), corrected)
    setQuestionText(newText)
    setAutoCorrectSuggestions([])
  }

  const resetQuestionForm = () => {
    // Only reset question-specific fields, keep department/semester/subject
    setQuestionText('')
    setMarks(5)
    setUnit('')
    setCo(1)
    setKl(1)
    setComplexity('Easy')
    setAutoCorrectSuggestions([])
    
    // Force editor to re-render with empty content
    setEditorKey(prev => prev + 1)
    
    setMessage({ type: 'success', text: 'Question added successfully! Ready for next question.' })
    
    // Focus the editor for next question after a short delay
    setTimeout(() => {
      if (editorRef.current) {
        editorRef.current.focus()
      }
    }, 100)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!department || !semester || !subjectName || !subjectCode) {
      setMessage({ type: 'error', text: 'Please select department, semester, and subject' })
      return
    }

    if (!questionText.trim()) {
      setMessage({ type: 'error', text: 'Please enter a question' })
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const questionData = {
        question_text: questionText,
        marks: parseInt(marks),
        unit: unit,
        semester: semester,
        subject_code: subjectCode,
        subject_name: subjectName,
        co: parseInt(co),
        kl: parseInt(kl),
        complexity: complexity
      }
      
      const response = await facultyAPI.addQuestion(questionData)
      console.log('Question added successfully:', response.data)

      // Use the new reset function that keeps department/semester/subject
      resetQuestionForm()
    } catch (error) {
      console.error('Error adding question:', error)
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || `Failed to add question: ${error.message}` 
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <h2>Add New Question</h2>
      <p>Create questions using the rich text editor. The system will automatically classify the difficulty level based on Bloom's taxonomy.</p>
      
      {/* Progress Indicator */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            borderRadius: '20px',
            background: '#e3f2fd',
            color: '#1976d2',
            fontWeight: '500'
          }}>
            <span style={{ 
              width: '24px', 
              height: '24px', 
              borderRadius: '50%', 
              background: '#1976d2', 
              color: 'white', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 'bold'
            }}>1</span>
            Course Details
          </div>
          
          <div style={{ width: '40px', height: '2px', background: semester && subjectCode ? '#1976d2' : '#dee2e6' }}></div>
          
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            borderRadius: '20px',
            background: department && semester && subjectCode ? '#e3f2fd' : '#f8f9fa',
            color: department && semester && subjectCode ? '#1976d2' : '#6c757d',
            fontWeight: '500'
          }}>
            <span style={{ 
              width: '24px', 
              height: '24px', 
              borderRadius: '50%', 
              background: department && semester && subjectCode ? '#1976d2' : '#dee2e6', 
              color: 'white', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 'bold'
            }}>2</span>
            Question Content
          </div>
          
          <div style={{ width: '40px', height: '2px', background: department && semester && subjectCode && questionText.trim() ? '#1976d2' : '#dee2e6' }}></div>
          
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            borderRadius: '20px',
            background: department && semester && subjectCode && questionText.trim() ? '#e3f2fd' : '#f8f9fa',
            color: department && semester && subjectCode && questionText.trim() ? '#1976d2' : '#6c757d',
            fontWeight: '500'
          }}>
            <span style={{ 
              width: '24px', 
              height: '24px', 
              borderRadius: '50%', 
              background: department && semester && subjectCode && questionText.trim() ? '#1976d2' : '#dee2e6', 
              color: 'white', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 'bold'
            }}>3</span>
            Details & Submit
          </div>
        </div>
      </div>
      
      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Step 1: Course Selection */}
        <div className="card" style={{ marginBottom: '2rem', background: '#f8f9fa', padding: '1.5rem' }}>
          <h3 style={{ marginTop: 0, marginBottom: '1rem', color: '#495057' }}>Step 1: Select Course Details</h3>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="department">Department *</label>
              <select
                id="department"
                className="form-control"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
                style={{ padding: '0.75rem', fontSize: '1rem' }}
              >
                <option value="">Select Department</option>
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="semester">Semester *</label>
              <select
                id="semester"
                className="form-control"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                required
                disabled={!department}
                style={{ padding: '0.75rem', fontSize: '1rem' }}
              >
                <option value="">Select Semester</option>
                {semesters.map(sem => (
                  <option key={sem} value={sem}>Semester {sem}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="subjectName">Subject Name *</label>
              <select
                id="subjectName"
                className="form-control"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                required
                disabled={!department || !semester}
                style={{ padding: '0.75rem', fontSize: '1rem' }}
              >
                <option value="">
                  {!department || !semester ? 'Select Department & Semester first' : 
                   subjects.length === 0 ? `No subjects for ${department}, Sem ${semester}` : 
                   'Select Subject'}
                </option>
                {subjects.map(subject => (
                  <option key={subject.code} value={subject.name}>{subject.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="subjectCode">Subject Code</label>
              <input
                type="text"
                id="subjectCode"
                className="form-control"
                value={subjectCode}
                readOnly
                style={{ padding: '0.75rem', fontSize: '1rem', background: '#e9ecef' }}
                placeholder="Auto-filled"
              />
            </div>
          </div>
        </div>

        {/* Step 2: Question Content - Only show if department, semester and subject are selected */}
        {department && semester && subjectName && subjectCode && (
          <>
            <div className="card" style={{ marginBottom: '2rem', background: '#fff', padding: '1.5rem', border: '1px solid #dee2e6' }}>
              <h3 style={{ marginTop: 0, marginBottom: '1rem', color: '#495057' }}>Step 2: Question Content</h3>
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.9rem', color: '#666' }}>
                  Press TAB for auto-correction suggestions
                </div>
              </div>

              {/* Auto-correct Suggestions */}
              {autoCorrectSuggestions.length > 0 && (
                <div style={{ 
                  marginBottom: '1rem', 
                  padding: '1rem', 
                  background: '#fff3cd', 
                  border: '1px solid #ffeaa7', 
                  borderRadius: '4px' 
                }}>
                  <h5 style={{ margin: '0 0 0.5rem 0', color: '#856404' }}>Auto-correction Suggestions:</h5>
                  {autoCorrectSuggestions.map((suggestion, index) => (
                    <div key={index} style={{ marginBottom: '0.5rem' }}>
                      <span style={{ color: '#dc3545', textDecoration: 'line-through' }}>{suggestion.original}</span>
                      <span style={{ margin: '0 0.5rem' }}>→</span>
                      <span style={{ color: '#28a745', fontWeight: 'bold' }}>{suggestion.corrected}</span>
                      <button
                        type="button"
                        onClick={() => applySuggestion(suggestion.original, suggestion.corrected)}
                        style={{
                          marginLeft: '0.5rem',
                          padding: '2px 8px',
                          background: '#28a745',
                          color: 'white',
                          border: 'none',
                          borderRadius: '3px',
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        Apply
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAutoCorrectSuggestions([])}
                    style={{
                      padding: '4px 8px',
                      background: '#6c757d',
                      color: 'white',
                      border: 'none',
                      borderRadius: '3px',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    Dismiss All
                  </button>
                </div>
              )}

              <div className="form-group">
                <label>Question Text *</label>
                <RichTextEditor
                  key={editorKey}
                  content={questionText}
                  onChange={setQuestionText}
                  onKeyDown={handleTabKeyPress}
                />
              </div>
            </div>

            {/* Step 3: Additional Details */}
            <div className="card" style={{ marginBottom: '2rem', background: '#fff', padding: '1.5rem', border: '1px solid #dee2e6' }}>
              <h3 style={{ marginTop: 0, marginBottom: '1rem', color: '#495057' }}>Step 3: Question Details</h3>
              <div className="grid">

                <div className="form-group">
                  <label htmlFor="marks">Marks *</label>
                  <input
                    type="number"
                    id="marks"
                    className="form-control"
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    min="1"
                    max="100"
                    required
                    style={{ padding: '0.75rem', fontSize: '1rem' }}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="unit">Unit/Chapter</label>
                  <input
                    type="text"
                    id="unit"
                    className="form-control"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="e.g., Data Structures, Algorithms"
                    style={{ padding: '0.75rem', fontSize: '1rem' }}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="co">Course Outcome (CO) *</label>
                  <select
                    id="co"
                    className="form-control"
                    value={co}
                    onChange={(e) => setCo(e.target.value)}
                    required
                    style={{ padding: '0.75rem', fontSize: '1rem' }}
                  >
                    {[1, 2, 3, 4, 5].map(num => (
                      <option key={num} value={num}>CO{num}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="kl">Knowledge Level (KL) *</label>
                  <select
                    id="kl"
                    className="form-control"
                    value={kl}
                    onChange={(e) => setKl(e.target.value)}
                    required
                    style={{ padding: '0.75rem', fontSize: '1rem' }}
                  >
                    {[1, 2, 3, 4, 5].map(num => (
                      <option key={num} value={num}>KL{num}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="complexity">Complexity Level *</label>
                  <select
                    id="complexity"
                    className="form-control"
                    value={complexity}
                    onChange={(e) => setComplexity(e.target.value)}
                    required
                    style={{ padding: '0.75rem', fontSize: '1rem' }}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading || !questionText.trim()}
                style={{
                  padding: '12px 32px',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  borderRadius: '6px',
                  minWidth: '200px'
                }}
              >
                {loading ? 'Adding Question...' : 'Add Question'}
              </button>
            </div>
          </>
        )}

        {/* Instructions when no department/semester/subject selected */}
        {(!department || !semester || !subjectName) && (
          <div style={{ 
            textAlign: 'center', 
            padding: '3rem 2rem', 
            color: '#6c757d',
            background: '#f8f9fa',
            borderRadius: '8px',
            border: '2px dashed #dee2e6'
          }}>
            <h4 style={{ color: '#495057', marginBottom: '1rem' }}>Ready to Add a Question?</h4>
            <p style={{ fontSize: '1.1rem', marginBottom: '0' }}>
              Please select the <strong>Semester</strong> and <strong>Subject Code</strong> above to continue with adding your question.
            </p>
          </div>
        )}
      </form>

      <div style={{ marginTop: '2rem', padding: '1rem', background: '#f8f9fa', borderRadius: '6px' }}>
        <h3>Bloom's Taxonomy Classification</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <h4 style={{ color: '#155724' }}>Easy (Remember/Understand)</h4>
            <p style={{ fontSize: '0.9rem' }}>Keywords: define, list, identify, name, state, what is</p>
          </div>
          <div>
            <h4 style={{ color: '#856404' }}>Moderate (Apply/Analyze)</h4>
            <p style={{ fontSize: '0.9rem' }}>Keywords: explain, describe, compare, apply, calculate, solve</p>
          </div>
          <div>
            <h4 style={{ color: '#721c24' }}>Hard (Evaluate/Create)</h4>
            <p style={{ fontSize: '0.9rem' }}>Keywords: analyze, evaluate, create, design, develop, critique</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AddQuestion