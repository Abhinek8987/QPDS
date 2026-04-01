import React, { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom'
import Login from './components/Login'
import FirstLoginSetup from './components/FirstLoginSetup'
import AdminDashboard from './components/AdminDashboard'
import AddQuestion from './pages/AddQuestion'
import ViewQuestions from './pages/ViewQuestions'
import GeneratePaper from './pages/GeneratePaper'
import TestEditor from './pages/TestEditor'
import DebugInfo from './components/DebugInfo'
import ModeratorDashboard from './components/ModeratorDashboard'
import HODDashboard from './components/HODDashboard'
import FacultyDashboard from './components/FacultyDashboard'
import SubjectMapping from './components/SubjectMapping'
import AssignedSubjects from './components/AssignedSubjects'
import VisibilityTab from './components/VisibilityTab'
import Profile from './components/Profile'
import DarkModeToggle from './components/DarkModeToggle'
import './darkMode.css'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const location = useLocation()

  useEffect(() => {
    const validateAuth = async () => {
      const token = localStorage.getItem('token')
      const userData = localStorage.getItem('user')
      
      if (token && userData) {
        try {
          // Validate token by making a request to the profile endpoint
          const response = await fetch('http://localhost:5000/api/auth/profile', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
          
          if (response.ok) {
            const profileData = await response.json()
            setUser(profileData)
          } else {
            // Token is invalid, clear storage
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            setUser(null)
          }
        } catch (error) {
          // Network error or invalid token
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          setUser(null)
        }
      }
      setLoading(false)
    }
    
    validateAuth()
  }, [])

  const handleLogin = (userData) => {
    setUser(userData)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    
    // Clear form state for AddQuestion page
    localStorage.removeItem('addQuestion_department')
    localStorage.removeItem('addQuestion_semester')
    localStorage.removeItem('addQuestion_subjectName')
    localStorage.removeItem('addQuestion_subjectCode')
    
    setUser(null)
  }

  const handleFirstLoginComplete = () => {
    const updatedUser = { ...user, is_first_login: false }
    setUser(updatedUser)
    localStorage.setItem('user', JSON.stringify(updatedUser))
  }

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        Loading...
      </div>
    )
  }

  // Show login if not authenticated
  if (!user) {
    return <Login onLogin={handleLogin} />
  }

  // Show first login setup if needed
  if (user.is_first_login && user.role !== 'Admin') {
    return <FirstLoginSetup user={user} onComplete={handleFirstLoginComplete} />
  }

  // Role-based navigation
  const getNavLinks = () => {
    const links = []
    
    if (user.role === 'Admin') {
      links.push({ path: '/admin', label: 'User Management', icon: '👥' })
    }
    
    if (['Faculty', 'Admin'].includes(user.role)) {
      links.push({ path: '/add-question', label: 'Add Questions', icon: '➕' })
    }
    
    if (user.role === 'Faculty') {
      links.push({ path: '/faculty-dashboard', label: 'My Questions', icon: '📝' })
      links.push({ path: '/visibility', label: 'My Assignments', icon: '👁️' })
    }
    
    if (['Faculty', 'Moderator', 'HOD', 'COE', 'Admin'].includes(user.role)) {
      links.push({ path: '/questions', label: 'View Questions', icon: '📋' })
    }
    
    if (['Faculty', 'Moderator', 'HOD', 'COE', 'Admin'].includes(user.role)) {
      links.push({ path: '/generate', label: 'Generate Paper', icon: '📄' })
    }
    
    if (user.role === 'Moderator') {
      links.push({ path: '/moderate', label: 'Review Questions', icon: '✅' })
      links.push({ path: '/assigned-subjects', label: 'Assigned Subjects', icon: '📚' })
      links.push({ path: '/visibility', label: 'My Assignments', icon: '👁️' })
    }
    
    if (user.role === 'HOD') {
      links.push({ path: '/hod', label: 'HOD Dashboard', icon: '🏛️' })
      links.push({ path: '/subject-mapping', label: 'Subject Mapping', icon: '🔗' })
      links.push({ path: '/visibility', label: 'Faculty & Moderator Assignments', icon: '👁️' })
    }
    
    if (user.role === 'COE') {
      links.push({ path: '/coe', label: 'COE Dashboard', icon: '🎓' })
    }
    
    links.push({ path: '/test', label: 'Test Editor', icon: '🧪' })
    links.push({ path: '/debug', label: 'Debug Info', icon: '🐛' })
    
    return links
  }

  const navLinks = getNavLinks()

  return (
    <>
      <DarkModeToggle />
      <div className="container">
        <header className="header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>AI Question Paper Generator</h1>
            <p>Role-Based Access Control System</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 'bold', color: 'white' }}>{user.name}</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                {user.role} - {user.department}
              </div>
            </div>
            <Profile user={user} onUserUpdate={setUser} />
            <button
              onClick={handleLogout}
              style={{
                background: 'rgba(255,255,255,0.2)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '4px',
                padding: '8px 16px',
                cursor: 'pointer'
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <nav className="nav">
        {navLinks.map(link => (
          <Link 
            key={link.path}
            to={link.path} 
            className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
          >
            {link.icon} {link.label}
          </Link>
        ))}
      </nav>

      <Routes>
        {/* Admin Routes */}
        {user.role === 'Admin' && (
          <>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/" element={<Navigate to="/admin" replace />} />
          </>
        )}
        
        {/* Faculty Routes */}
        {['Faculty', 'Admin'].includes(user.role) && (
          <Route path="/add-question" element={<AddQuestion />} />
        )}
        
        {user.role === 'Faculty' && (
          <>
            <Route path="/faculty-dashboard" element={<FacultyDashboard />} />
            <Route path="/visibility" element={<VisibilityTab userRole={user.role} userId={user.id} />} />
          </>
        )}
        
        {/* Common Routes */}
        <Route path="/questions" element={<ViewQuestions />} />
        <Route path="/generate" element={<GeneratePaper />} />
        <Route path="/test" element={<TestEditor />} />
        <Route path="/debug" element={<DebugInfo />} />
        
        {/* Moderator Routes */}
        {user.role === 'Moderator' && (
          <>
            <Route path="/moderate" element={<ModeratorDashboard />} />
            <Route path="/assigned-subjects" element={<AssignedSubjects />} />
            <Route path="/visibility" element={<VisibilityTab userRole={user.role} userId={user.id} />} />
          </>
        )}
        
        {/* HOD Routes */}
        {user.role === 'HOD' && (
          <>
            <Route path="/hod" element={<HODDashboard />} />
            <Route path="/subject-mapping" element={<SubjectMapping />} />
            <Route path="/visibility" element={<VisibilityTab userRole={user.role} userId={user.id} />} />
          </>
        )}
        
        {/* Default redirects based on role */}
        {user.role === 'Faculty' && (
          <Route path="/" element={<Navigate to="/faculty-dashboard" replace />} />
        )}
        {user.role === 'Moderator' && (
          <Route path="/" element={<Navigate to="/moderate" replace />} />
        )}
        {user.role === 'HOD' && (
          <Route path="/" element={<Navigate to="/hod" replace />} />
        )}
        {user.role === 'COE' && (
          <Route path="/" element={<Navigate to="/questions" replace />} />
        )}
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>
    </>
  )
}

export default App