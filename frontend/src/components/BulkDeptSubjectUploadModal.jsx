import React, { useState } from 'react'
import { adminAPI } from '../services/api'

const BulkDeptSubjectUploadModal = ({ isOpen, onClose, onSuccess }) => {
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResults, setUploadResults] = useState(null)
  const [showResults, setShowResults] = useState(false)

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validate file type
      const validTypes = ['.xlsx', '.xls', '.csv']
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
      
      if (!validTypes.includes(fileExtension)) {
        alert('Invalid file type. Please upload .xlsx, .xls, or .csv file')
        e.target.value = ''
        return
      }
      
      setSelectedFile(file)
      setUploadResults(null)
      setShowResults(false)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const response = await adminAPI.downloadDeptSubjectTemplate()
      
      // Create blob and download
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'department_subject_bulk_template.xlsx'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading template:', error)
      alert('Failed to download template: ' + (error.response?.data?.message || error.message))
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('Please select a file first')
      return
    }

    setUploading(true)
    setUploadResults(null)

    try {
      const response = await adminAPI.bulkUploadDeptSubjects(selectedFile)
      setUploadResults(response.data)
      setShowResults(true)
      
      // If successful, notify parent
      if (response.data.results.departments_created > 0 || response.data.results.subjects_created > 0) {
        onSuccess()
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      
      // Handle error response
      if (error.response?.data) {
        setUploadResults({
          message: error.response.data.message || 'Upload failed',
          results: error.response.data.results || {
            total_rows: 0,
            departments_created: 0,
            subjects_created: 0,
            failed: 0,
            errors: []
          }
        })
        setShowResults(true)
      } else {
        alert('Failed to upload file: ' + error.message)
      }
    } finally {
      setUploading(false)
    }
  }

  const handleClose = () => {
    setSelectedFile(null)
    setUploadResults(null)
    setShowResults(false)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>📤 Bulk Upload Departments, Semesters & Subjects</h2>
          <button onClick={handleClose} style={styles.closeButton}>✕</button>
        </div>

        <div style={styles.content}>
          {!showResults ? (
            <>
              {/* Instructions */}
              <div style={styles.instructions}>
                <h3 style={styles.instructionTitle}>📋 Instructions:</h3>
                <ol style={styles.instructionList}>
                  <li>Download the Excel template below</li>
                  <li>Fill in department and subject details</li>
                  <li>Each row represents one subject with its department and semester</li>
                  <li>Save the file and upload it here</li>
                  <li>Click "Upload & Process" to start</li>
                </ol>
                
                <div style={styles.note}>
                  <strong>Flexible Upload:</strong>
                  <br/>• Create departments only: Fill department_name and department_code
                  <br/>• Create departments with subjects: Fill all columns
                  <br/><strong>Required:</strong> department_name, department_code
                  <br/><strong>Optional:</strong> semester, subject_code, subject_name, credits, description
                  <br/><strong>Valid semesters:</strong> I, II, III, IV, V, VI, VII, VIII
                  <br/>Duplicate departments/subjects will be automatically skipped.
                </div>
              </div>

              {/* Download Template Button */}
              <button 
                onClick={handleDownloadTemplate}
                style={styles.downloadButton}
              >
                📥 Download Excel Template
              </button>

              {/* File Upload */}
              <div style={styles.uploadSection}>
                <label style={styles.fileLabel}>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileSelect}
                    style={styles.fileInput}
                  />
                  <span style={styles.fileButton}>
                    📁 Choose File
                  </span>
                </label>
                
                {selectedFile && (
                  <div style={styles.selectedFile}>
                    ✅ Selected: <strong>{selectedFile.name}</strong>
                  </div>
                )}
              </div>

              {/* Upload Button */}
              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                style={{
                  ...styles.uploadButton,
                  ...((!selectedFile || uploading) && styles.uploadButtonDisabled)
                }}
              >
                {uploading ? '⏳ Processing...' : '🚀 Upload & Process'}
              </button>
            </>
          ) : (
            <>
              {/* Results Summary */}
              <div style={styles.results}>
                <h3 style={styles.resultsTitle}>
                  {(uploadResults.results.departments_created > 0 || uploadResults.results.subjects_created > 0) ? '✅' : '❌'} Upload Results
                </h3>
                
                <div style={styles.resultsSummary}>
                  <div style={styles.resultItem}>
                    <span style={styles.resultLabel}>Total Rows:</span>
                    <span style={styles.resultValue}>{uploadResults.results.total_rows}</span>
                  </div>
                  <div style={{...styles.resultItem, ...styles.successItem}}>
                    <span style={styles.resultLabel}>🏢 Departments Created:</span>
                    <span style={styles.resultValue}>{uploadResults.results.departments_created}</span>
                  </div>
                  <div style={{...styles.resultItem, ...styles.infoItem}}>
                    <span style={styles.resultLabel}>🏢 Departments Skipped:</span>
                    <span style={styles.resultValue}>{uploadResults.results.departments_skipped}</span>
                  </div>
                  <div style={{...styles.resultItem, ...styles.successItem}}>
                    <span style={styles.resultLabel}>📚 Subjects Created:</span>
                    <span style={styles.resultValue}>{uploadResults.results.subjects_created}</span>
                  </div>
                  <div style={{...styles.resultItem, ...styles.infoItem}}>
                    <span style={styles.resultLabel}>📚 Subjects Skipped:</span>
                    <span style={styles.resultValue}>{uploadResults.results.subjects_skipped}</span>
                  </div>
                  <div style={{...styles.resultItem, ...styles.errorItem}}>
                    <span style={styles.resultLabel}>❌ Failed:</span>
                    <span style={styles.resultValue}>{uploadResults.results.failed}</span>
                  </div>
                </div>

                {/* Error Details */}
                {uploadResults.results.errors && uploadResults.results.errors.length > 0 && (
                  <div style={styles.errorSection}>
                    <h4 style={styles.errorTitle}>❌ Failed Rows:</h4>
                    <div style={styles.errorList}>
                      {uploadResults.results.errors.map((error, index) => (
                        <div key={index} style={styles.errorItem}>
                          <div style={styles.errorRow}>
                            <strong>Row {error.row}:</strong> {error.data.department} - {error.data.subject}
                          </div>
                          <ul style={styles.errorMessages}>
                            {error.errors.map((msg, idx) => (
                              <li key={idx} style={styles.errorMessage}>{msg}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Success Summary */}
                {(uploadResults.results.departments_created > 0 || uploadResults.results.subjects_created > 0) && (
                  <div style={styles.successSection}>
                    <h4 style={styles.successTitle}>✅ Upload Summary:</h4>
                    <div style={styles.successMessage}>
                      {uploadResults.results.departments_created > 0 && (
                        <p>🏢 <strong>{uploadResults.results.departments_created}</strong> new departments added to the system</p>
                      )}
                      {uploadResults.results.subjects_created > 0 && (
                        <p>📚 <strong>{uploadResults.results.subjects_created}</strong> new subjects added to the system</p>
                      )}
                      {uploadResults.results.departments_skipped > 0 && (
                        <p>ℹ️ {uploadResults.results.departments_skipped} departments already existed (skipped)</p>
                      )}
                      {uploadResults.results.subjects_skipped > 0 && (
                        <p>ℹ️ {uploadResults.results.subjects_skipped} subjects already existed (skipped)</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={styles.resultActions}>
                <button onClick={handleClose} style={styles.doneButton}>
                  ✅ Done
                </button>
                <button 
                  onClick={() => {
                    setShowResults(false)
                    setSelectedFile(null)
                    setUploadResults(null)
                  }}
                  style={styles.uploadAnotherButton}
                >
                  📤 Upload Another File
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: '8px',
    width: '90%',
    maxWidth: '800px',
    maxHeight: '90vh',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    borderBottom: '1px solid #e0e0e0',
    backgroundColor: '#f8f9fa',
  },
  title: {
    margin: 0,
    fontSize: '22px',
    color: '#333',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#666',
    padding: '0',
    width: '30px',
    height: '30px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: '20px',
    overflowY: 'auto',
    flex: 1,
  },
  instructions: {
    backgroundColor: '#e8f4fd',
    padding: '15px',
    borderRadius: '6px',
    marginBottom: '20px',
    border: '1px solid #b3d9ff',
  },
  instructionTitle: {
    margin: '0 0 10px 0',
    fontSize: '16px',
    color: '#0066cc',
  },
  instructionList: {
    margin: '10px 0',
    paddingLeft: '20px',
    color: '#333',
  },
  note: {
    marginTop: '10px',
    padding: '10px',
    backgroundColor: '#fff3cd',
    borderRadius: '4px',
    fontSize: '14px',
    color: '#856404',
    lineHeight: '1.6',
  },
  downloadButton: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    cursor: 'pointer',
    marginBottom: '20px',
    fontWeight: '500',
  },
  uploadSection: {
    marginBottom: '20px',
  },
  fileLabel: {
    display: 'block',
    cursor: 'pointer',
  },
  fileInput: {
    display: 'none',
  },
  fileButton: {
    display: 'inline-block',
    padding: '12px 20px',
    backgroundColor: '#007bff',
    color: 'white',
    borderRadius: '6px',
    fontSize: '16px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  selectedFile: {
    marginTop: '10px',
    padding: '10px',
    backgroundColor: '#d4edda',
    borderRadius: '4px',
    color: '#155724',
  },
  uploadButton: {
    width: '100%',
    padding: '14px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '18px',
    cursor: 'pointer',
    fontWeight: '600',
  },
  uploadButtonDisabled: {
    backgroundColor: '#ccc',
    cursor: 'not-allowed',
  },
  results: {
    marginBottom: '20px',
  },
  resultsTitle: {
    margin: '0 0 15px 0',
    fontSize: '20px',
    color: '#333',
  },
  resultsSummary: {
    backgroundColor: '#f8f9fa',
    padding: '15px',
    borderRadius: '6px',
    marginBottom: '20px',
  },
  resultItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #e0e0e0',
  },
  successItem: {
    backgroundColor: '#d4edda',
    padding: '8px 10px',
    borderRadius: '4px',
    marginTop: '5px',
  },
  infoItem: {
    backgroundColor: '#d1ecf1',
    padding: '8px 10px',
    borderRadius: '4px',
    marginTop: '5px',
  },
  errorItem: {
    backgroundColor: '#f8d7da',
    padding: '8px 10px',
    borderRadius: '4px',
    marginTop: '5px',
  },
  resultLabel: {
    fontWeight: '500',
    color: '#333',
  },
  resultValue: {
    fontWeight: '700',
    fontSize: '18px',
    color: '#007bff',
  },
  errorSection: {
    marginTop: '20px',
  },
  errorTitle: {
    margin: '0 0 10px 0',
    fontSize: '16px',
    color: '#dc3545',
  },
  errorList: {
    maxHeight: '200px',
    overflowY: 'auto',
    backgroundColor: '#fff',
    border: '1px solid #f5c6cb',
    borderRadius: '4px',
    padding: '10px',
  },
  errorRow: {
    marginBottom: '5px',
    color: '#721c24',
  },
  errorMessages: {
    margin: '5px 0 0 20px',
    padding: 0,
    listStyle: 'disc',
  },
  errorMessage: {
    color: '#721c24',
    fontSize: '14px',
  },
  successSection: {
    marginTop: '20px',
    backgroundColor: '#d4edda',
    padding: '15px',
    borderRadius: '6px',
    border: '1px solid #c3e6cb',
  },
  successTitle: {
    margin: '0 0 10px 0',
    fontSize: '16px',
    color: '#155724',
  },
  successMessage: {
    color: '#155724',
    lineHeight: '1.8',
  },
  resultActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '20px',
  },
  doneButton: {
    flex: 1,
    padding: '12px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    cursor: 'pointer',
    fontWeight: '500',
  },
  uploadAnotherButton: {
    flex: 1,
    padding: '12px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '16px',
    cursor: 'pointer',
    fontWeight: '500',
  },
}

export default BulkDeptSubjectUploadModal
