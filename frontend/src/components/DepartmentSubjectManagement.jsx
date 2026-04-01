 import React, { useState, useEffect } from 'react'
import { adminAPI } from '../services/api'
import BulkDeptSubjectUploadModal from './BulkDeptSubjectUploadModal'

const DepartmentSubjectManagement = () => {
  const [activeTab, setActiveTab] = useState('departments')
  const [departments, setDepartments] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [showBulkUploadModal, setShowBulkUploadModal] = useState(false)
  
  // Department form
  const [showDeptForm, setShowDeptForm] = useState(false)
  const [editingDept, setEditingDept] = useState(null)
  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    description: ''
  })
  
  // Subject form
  const [showSubjForm, setShowSubjForm] = useState(false)
  const [editingSubj, setEditingSubj] = useState(null)
  const [subjForm, setSubjForm] = useState({
    department_id: '',
    semester: '',
    subject_code: '',
    subject_name: '',
    credits: 4
  })
  
  // Filters
  const [filterDept, setFilterDept] = useState('')
  const [filterSem, setFilterSem] = useState('')

  useEffect(() => {
    fetchDepartments()
    fetchSubjects()
  }, [])

  const fetchDepartments = async () => {
    try {
      setLoading(true)
      const response = await adminAPI.getDepartments()
      setDepartments(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch departments' })
    } finally {
      setLoading(false)
    }
  }

  const fetchSubjects = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filterDept) params.department_id = filterDept
      if (filterSem) params.semester = filterSem
      
      const response = await adminAPI.getSubjects(params)
      setSubjects(response.data)
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch subjects' })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateDept = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      if (editingDept) {
        await adminAPI.updateDepartment(editingDept.id, deptForm)
        setMessage({ type: 'success', text: 'Department updated successfully' })
      } else {
        await adminAPI.createDepartment(deptForm)
        setMessage({ type: 'success', text: 'Department created successfully' })
      }
      setDeptForm({ name: '', code: '', description: '' })
      setShowDeptForm(false)
      setEditingDept(null)
      // Fetch immediately to show updates
      await fetchDepartments()
      await fetchSubjects()
      setLoading(false)
    } catch (error) {
      setLoading(false)
      setMessage({ type: 'error', text: error.response?.data?.error || 'Operation failed' })
    }
  }

  const handleDeleteDept = async (id, name) => {
    if (!confirm(`Delete department "${name}"? This will also delete all its subjects.`)) return
    
    try {
      await adminAPI.deleteDepartment(id)
      setMessage({ type: 'success', text: 'Department deleted successfully' })
      fetchDepartments()
      fetchSubjects()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to delete department' })
    }
  }

  const handleCreateSubj = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      if (editingSubj) {
        await adminAPI.updateSubject(editingSubj.id, subjForm)
        setMessage({ type: 'success', text: 'Subject updated successfully' })
      } else {
        await adminAPI.createSubject(subjForm)
        setMessage({ type: 'success', text: 'Subject created successfully' })
      }
      setSubjForm({ department_id: '', semester: '', subject_code: '', subject_name: '', credits: 4 })
      setShowSubjForm(false)
      setEditingSubj(null)
      // Fetch immediately to show updates
      await fetchSubjects()
      setLoading(false)
    } catch (error) {
      setLoading(false)
      setMessage({ type: 'error', text: error.response?.data?.error || 'Operation failed' })
    }
  }

  const handleDeleteSubj = async (id, code) => {
    if (!confirm(`Delete subject "${code}"?`)) return
    
    try {
      await adminAPI.deleteSubject(id)
      setMessage({ type: 'success', text: 'Subject deleted successfully' })
      fetchSubjects()
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to delete subject' })
    }
  }

  const semesters = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']

  return (
    <div className="card">
      <h2>Department & Subject Management</h2>
      
      {message && (
        <div className={message.type === 'error' ? 'error' : 'success'} style={{ marginBottom: '1rem' }}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '2px solid #dee2e6' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setActiveTab('departments')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'departments' ? '#0d6efd' : 'transparent',
              color: activeTab === 'departments' ? 'white' : '#495057',
              border: 'none',
              borderBottom: activeTab === 'departments' ? '3px solid #0d6efd' : 'none',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '1rem'
            }}
          >
            🏫 Departments
          </button>
          <button
            onClick={() => setActiveTab('subjects')}
            style={{
              padding: '12px 24px',
              background: activeTab === 'subjects' ? '#0d6efd' : 'transparent',
              color: activeTab === 'subjects' ? 'white' : '#495057',
              border: 'none',
              borderBottom: activeTab === 'subjects' ? '3px solid #0d6efd' : 'none',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '1rem'
            }}
          >
            📚 Subjects
          </button>
        </div>
        
        {/* Bulk Upload Button */}
        <button
          onClick={() => setShowBulkUploadModal(true)}
          style={{
            padding: '10px 20px',
            background: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '0.95rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          📤 Bulk Upload Departments & Subjects
        </button>
      </div>

      {/* Departments Tab */}
      {activeTab === 'departments' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3>Manage Departments</h3>
            <button
              onClick={() => {
                setShowDeptForm(true)
                setEditingDept(null)
                setDeptForm({ name: '', code: '', description: '' })
              }}
              style={{
                padding: '10px 20px',
                background: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              ➕ Add Department
            </button>
          </div>

          {/* Department Form */}
          {showDeptForm && (
            <div className="card" style={{ marginBottom: '2rem', background: '#f8f9fa' }}>
              <h4>{editingDept ? 'Edit Department' : 'Create New Department'}</h4>
              <form onSubmit={handleCreateDept}>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Department Name *</label>
                    <input
                      type="text"
                      value={deptForm.name}
                      onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                      className="form-control"
                      required
                      placeholder="e.g., Computer Science & Engineering"
                    />
                  </div>
                  <div className="form-group">
                    <label>Short Code *</label>
                    <input
                      type="text"
                      value={deptForm.code}
                      onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                      className="form-control"
                      required
                      placeholder="e.g., CSE"
                      maxLength={10}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={deptForm.description}
                    onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                    className="form-control"
                    rows={3}
                    placeholder="Optional description"
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn btn-primary">
                    {editingDept ? 'Update' : 'Create'} Department
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeptForm(false)
                      setEditingDept(null)
                      setDeptForm({ name: '', code: '', description: '' })
                    }}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Departments Table */}
          <div style={{ overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8f9fa' }}>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Code</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Name</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Description</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>Subjects</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map(dept => (
                  <tr key={dept.id}>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>
                      <strong>{dept.code}</strong>
                    </td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>{dept.name}</td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>{dept.description || '-'}</td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>
                      {dept.subject_count}
                    </td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <button
                          onClick={() => {
                            setEditingDept(dept)
                            setDeptForm({ name: dept.name, code: dept.code, description: dept.description || '' })
                            setShowDeptForm(true)
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteDept(dept.id, dept.name)}
                          className="btn btn-danger"
                          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subjects Tab */}
      {activeTab === 'subjects' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3>Manage Subjects</h3>
            <button
              onClick={() => {
                setShowSubjForm(true)
                setEditingSubj(null)
                setSubjForm({ department_id: '', semester: '', subject_code: '', subject_name: '', credits: 4 })
              }}
              style={{
                padding: '10px 20px',
                background: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              ➕ Add Subject
            </button>
          </div>

          {/* Subject Form */}
          {showSubjForm && (
            <div className="card" style={{ marginBottom: '2rem', background: '#f8f9fa' }}>
              <h4>{editingSubj ? 'Edit Subject' : 'Create New Subject'}</h4>
              <form onSubmit={handleCreateSubj}>
                <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Department *</label>
                    <select
                      value={subjForm.department_id}
                      onChange={(e) => setSubjForm({ ...subjForm, department_id: e.target.value })}
                      className="form-control"
                      required
                    >
                      <option value="">Select Department</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.code} - {dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Semester *</label>
                    <select
                      value={subjForm.semester}
                      onChange={(e) => setSubjForm({ ...subjForm, semester: e.target.value })}
                      className="form-control"
                      required
                    >
                      <option value="">Select Semester</option>
                      {semesters.map(sem => (
                        <option key={sem} value={sem}>{sem}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Subject Code *</label>
                    <input
                      type="text"
                      value={subjForm.subject_code}
                      onChange={(e) => setSubjForm({ ...subjForm, subject_code: e.target.value.toUpperCase() })}
                      className="form-control"
                      required
                      placeholder="e.g., CS301"
                    />
                  </div>
                  <div className="form-group">
                    <label>Subject Name *</label>
                    <input
                      type="text"
                      value={subjForm.subject_name}
                      onChange={(e) => setSubjForm({ ...subjForm, subject_name: e.target.value })}
                      className="form-control"
                      required
                      placeholder="e.g., Data Structures"
                    />
                  </div>
                  <div className="form-group">
                    <label>Credits</label>
                    <input
                      type="number"
                      value={subjForm.credits}
                      onChange={(e) => setSubjForm({ ...subjForm, credits: parseInt(e.target.value) })}
                      className="form-control"
                      min="1"
                      max="10"
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn btn-primary">
                    {editingSubj ? 'Update' : 'Create'} Subject
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSubjForm(false)
                      setEditingSubj(null)
                      setSubjForm({ department_id: '', semester: '', subject_code: '', subject_name: '', credits: 4 })
                    }}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Filters */}
          <div className="card" style={{ marginBottom: '1rem', background: '#f8f9fa' }}>
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Filter by Department</label>
                <select
                  value={filterDept}
                  onChange={async (e) => {
                    setFilterDept(e.target.value)
                    // Fetch immediately with new filter
                    setLoading(true)
                    try {
                      const params = {}
                      if (e.target.value) params.department_id = e.target.value
                      if (filterSem) params.semester = filterSem
                      const response = await adminAPI.getSubjects(params)
                      setSubjects(response.data)
                    } catch (error) {
                      setMessage({ type: 'error', text: 'Failed to fetch subjects' })
                    } finally {
                      setLoading(false)
                    }
                  }}
                  className="form-control"
                >
                  <option value="">All Departments</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.code}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Filter by Semester</label>
                <select
                  value={filterSem}
                  onChange={async (e) => {
                    setFilterSem(e.target.value)
                    // Fetch immediately with new filter
                    setLoading(true)
                    try {
                      const params = {}
                      if (filterDept) params.department_id = filterDept
                      if (e.target.value) params.semester = e.target.value
                      const response = await adminAPI.getSubjects(params)
                      setSubjects(response.data)
                    } catch (error) {
                      setMessage({ type: 'error', text: 'Failed to fetch subjects' })
                    } finally {
                      setLoading(false)
                    }
                  }}
                  className="form-control"
                >
                  <option value="">All Semesters</option>
                  {semesters.map(sem => (
                    <option key={sem} value={sem}>{sem}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  onClick={async () => {
                    setFilterDept('')
                    setFilterSem('')
                    setLoading(true)
                    try {
                      const response = await adminAPI.getSubjects({})
                      setSubjects(response.data)
                    } catch (error) {
                      setMessage({ type: 'error', text: 'Failed to fetch subjects' })
                    } finally {
                      setLoading(false)
                    }
                  }}
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>

          {/* Subjects Table */}
          <div style={{ overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8f9fa' }}>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Code</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Name</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'left' }}>Department</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>Semester</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>Credits</th>
                  <th style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map(subj => (
                  <tr key={subj.id}>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>
                      <strong>{subj.subject_code}</strong>
                    </td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>{subj.subject_name}</td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6' }}>{subj.department_code}</td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>{subj.semester}</td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>{subj.credits}</td>
                    <td style={{ padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <button
                          onClick={() => {
                            setEditingSubj(subj)
                            setSubjForm({
                              department_id: subj.department_id,
                              semester: subj.semester,
                              subject_code: subj.subject_code,
                              subject_name: subj.subject_name,
                              credits: subj.credits
                            })
                            setShowSubjForm(true)
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteSubj(subj.id, subj.subject_code)}
                          className="btn btn-danger"
                          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal */}
      <BulkDeptSubjectUploadModal
        isOpen={showBulkUploadModal}
        onClose={() => setShowBulkUploadModal(false)}
        onSuccess={() => {
          fetchDepartments()
          fetchSubjects()
          setMessage({ type: 'success', text: 'Bulk upload completed successfully! Tables refreshed.' })
        }}
      />
    </div>
  )
}

export default DepartmentSubjectManagement
