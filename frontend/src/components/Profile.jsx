import React, { useState, useEffect, useRef } from 'react'
import { authAPI, questionAPI } from '../services/api'

const Profile = ({ user, onUserUpdate }) => {
  const [showProfile, setShowProfile] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [profileData, setProfileData] = useState({
    name: '',
    username: '',
    role: '',
    department: '',
    contact_no: '',
    address: ''
  })
  const [changePasswordMode, setChangePasswordMode] = useState(false)
  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: ''
  })
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        username: user.username || '',
        role: user.role || '',
        department: user.department || '',
        contact_no: user.contact_no || '',
        address: user.address || ''
      })
    }
  }, [user])

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const updateData = {
        name: profileData.name,
        contact_no: profileData.contact_no,
        address: profileData.address
      }

      // Admin can update their own username
      if (user.role === 'Admin') {
        updateData.username = profileData.username
      }

      const response = await authAPI.updateProfile(updateData)
      
      // Update local storage and parent component
      const updatedUser = { ...user, ...response.data }
      localStorage.setItem('user', JSON.stringify(updatedUser))
      onUserUpdate(updatedUser)
      
      setMessage({ type: 'success', text: 'Profile updated successfully!' })
      setEditMode(false)
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update profile' })
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      setMessage({ type: 'error', text: 'New passwords do not match' })
      return
    }

    if (passwordData.new_password.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters long' })
      return
    }

    setLoading(true)
    setMessage('')

    try {
      await authAPI.changePassword({
        old_password: passwordData.old_password,
        new_password: passwordData.new_password
      })
      
      setMessage({ type: 'success', text: 'Password changed successfully!' })
      setChangePasswordMode(false)
      setPasswordData({ old_password: '', new_password: '', confirm_password: '' })
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to change password' })
    } finally {
      setLoading(false)
    }
  }

  const handlePhotoUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/png', 'image/jpg', 'image/jpeg', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Please select a valid image file (PNG, JPG, JPEG, or GIF)' })
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'File size must be less than 5MB' })
      return
    }

    setUploadingPhoto(true)
    setMessage('')

    try {
      const response = await questionAPI.uploadProfilePhoto(file)
      
      // Update local storage and parent component
      const updatedUser = response.data.user
      localStorage.setItem('user', JSON.stringify(updatedUser))
      onUserUpdate(updatedUser)
      
      setMessage({ type: 'success', text: 'Profile photo updated successfully!' })
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to upload photo' })
    } finally {
      setUploadingPhoto(false)
    }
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

  const getRoleColor = (role) => {
    const colors = {
      'Admin': '#dc3545',
      'COE': '#6f42c1',
      'HOD': '#fd7e14',
      'Moderator': '#20c997',
      'Faculty': '#0d6efd'
    }
    return colors[role] || '#6c757d'
  }

  return (
    <div style={{ position: 'relative' }}>
      {/* Profile Button */}
      <button
        onClick={() => setShowProfile(!showProfile)}
        style={{
          background: user.profile_photo ? 'transparent' : 'rgba(255,255,255,0.2)',
          border: '2px solid rgba(255,255,255,0.3)',
          borderRadius: '50%',
          width: '45px',
          height: '45px',
          color: 'white',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.2rem',
          fontWeight: 'bold',
          padding: '0',
          overflow: 'hidden'
        }}
        title="My Profile"
      >
        {user.profile_photo ? (
          <img
            src={getProfilePhotoUrl(user.profile_photo)}
            alt="Profile"
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              objectFit: 'cover'
            }}
          />
        ) : (
          user.name.charAt(0).toUpperCase()
        )}
      </button>

      {/* Profile Dropdown */}
      {showProfile && (
        <>
          {/* Backdrop */}
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 998
            }}
            onClick={() => setShowProfile(false)}
          />
          
          {/* Profile Modal */}
          <div style={{
            position: 'fixed',
            top: '70px',
            right: '20px',
            background: 'white',
            borderRadius: '8px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
            width: '400px',
            maxHeight: '80vh',
            overflow: 'auto',
            zIndex: 999,
            border: '1px solid #dee2e6'
          }}>
            <div style={{ padding: '1.5rem' }}>
              {/* Profile Header */}
              <div style={{ textAlign: 'center', marginBottom: '1.5rem', borderBottom: '1px solid #dee2e6', paddingBottom: '1rem' }}>
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1rem' }}>
                  {user.profile_photo ? (
                    <img
                      src={getProfilePhotoUrl(user.profile_photo)}
                      alt="Profile"
                      style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: `3px solid ${getRoleColor(user.role)}`
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '50%',
                      background: getRoleColor(user.role),
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '2rem',
                      fontWeight: 'bold'
                    }}>
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  
                  {/* Photo Upload Button */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    style={{
                      position: 'absolute',
                      bottom: '-5px',
                      right: '-5px',
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      background: '#0d6efd',
                      color: 'white',
                      border: '2px solid white',
                      cursor: uploadingPhoto ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.8rem',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                    }}
                    title="Upload Profile Photo"
                  >
                    {uploadingPhoto ? '⏳' : '📷'}
                  </button>
                  
                  {/* Hidden File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpg,image/jpeg,image/gif"
                    onChange={handlePhotoUpload}
                    style={{ display: 'none' }}
                  />
                </div>
                
                <h3 style={{ margin: '0 0 0.5rem 0', color: '#333' }}>{user.name}</h3>
                <span style={{
                  background: getRoleColor(user.role),
                  color: 'white',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '0.9rem',
                  fontWeight: 'bold'
                }}>
                  {user.role}
                </span>
              </div>

              {message && (
                <div className={message.type === 'error' ? 'error' : 'success'} style={{ marginBottom: '1rem' }}>
                  {message.text}
                </div>
              )}

              {/* Profile Information */}
              {!editMode && !changePasswordMode && (
                <div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ fontWeight: 'bold', color: '#333', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>Username</label>
                    <div style={{ 
                      padding: '0.75rem', 
                      background: '#ffffff', 
                      borderRadius: '6px', 
                      border: '1px solid #dee2e6',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                      color: '#333',
                      fontSize: '1rem'
                    }}>
                      {user.username}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ fontWeight: 'bold', color: '#333', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>Department</label>
                    <div style={{ 
                      padding: '0.75rem', 
                      background: '#ffffff', 
                      borderRadius: '6px', 
                      border: '1px solid #dee2e6',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                      color: '#333',
                      fontSize: '1rem'
                    }}>
                      {user.department || 'Not specified'}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ fontWeight: 'bold', color: '#333', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>Contact Number</label>
                    <div style={{ 
                      padding: '0.75rem', 
                      background: '#ffffff', 
                      borderRadius: '6px', 
                      border: '1px solid #dee2e6',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                      color: '#333',
                      fontSize: '1rem'
                    }}>
                      {user.contact_no || 'Not specified'}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ fontWeight: 'bold', color: '#333', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>Address</label>
                    <div style={{ 
                      padding: '0.75rem', 
                      background: '#ffffff', 
                      borderRadius: '6px', 
                      border: '1px solid #dee2e6',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                      color: '#333',
                      fontSize: '1rem',
                      minHeight: '60px'
                    }}>
                      {user.address || 'Not specified'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                    <button
                      onClick={() => setEditMode(true)}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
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
                      Edit Profile
                    </button>
                    <button
                      onClick={() => setChangePasswordMode(true)}
                      style={{
                        width: '100%',
                        padding: '12px 16px',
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
                      Change Password
                    </button>
                  </div>
                </div>
              )}

              {/* Edit Profile Form */}
              {editMode && (
                <form onSubmit={handleProfileUpdate}>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Name *</label>
                    <input
                      type="text"
                      value={profileData.name}
                      onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                        color: '#333'
                      }}
                      required
                    />
                  </div>

                  {user.role === 'Admin' && (
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Username *</label>
                      <input
                        type="text"
                        value={profileData.username}
                        onChange={(e) => setProfileData({...profileData, username: e.target.value})}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          border: '1px solid #dee2e6',
                          borderRadius: '6px',
                          fontSize: '1rem',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                          color: '#333'
                        }}
                        required
                      />
                    </div>
                  )}

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Department</label>
                    <input
                      type="text"
                      value={profileData.department}
                      onChange={(e) => setProfileData({...profileData, department: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        background: '#f8f9fa',
                        color: '#6c757d',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)'
                      }}
                      disabled
                    />
                    <small style={{ color: '#666', fontSize: '0.8rem' }}>Department can only be changed by admin</small>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Contact Number</label>
                    <input
                      type="tel"
                      value={profileData.contact_no}
                      onChange={(e) => setProfileData({...profileData, contact_no: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                        color: '#333'
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Address</label>
                    <textarea
                      value={profileData.address}
                      onChange={(e) => setProfileData({...profileData, address: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        resize: 'vertical',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                        color: '#333'
                      }}
                      rows={3}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      type="submit" 
                      disabled={loading}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
                        background: loading ? '#6c757d' : '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        fontWeight: '500',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseOver={(e) => !loading && (e.target.style.background = '#218838')}
                      onMouseOut={(e) => !loading && (e.target.style.background = '#28a745')}
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setEditMode(false)}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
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
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Change Password Form */}
              {changePasswordMode && (
                <form onSubmit={handlePasswordChange}>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Current Password *</label>
                    <input
                      type="password"
                      value={passwordData.old_password}
                      onChange={(e) => setPasswordData({...passwordData, old_password: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                        color: '#333'
                      }}
                      required
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>New Password *</label>
                    <input
                      type="password"
                      value={passwordData.new_password}
                      onChange={(e) => setPasswordData({...passwordData, new_password: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                        color: '#333'
                      }}
                      required
                      minLength={6}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: '#333' }}>Confirm New Password *</label>
                    <input
                      type="password"
                      value={passwordData.confirm_password}
                      onChange={(e) => setPasswordData({...passwordData, confirm_password: e.target.value})}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        border: '1px solid #dee2e6',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                        color: '#333'
                      }}
                      required
                      minLength={6}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      type="submit" 
                      disabled={loading}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
                        background: loading ? '#6c757d' : '#dc3545',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '1rem',
                        fontWeight: '500',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseOver={(e) => !loading && (e.target.style.background = '#c82333')}
                      onMouseOut={(e) => !loading && (e.target.style.background = '#dc3545')}
                    >
                      {loading ? 'Changing...' : 'Change Password'}
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setChangePasswordMode(false)}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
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
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default Profile;
