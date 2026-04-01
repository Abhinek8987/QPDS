import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle token expiration and other errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    
    if (error.response?.status === 401 || error.response?.status === 422) {
      console.log('Authentication error, redirecting to login')
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  // Login
  login: (credentials) => api.post('/auth/login', credentials),
  
  // Get profile
  getProfile: () => api.get('/auth/profile'),
  
  // Update profile
  updateProfile: (profileData) => api.put('/auth/update-profile', profileData),
  
  // Change password
  changePassword: (passwordData) => api.put('/auth/change-password', passwordData),
}

export const adminAPI = {
  // Get all users
  getUsers: () => api.get('/admin/users'),
  
  // Create user
  createUser: (userData) => api.post('/admin/users', userData),
  
  // Update user
  updateUser: (userId, userData) => api.put(`/admin/users/${userId}`, userData),
  
  // Delete user
  deleteUser: (userId) => api.delete(`/admin/users/${userId}`),
  
  // Reset password
  resetPassword: (userId) => api.put(`/admin/reset-password/${userId}`),
  
  // Suspend/Unsuspend user (using regular update endpoint)
  suspendUser: (userId, suspensionData) => api.put(`/admin/users/${userId}`, suspensionData),
  
  // Departments
  getDepartments: () => api.get('/admin/departments'),
  createDepartment: (data) => api.post('/admin/departments', data),
  updateDepartment: (id, data) => api.put(`/admin/departments/${id}`, data),
  deleteDepartment: (id) => api.delete(`/admin/departments/${id}`),
  
  // Subjects
  getSubjects: (params) => api.get('/admin/subjects', { params }),
  createSubject: (data) => api.post('/admin/subjects', data),
  updateSubject: (id, data) => api.put(`/admin/subjects/${id}`, data),
  deleteSubject: (id) => api.delete(`/admin/subjects/${id}`),
  
  // Bulk User Upload
  downloadUserTemplate: () => api.get('/admin/download-user-template', {
    responseType: 'blob',
  }),
  bulkUploadUsers: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/admin/bulk-upload-users', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },
  
  // Bulk Department & Subject Upload
  downloadDeptSubjectTemplate: () => api.get('/admin/download-dept-subject-template', {
    responseType: 'blob',
  }),
  bulkUploadDeptSubjects: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/admin/bulk-upload-dept-subjects', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },
}

export const facultyAPI = {
  // Get faculty questions
  getQuestions: (params) => api.get('/faculty/questions', { params }),
  
  // Add question
  addQuestion: (questionData) => api.post('/faculty/questions', questionData),
  
  // Get mapped subjects for faculty
  getMappedSubjects: (params) => api.get('/faculty/mapped-subjects', { params }),
}

export const moderatorAPI = {
  // Get questions for review
  getQuestions: (params) => api.get('/moderator/questions', { params }),
  
  // Review question
  reviewQuestion: (questionId, reviewData) => api.put(`/moderator/questions/${questionId}/review`, reviewData),
  
  // Get mapped subjects for moderator
  getMappedSubjects: (params) => api.get('/moderator/mapped-subjects', { params }),
}

export const hodAPI = {
  // Get subjects
  getSubjects: (params) => api.get('/hod/subjects', { params }),
  
  // Get all questions for HOD
  getQuestions: (params) => api.get('/hod/questions', { params }),
  
  // Approve/reject subject
  approveSubject: (approvalData) => api.put('/hod/approve-subject', approvalData),
  
  // Subject Mapping APIs
  getSubjectMappings: (params) => api.get('/hod/subject-mappings', { params }),
  createSubjectMapping: (mappingData) => api.post('/hod/subject-mappings', mappingData),
  updateSubjectMapping: (mappingId, mappingData) => api.put(`/hod/subject-mappings/${mappingId}`, mappingData),
  deleteSubjectMapping: (mappingId) => api.delete(`/hod/subject-mappings/${mappingId}`),
  getFacultyByDepartment: (department, includeOtherDepartments = false) => {
    const params = { department }
    if (includeOtherDepartments) {
      params.include_other_departments = 'true'
    }
    return api.get('/hod/faculty-by-department', { params })
  },
  getModeratorsByDepartment: (department, includeOtherDepartments = false) => {
    const params = { department }
    if (includeOtherDepartments) {
      params.include_other_departments = 'true'
    }
    return api.get('/hod/moderators-by-department', { params })
  },
}

export const coeAPI = {
  // Get overview
  getOverview: () => api.get('/coe/overview'),
  
  // Get all questions
  getQuestions: (params) => api.get('/coe/questions', { params }),
}

export const questionAPI = {
  // Get all questions (approved only)
  getQuestions: () => api.get('/questions'),
  
  // Update question
  updateQuestion: (questionId, questionData) => api.put(`/questions/${questionId}`, questionData),
  
  // Lock/unlock question
  toggleQuestionLock: (questionId, lockData) => api.put(`/questions/${questionId}/lock`, lockData),
  
  // Delete a question
  deleteQuestion: (questionId) => api.delete(`/questions/${questionId}`),
  
  // Generate question paper
  generatePaper: (paperConfig) => api.post('/generate-paper', paperConfig, {
    responseType: 'blob', // Important for PDF download
  }),
  
  // Upload image
  uploadImage: (imageFile) => {
    const formData = new FormData()
    formData.append('image', imageFile)
    return api.post('/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },
  
  // Upload profile photo
  uploadProfilePhoto: (photoFile) => {
    const formData = new FormData()
    formData.append('photo', photoFile)
    return api.post('/upload-profile-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },
}

export const utilityAPI = {
  // Get departments
  getDepartments: () => api.get('/departments'),
  
  // Get semesters
  getSemesters: () => api.get('/semesters'),
  
  // Get branches
  getBranches: () => api.get('/branches'),
  
  // Get subjects (supports both department and branch parameters for backward compatibility)
  getSubjects: (params) => api.get('/subjects', { params }),
}

export default api