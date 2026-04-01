import React, { useState, useEffect } from 'react'
import { adminAPI, utilityAPI } from '../services/api'
import ConfirmationModal from './ConfirmationModal'
import DepartmentSubjectManagement from './DepartmentSubjectManagement'
import BulkUserUploadModal from './BulkUserUploadModal'

const AdminDashboard = () => {
  const [activeView, setActiveView] = useState('users') // 'users' or 'departments'
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [viewingUser, setViewingUser] = useState(null)
  const [departments, setDepartments] = useState([])
  const [message, setMessage] = useState('')
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false)
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
    type: 'default',
    confirmText: 'Confirm',
    cancelText: 'Cancel'
  })

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: 'password123',
    role: 'Faculty',
    department: '',
    contact_no: '',
    address: ''
  })

  const roles = ['Admin', 'Moderator', 'HOD', 'COE', 'Faculty']

  useEffect(() => {
    fetchUsers()
    fetchDepartments()
  }, [])

  const fetchUsers = async () => {
    try {
      console.log('Fetching users...')
      const token = localStorage.getItem('token')
      console.log('Token exists:', !!token)
      
      const response = await adminAPI.getUsers()
      console.log('Users fetched successfully:', response.data)
      setUsers(response.data)
    } catch (error) {
      console.error('Error fetching users:', error)
      setMessage({ type: 'error', text: `Failed to fetch users: ${error.response?.data?.message || error.message}` })
    } finally {
      setLoading(false)
    }
  }

  const fetchDepartments = async () => {
    try {
      // Fetch departments from database
      const response = await utilityAPI.getDepartments()
      // Extract just the names for the dropdown
      const deptNames = response.data.map(dept => dept.name || dept)
      setDepartments(deptNames)
    } catch (error) {
      console.error('Failed to fetch departments:', error)
      setDepartments([])
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log('Submitting user form:', formData)
      const token = localStorage.getItem('token')
      console.log('Token exists for user creation:', !!token)
      
      if (editingUser) {
        await adminAPI.updateUser(editingUser.id, formData)
        setMessage({ type: 'success', text: 'User updated successfully' })
      } else {
        const response = await adminAPI.createUser(formData)
        console.log('User created successfully:', response.data)
        setMessage({ type: 'success', text: 'User created successfully' })
      }
      
      resetForm()
      fetchUsers()
    } catch (error) {
      console.error('Error in user operation:', error)
      setMessage({ type: 'error', text: error.response?.data?.message || `Operation failed: ${error.message}` })
    } finally {
      setLoading(false)
    }
  }

  const handleView = (user) => {
    setViewingUser(user)
  }

  const handleEdit = (user) => {
    setEditingUser(user)
    setFormData({
      name: user.name,
      username: user.username,
      password: '',
      role: user.role,
      department: user.department || '',
      contact_no: user.contact_no || '',
      address: user.address || ''
    })
    setShowCreateForm(true)
  }

  const handleDelete = (userId, userName) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete User',
      message: `Are you sure you want to delete "${userName}"? This action cannot be undone and will permanently remove all user data.`,
      type: 'danger',
      confirmText: 'Yes, Delete User',
      cancelText: 'No, Keep User',
      onConfirm: async () => {
        try {
          await adminAPI.deleteUser(userId)
          setMessage({ type: 'success', text: 'User deleted successfully' })
          fetchUsers()
          setConfirmModal({ ...confirmModal, isOpen: false })
        } catch (error) {
          setMessage({ type: 'error', text: 'Failed to delete user' })
          setConfirmModal({ ...confirmModal, isOpen: false })
        }
      }
    })
  }

  const handleResetPassword = (userId, userName) => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset Password',
      message: `You are about to reset ${userName}'s password to the default value (password123). This action cannot be undone. Are you sure you want to continue?`,
      type: 'warning',
      confirmText: 'Yes, Reset Password',
      cancelText: 'No, Keep Current',
      onConfirm: async () => {
        try {
          await adminAPI.resetPassword(userId)
          setMessage({ type: 'success', text: 'Password reset successfully' })
          setConfirmModal({ ...confirmModal, isOpen: false })
        } catch (error) {
          setMessage({ type: 'error', text: 'Failed to reset password' })
          setConfirmModal({ ...confirmModal, isOpen: false })
        }
      }
    })
  }

  const handleSuspendUser = (userId, currentStatus, userName) => {
    const action = currentStatus ? 'activate' : 'suspend'
    const actionPast = currentStatus ? 'activated' : 'suspended'
    
    setConfirmModal({
      isOpen: true,
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} User`,
      message: `Are you sure you want to ${action} "${userName}"? ${currentStatus ? 'This will restore their access to the system.' : 'This will prevent them from accessing the system.'}`,
      type: currentStatus ? 'info' : 'warning',
      confirmText: `Yes, ${action.charAt(0).toUpperCase() + action.slice(1)} User`,
      cancelText: 'No, Keep Current Status',
      onConfirm: async () => {
        try {
          // Get current user data first
          const currentUser = users.find(u => u.id === userId)
          
          if (!currentUser) {
            setMessage({ type: 'error', text: 'User not found' })
            setConfirmModal({ ...confirmModal, isOpen: false })
            return
          }

          // Update with suspension status
          const updateData = {
            name: currentUser.name,
            username: currentUser.username,
            role: currentUser.role,
            department: currentUser.department || '',
            contact_no: currentUser.contact_no || '',
            address: currentUser.address || '',
            is_suspended: !currentStatus
          }

          await adminAPI.updateUser(userId, updateData)
          setMessage({ type: 'success', text: `User ${actionPast} successfully` })
          fetchUsers()
          setConfirmModal({ ...confirmModal, isOpen: false })
        } catch (error) {
          setMessage({ type: 'error', text: error.response?.data?.message || `Failed to ${action} user` })
          setConfirmModal({ ...confirmModal, isOpen: false })
        }
      }
    })
  }



  const resetForm = () => {
    setFormData({
      name: '',
      username: '',
      password: 'password123',
      role: 'Faculty',
      department: '',
      contact_no: '',
      address: ''
    })
    setEditingUser(null)
    setViewingUser(null)
    setShowCreateForm(false)
  }

  const getProfilePhotoUrl = (photoPath) => {
    if (!photoPath) return null
    // Handle both old full paths and new relative paths
    if (photoPath.includes('profile_photos/')) {
      // New format: profile_photos/filename
      const filename = photoPath.split('profile_photos/')[1]
      return `http://localhost:5000/api/profile-photo/${filename}`
    } else {
      // Old format: extract filename from full path
      const filename = photoPath.split(/[/\\]/).pop()
      return `http://localhost:5000/api/profile-photo/${filename}`
    }
  }

  const getRoleBadgeColor = (role) => {
    const colors = {
      'Admin': '#dc3545',
      'COE': '#6f42c1',
      'HOD': '#fd7e14',
      'Moderator': '#20c997',
      'Faculty': '#0d6efd'
    }
    return colors[role] || '#6c757d'
  }

  if (loading && users.length === 0) {
    return <div className="loading">Loading users...</div>
  }

  return (
    <div className="card">
      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', borderBottom: '2px solid #dee2e6' }}>
        <button
          onClick={() => {
            setActiveView('users')
            fetchDepartments() // Refresh departments when switching to users tab
          }}
          style={{
            padding: '12px 24px',
            background: activeView === 'users' ? '#0d6efd' : 'transparent',
            color: activeView === 'users' ? 'white' : '#495057',
            border: 'none',
            borderBottom: activeView === 'users' ? '3px solid #0d6efd' : 'none',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '1rem'
          }}
        >
          👥 User Management
        </button>
        <button
          onClick={() => setActiveView('departments')}
          style={{
            padding: '12px 24px',
            background: activeView === 'departments' ? '#0d6efd' : 'transparent',
            color: activeView === 'departments' ? 'white' : '#495057',
            border: 'none',
            borderBottom: activeView === 'departments' ? '3px solid #0d6efd' : 'none',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '1rem'
          }}
        >
          🏫 Department & Subject Management
        </button>
      </div>

      {/* User Management View */}
      {activeView === 'users' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h2>User Management ({users.length} users)</h2>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setShowBulkUploadModal(true)}
                className="btn btn-secondary"
                style={{ backgroundColor: '#28a745', color: 'white' }}
              >
                📤 Bulk Upload
              </button>
              <button
                onClick={() => {
                  fetchDepartments() // Refresh departments before opening form
                  setShowCreateForm(true)
                }}
                className="btn btn-primary"
              >
                + Create User
              </button>
            </div>
          </div>

      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'}>
          {message.text}
        </div>
      )}

      {/* Create/Edit User Form */}
      {showCreateForm && (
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
            maxWidth: '500px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h3>{editingUser ? 'Edit User' : 'Create New User'}</h3>
            
            <form onSubmit={handleSubmit}>
              <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="form-control"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                    className="form-control"
                    required
                  />
                  {editingUser && (
                    <small style={{ color: '#666', fontSize: '0.8rem' }}>Admin can change usernames</small>
                  )}
                </div>

                <div className="form-group">
                  <label>Role *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                    className="form-control"
                    required
                  >
                    {roles.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                    className="form-control"
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Contact Number</label>
                  <input
                    type="tel"
                    value={formData.contact_no}
                    onChange={(e) => setFormData({...formData, contact_no: e.target.value})}
                    className="form-control"
                  />
                </div>

                {!editingUser && (
                  <div className="form-group">
                    <label>Password *</label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className="form-control"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="form-control"
                  rows={3}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : (editingUser ? 'Update' : 'Create')}
                </button>
                <button type="button" onClick={resetForm} className="btn btn-secondary">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View User Modal */}
      {viewingUser && (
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3>User Details</h3>
              <button onClick={() => setViewingUser(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
            </div>
            
            {/* User Profile Header */}
            <div style={{ textAlign: 'center', marginBottom: '2rem', borderBottom: '1px solid #dee2e6', paddingBottom: '1rem' }}>
              <div style={{ display: 'inline-block', marginBottom: '1rem' }}>
                {viewingUser.profile_photo ? (
                  <img
                    src={getProfilePhotoUrl(viewingUser.profile_photo)}
                    alt="Profile"
                    style={{
                      width: '100px',
                      height: '100px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: `3px solid ${getRoleBadgeColor(viewingUser.role)}`
                    }}
                  />
                ) : (
                  <div style={{
                    width: '100px',
                    height: '100px',
                    borderRadius: '50%',
                    background: getRoleBadgeColor(viewingUser.role),
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2.5rem',
                    fontWeight: 'bold'
                  }}>
                    {viewingUser.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              
              <h3 style={{ margin: '0 0 0.5rem 0', color: '#333' }}>{viewingUser.name}</h3>
              <span style={{
                background: getRoleBadgeColor(viewingUser.role),
                color: 'white',
                padding: '6px 16px',
                borderRadius: '12px',
                fontSize: '1rem',
                fontWeight: 'bold'
              }}>
                {viewingUser.role}
              </span>
            </div>

            {/* User Details */}
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <label style={{ fontWeight: 'bold', color: '#666', fontSize: '0.9rem' }}>Username</label>
                <div style={{ padding: '0.75rem', background: '#f8f9fa', borderRadius: '4px', marginTop: '0.25rem', border: '1px solid #dee2e6' }}>
                  {viewingUser.username}
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 'bold', color: '#666', fontSize: '0.9rem' }}>Department</label>
                <div style={{ padding: '0.75rem', background: '#f8f9fa', borderRadius: '4px', marginTop: '0.25rem', border: '1px solid #dee2e6' }}>
                  {viewingUser.department || 'Not specified'}
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 'bold', color: '#666', fontSize: '0.9rem' }}>Contact Number</label>
                <div style={{ padding: '0.75rem', background: '#f8f9fa', borderRadius: '4px', marginTop: '0.25rem', border: '1px solid #dee2e6' }}>
                  {viewingUser.contact_no || 'Not specified'}
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 'bold', color: '#666', fontSize: '0.9rem' }}>Address</label>
                <div style={{ padding: '0.75rem', background: '#f8f9fa', borderRadius: '4px', marginTop: '0.25rem', border: '1px solid #dee2e6', minHeight: '80px' }}>
                  {viewingUser.address || 'Not specified'}
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 'bold', color: '#666', fontSize: '0.9rem' }}>Account Status</label>
                <div style={{ padding: '0.75rem', background: '#f8f9fa', borderRadius: '4px', marginTop: '0.25rem', border: '1px solid #dee2e6' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{
                      background: viewingUser.is_suspended ? '#dc3545' : (viewingUser.is_first_login ? '#ffc107' : '#28a745'),
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '0.8rem'
                    }}>
                      {viewingUser.is_suspended ? 'Suspended' : (viewingUser.is_first_login ? 'First Login Required' : 'Active')}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 'bold', color: '#666', fontSize: '0.9rem' }}>Created Date</label>
                <div style={{ padding: '0.75rem', background: '#f8f9fa', borderRadius: '4px', marginTop: '0.25rem', border: '1px solid #dee2e6' }}>
                  {new Date(viewingUser.created_at).toLocaleString()}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  setViewingUser(null)
                  handleEdit(viewingUser)
                }}
                style={{
                  padding: '8px 16px',
                  background: '#0d6efd',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '1rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => e.target.style.background = '#0b5ed7'}
                onMouseOut={(e) => e.target.style.background = '#0d6efd'}
              >
                Edit User
              </button>
              {viewingUser.role !== 'Admin' && (
                <button
                  onClick={() => {
                    handleSuspendUser(viewingUser.id, viewingUser.is_suspended, viewingUser.name)
                    setViewingUser(null)
                  }}
                  style={{
                    padding: '8px 16px',
                    background: viewingUser.is_suspended ? '#28a745' : '#ffc107',
                    color: viewingUser.is_suspended ? 'white' : '#000',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '1rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseOver={(e) => {
                    if (viewingUser.is_suspended) {
                      e.target.style.background = '#218838'
                    } else {
                      e.target.style.background = '#e0a800'
                    }
                  }}
                  onMouseOut={(e) => {
                    if (viewingUser.is_suspended) {
                      e.target.style.background = '#28a745'
                    } else {
                      e.target.style.background = '#ffc107'
                    }
                  }}
                >
                  {viewingUser.is_suspended ? 'Activate' : 'Suspend'}
                </button>
              )}
              <button 
                onClick={() => setViewingUser(null)}
                style={{
                  padding: '8px 16px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '1rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => e.target.style.background = '#5c636a'}
                onMouseOut={(e) => e.target.style.background = '#6c757d'}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div style={{ overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8f9fa' }}>
              <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Username</th>
              <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Role</th>
              <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Department</th>
              <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Account Status</th>
              <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>{user.name}</td>
                <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>{user.username}</td>
                <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>
                  <span style={{
                    background: getRoleBadgeColor(user.role),
                    color: 'white',
                    padding: '4px 8px',
                    borderRadius: '12px',
                    fontSize: '0.8rem'
                  }}>
                    {user.role}
                  </span>
                </td>
                <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>{user.department || '-'}</td>
                <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{
                      background: user.is_suspended ? '#dc3545' : (user.is_first_login ? '#ffc107' : '#28a745'),
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '0.8rem'
                    }}>
                      {user.is_suspended ? 'Suspended' : (user.is_first_login ? 'First Login' : 'Active')}
                    </span>
                  </div>
                </td>
                <td style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => handleView(user)}
                      className="btn btn-primary"
                      style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                    >
                      View
                    </button>
                    <button
                      onClick={() => handleEdit(user)}
                      className="btn btn-secondary"
                      style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleResetPassword(user.id, user.name)}
                      className="btn btn-secondary"
                      style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                    >
                      Reset Pwd
                    </button>
                    {user.role !== 'Admin' && (
                      <>
                        <button
                          onClick={() => handleSuspendUser(user.id, user.is_suspended, user.name)}
                          className={user.is_suspended ? "btn btn-success" : "btn btn-warning"}
                          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        >
                          {user.is_suspended ? 'Activate' : 'Suspend'}
                        </button>
                        <button
                          onClick={() => handleDelete(user.id, user.name)}
                          className="btn btn-danger"
                          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
      )}

      {/* Department & Subject Management View */}
      {activeView === 'departments' && (
        <DepartmentSubjectManagement />
      )}

      {/* Bulk User Upload Modal */}
      <BulkUserUploadModal
        isOpen={showBulkUploadModal}
        onClose={() => setShowBulkUploadModal(false)}
        onSuccess={() => {
          fetchUsers() // Refresh user list after successful upload
          setMessage({ type: 'success', text: 'Bulk upload completed successfully!' })
        }}
      />
    </div>
  )
}

export default AdminDashboard