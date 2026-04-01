import React, { useState, useEffect } from 'react'
import { questionAPI } from '../services/api'
import ConfirmationModal from '../components/ConfirmationModal'

const ViewQuestions = () => {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [message, setMessage] = useState('')
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
    type: 'default',
    confirmText: 'Confirm',
    cancelText: 'Cancel'
  })

  useEffect(() => {
    fetchQuestions()
  }, [])

  const fetchQuestions = async () => {
    try {
      console.log('Fetching questions...')
      const token = localStorage.getItem('token')
      console.log('Token exists:', !!token)
      
      const response = await questionAPI.getQuestions()
      console.log('Questions fetched successfully:', response.data)
      setQuestions(response.data)
    } catch (error) {
      console.error('Error fetching questions:', error)
      setMessage({ type: 'error', text: `Failed to fetch questions: ${error.response?.data?.message || error.message}` })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = (questionId, questionText) => {
    const shortText = questionText.length > 100 ? questionText.substring(0, 100) + '...' : questionText
    
    setConfirmModal({
      isOpen: true,
      title: 'Delete Question',
      message: `Are you sure you want to delete this question? This action cannot be undone.\n\nQuestion: "${shortText}"`,
      type: 'danger',
      confirmText: 'Yes, Delete Question',
      cancelText: 'No, Keep Question',
      onConfirm: async () => {
        try {
          await questionAPI.deleteQuestion(questionId)
          setQuestions(questions.filter(q => q.id !== questionId))
          setMessage({ type: 'success', text: 'Question deleted successfully' })
          setConfirmModal({ ...confirmModal, isOpen: false })
        } catch (error) {
          setMessage({ type: 'error', text: 'Failed to delete question' })
          setConfirmModal({ ...confirmModal, isOpen: false })
        }
      }
    })
  }

  const filteredQuestions = questions.filter(question => {
    if (filter === 'all') return true
    return question.difficulty.toLowerCase() === filter.toLowerCase()
  })

  const getDifficultyClass = (difficulty) => {
    switch (difficulty.toLowerCase()) {
      case 'easy': return 'difficulty-easy'
      case 'moderate': return 'difficulty-moderate'
      case 'hard': return 'difficulty-hard'
      default: return 'difficulty-moderate'
    }
  }

  const stripHtml = (html) => {
    const tmp = document.createElement('div')
    tmp.innerHTML = html
    return tmp.textContent || tmp.innerText || ''
  }

  const renderMathInContent = (htmlContent) => {
    // Initialize MathJax if not already loaded
    if (!window.MathJax) {
      const script = document.createElement('script')
      script.src = 'https://polyfill.io/v3/polyfill.min.js?features=es6'
      document.head.appendChild(script)

      const mathJaxScript = document.createElement('script')
      mathJaxScript.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js'
      mathJaxScript.async = true
      
      window.MathJax = {
        tex: {
          inlineMath: [['\\(', '\\)']],
          displayMath: [['\\[', '\\]']],
          processEscapes: true,
          processEnvironments: true
        },
        options: {
          skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre']
        }
      }
      
      document.head.appendChild(mathJaxScript)
    }

    // Process LaTeX equations in the content
    const processedContent = htmlContent.replace(
      /<span[^>]*data-type="latex"[^>]*data-latex="([^"]*)"[^>]*data-display="([^"]*)"[^>]*>.*?<\/span>/g,
      (match, latex, display) => {
        try {
          const isDisplay = display === 'true'
          const mathDelimiters = isDisplay ? `\\[${latex}\\]` : `\\(${latex}\\)`
          
          if (isDisplay) {
            return `<div class="math-display" style="text-align: center; margin: 15px 0;">${mathDelimiters}</div>`
          } else {
            return `<span class="math-inline">${mathDelimiters}</span>`
          }
        } catch (error) {
          return `<span style="color: #cc0000; font-family: monospace; background: #ffe6e6; padding: 2px 4px; border-radius: 2px;">[LaTeX Error: ${latex}]</span>`
        }
      }
    )
    
    // Trigger MathJax rendering after a short delay
    setTimeout(() => {
      if (window.MathJax && window.MathJax.typesetPromise) {
        window.MathJax.typesetPromise().catch((err) => console.error('MathJax error:', err))
      }
    }, 100)
    
    return processedContent
  }

  if (loading) {
    return <div className="loading">Loading questions...</div>
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>Question Bank ({questions.length} questions)</h2>
        
        <div>
          <label htmlFor="filter" style={{ marginRight: '0.5rem' }}>Filter by difficulty:</label>
          <select
            id="filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="form-control"
            style={{ width: 'auto', display: 'inline-block' }}
          >
            <option value="all">All Questions</option>
            <option value="easy">Easy</option>
            <option value="moderate">Moderate</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {filteredQuestions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
          {filter === 'all' ? 'No questions found. Add some questions first!' : `No ${filter} questions found.`}
        </div>
      ) : (
        <div>
          {/* Statistics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <div style={{ background: '#d4edda', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
              <h3>{questions.filter(q => q.difficulty === 'Easy').length}</h3>
              <p>Easy Questions</p>
            </div>
            <div style={{ background: '#fff3cd', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
              <h3>{questions.filter(q => q.difficulty === 'Moderate').length}</h3>
              <p>Moderate Questions</p>
            </div>
            <div style={{ background: '#f8d7da', padding: '1rem', borderRadius: '6px', textAlign: 'center' }}>
              <h3>{questions.filter(q => q.difficulty === 'Hard').length}</h3>
              <p>Hard Questions</p>
            </div>
          </div>

          {/* Questions List */}
          {filteredQuestions.map((question) => (
            <div key={question.id} className="question-item">
              <div className="question-meta">
                <div>
                  <span className={`difficulty-badge ${getDifficultyClass(question.difficulty)}`}>
                    {question.difficulty}
                  </span>
                  <span style={{ marginLeft: '1rem', color: '#666' }}>
                    {question.marks} marks
                  </span>
                  {question.unit && (
                    <span style={{ marginLeft: '1rem', color: '#666' }}>
                      Unit: {question.unit}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(question.id, question.question_text)}
                  className="btn btn-danger"
                  style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                >
                  Delete
                </button>
              </div>
              
              <div 
                style={{ 
                  marginTop: '0.5rem', 
                  lineHeight: '1.5',
                  border: '1px solid #e1e5e9',
                  borderRadius: '4px',
                  padding: '10px',
                  backgroundColor: '#fafafa'
                }}
                dangerouslySetInnerHTML={{ __html: renderMathInContent(question.question_text) }}
              />
              
              <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.5rem' }}>
                Added: {new Date(question.created_at).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
      />
    </div>
  )
}

export default ViewQuestions