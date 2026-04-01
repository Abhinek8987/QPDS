import React, { useState, useEffect } from 'react'
import { authAPI, adminAPI } from '../services/api'

const DebugInfo = () => {
  const [debugInfo, setDebugInfo] = useState({})
  const [testResults, setTestResults] = useState({})

  useEffect(() => {
    const token = localStorage.getItem('token')
    const user = localStorage.getItem('user')
    
    setDebugInfo({
      hasToken: !!token,
      tokenLength: token ? token.length : 0,
      hasUser: !!user,
      userInfo: user ? JSON.parse(user) : null,
      apiBaseUrl: 'http://localhost:5000/api'
    })
  }, [])

  const testLogin = async () => {
    try {
      const response = await authAPI.login({ username: 'admin', password: 'admin123' })
      setTestResults(prev => ({
        ...prev,
        login: { success: true, data: response.data }
      }))
      
      // Store the new token
      localStorage.setItem('token', response.data.access_token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        login: { success: false, error: error.message }
      }))
    }
  }

  const testGetUsers = async () => {
    try {
      const response = await adminAPI.getUsers()
      setTestResults(prev => ({
        ...prev,
        getUsers: { success: true, count: response.data.length }
      }))
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        getUsers: { success: false, error: error.message }
      }))
    }
  }

  return (
    <div style={{ padding: '2rem', background: '#f8f9fa', margin: '1rem', borderRadius: '8px' }}>
      <h3>Debug Information</h3>
      
      <div style={{ marginBottom: '2rem' }}>
        <h4>Current State:</h4>
        <pre style={{ background: '#fff', padding: '1rem', borderRadius: '4px' }}>
          {JSON.stringify(debugInfo, null, 2)}
        </pre>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h4>API Tests:</h4>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <button onClick={testLogin} className="btn btn-primary">
            Test Login
          </button>
          <button onClick={testGetUsers} className="btn btn-secondary">
            Test Get Users
          </button>
        </div>
        
        {Object.keys(testResults).length > 0 && (
          <pre style={{ background: '#fff', padding: '1rem', borderRadius: '4px' }}>
            {JSON.stringify(testResults, null, 2)}
          </pre>
        )}
      </div>
    </div>
  )
}

export default DebugInfo