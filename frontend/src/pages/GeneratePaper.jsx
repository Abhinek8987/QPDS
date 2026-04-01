import React, { useState, useEffect } from 'react'
import { questionAPI } from '../services/api'

const GeneratePaper = () => {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [config, setConfig] = useState({
    subject_name: 'Computer Science',
    total_marks: 100,
    num_questions: 10,
    difficulty_ratio: {
      Easy: 40,
      Moderate: 40,
      Hard: 20
    }
  })

  useEffect(() => {
    fetchQuestions()
  }, [])

  const fetchQuestions = async () => {
    try {
      const response = await questionAPI.getQuestions()
      setQuestions(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch questions' })
    }
  }

  const handleConfigChange = (field, value) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleRatioChange = (difficulty, value) => {
    const newRatio = {
      ...config.difficulty_ratio,
      [difficulty]: parseInt(value)
    }
    
    // Ensure ratios add up to 100%
    const total = Object.values(newRatio).reduce((sum, val) => sum + val, 0)
    if (total <= 100) {
      setConfig(prev => ({
        ...prev,
        difficulty_ratio: newRatio
      }))
    }
  }

  const handleGeneratePaper = async () => {
    if (questions.length === 0) {
      setMessage({ type: 'error', text: 'No questions available. Please add some questions first.' })
      return
    }

    const totalRatio = Object.values(config.difficulty_ratio).reduce((sum, val) => sum + val, 0)
    if (totalRatio !== 100) {
      setMessage({ type: 'error', text: 'Difficulty ratios must add up to 100%' })
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const response = await questionAPI.generatePaper(config)
      
      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${config.subject_name.replace(/\s+/g, '_')}_question_paper.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      setMessage({ type: 'success', text: 'Question paper generated and downloaded successfully!' })
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to generate question paper. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  const getQuestionStats = () => {
    const stats = {
      Easy: questions.filter(q => q.difficulty === 'Easy').length,
      Moderate: questions.filter(q => q.difficulty === 'Moderate').length,
      Hard: questions.filter(q => q.difficulty === 'Hard').length
    }
    return stats
  }

  const stats = getQuestionStats()
  const totalQuestions = questions.length

  return (
    <div className="card">
      <h2>Generate Question Paper</h2>
      <p>Configure your question paper settings and generate a balanced PDF with automatic question selection.</p>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Question Bank Statistics */}
      <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '6px', marginBottom: '2rem' }}>
        <h3>Available Questions</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#155724' }}>{stats.Easy}</div>
            <div>Easy</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#856404' }}>{stats.Moderate}</div>
            <div>Moderate</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#721c24' }}>{stats.Hard}</div>
            <div>Hard</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#333' }}>{totalQuestions}</div>
            <div>Total</div>
          </div>
        </div>
      </div>

      {/* Configuration Form */}
      <div className="grid">
        <div className="form-group">
          <label htmlFor="subject">Subject Name</label>
          <input
            type="text"
            id="subject"
            className="form-control"
            value={config.subject_name}
            onChange={(e) => handleConfigChange('subject_name', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label htmlFor="totalMarks">Total Marks</label>
          <input
            type="number"
            id="totalMarks"
            className="form-control"
            value={config.total_marks}
            onChange={(e) => handleConfigChange('total_marks', parseInt(e.target.value))}
            min="1"
          />
        </div>

        <div className="form-group">
          <label htmlFor="numQuestions">Number of Questions</label>
          <input
            type="number"
            id="numQuestions"
            className="form-control"
            value={config.num_questions}
            onChange={(e) => handleConfigChange('num_questions', parseInt(e.target.value))}
            min="1"
            max={totalQuestions}
          />
        </div>
      </div>

      {/* Difficulty Ratio Configuration */}
      <div style={{ marginBottom: '2rem' }}>
        <h3>Difficulty Distribution (%)</h3>
        <div className="grid">
          <div className="form-group">
            <label htmlFor="easyRatio">Easy Questions (%)</label>
            <input
              type="number"
              id="easyRatio"
              className="form-control"
              value={config.difficulty_ratio.Easy}
              onChange={(e) => handleRatioChange('Easy', e.target.value)}
              min="0"
              max="100"
            />
          </div>

          <div className="form-group">
            <label htmlFor="moderateRatio">Moderate Questions (%)</label>
            <input
              type="number"
              id="moderateRatio"
              className="form-control"
              value={config.difficulty_ratio.Moderate}
              onChange={(e) => handleRatioChange('Moderate', e.target.value)}
              min="0"
              max="100"
            />
          </div>

          <div className="form-group">
            <label htmlFor="hardRatio">Hard Questions (%)</label>
            <input
              type="number"
              id="hardRatio"
              className="form-control"
              value={config.difficulty_ratio.Hard}
              onChange={(e) => handleRatioChange('Hard', e.target.value)}
              min="0"
              max="100"
            />
          </div>
        </div>

        <div style={{ fontSize: '0.9rem', color: '#666' }}>
          Total: {Object.values(config.difficulty_ratio).reduce((sum, val) => sum + val, 0)}% 
          (must equal 100%)
        </div>
      </div>

      {/* Preview */}
      <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '6px', marginBottom: '2rem' }}>
        <h3>Paper Preview</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div>
            <strong>Easy Questions:</strong> {Math.round(config.num_questions * config.difficulty_ratio.Easy / 100)}
          </div>
          <div>
            <strong>Moderate Questions:</strong> {Math.round(config.num_questions * config.difficulty_ratio.Moderate / 100)}
          </div>
          <div>
            <strong>Hard Questions:</strong> {Math.round(config.num_questions * config.difficulty_ratio.Hard / 100)}
          </div>
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGeneratePaper}
        className="btn btn-primary"
        disabled={loading || totalQuestions === 0}
        style={{ fontSize: '1.1rem', padding: '15px 30px' }}
      >
        {loading ? 'Generating Paper...' : '📄 Generate & Download PDF'}
      </button>

      {totalQuestions === 0 && (
        <p style={{ marginTop: '1rem', color: '#666', fontStyle: 'italic' }}>
          Add some questions first to generate a paper.
        </p>
      )}
    </div>
  )
}

export default GeneratePaper