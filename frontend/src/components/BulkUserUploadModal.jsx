import React, { useState } from 'react'
import { adminAPI } from '../services/api'

const BulkUserUploadModal = ({ isOpen, onClose, onSuccess }) => {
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
      const response = await adminAPI.downloadUserTemplate()
      
      // Create blob and download
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'user_upload_template.xlsx'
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
      const response = await adminAPI.bulkUploadUsers(selectedFile)
      setUploadResults(response.data)
      setShowResults(true)
      
      // If successful, notify parent
      if (response.data.results.success > 0) {
        onSuccess()
      }
    } catch (error) {
      console.error('Error uploading file:', error)
      
      // Handle error response
      if (error.response?.data) {
        setUploadResults({
          message: error.response.data.message || 'Upload failed',
          results: error.response.data.results || {
            total: 0,
            success: 0,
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
          <h2 style={styles.title}>📤 Bulk User Upload</h2>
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
                  <li>Fill in user details (name, username, password, role, department)</li>
                  <li>Save the file and upload it here</li>
                  <li>Click "Upload Users" to process</li>
                </ol>
                
                <div style={styles.note}>
                  <strong>Note:</strong> All columns are mandatory except contact_no and address.
                  Valid roles: Admin, HOD, Faculty, Moderator, COE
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
                {uploading ? '⏳ Uploading...' : '🚀 Upload Users'}
              </button>
            </>
          ) : (
            <>
              {/* Results Summary */}
              <div style={styles.results}>
                <h3 style={styles.resultsTitle}>
                  {uploadResults.results.success > 0 ? '✅' : '❌'} Upload Results
                </h3>
                
                <div style={styles.resultsSummary}>
                  <div style={styles.resultItem}>
                    <span style={styles.resultLabel}>Total Rows:</span>
                    <span style={styles.resultValue}>{uploadResults.results.total}</span>
                  </div>
                  <div style={{...styles.resultItem, ...styles.successItem}}>
                    <span style={styles.resultLabel}>✅ Added Successfully:</span>
                    <span style={styles.resultValue}>{uploadResults.results.success}</span>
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
                            <strong>Row {error.row}:</strong> {error.data.name} ({error.data.username})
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

                {/* Success Details */}
                {uploadResults.successful_users && uploadResults.successful_users.length > 0 && (
                  <div style={styles.successSection}>
                    <h4 style={styles.successTitle}>✅ Successfully Added Users:</h4>
                    <div style={styles.successList}>
                      {uploadResults.successful_users.map((user, index) => (
                        <div key={index} style={styles.successItem}>
                          <span style={styles.successName}>{user.name}</span>
                          <span style={styles.successDetails}>
                            ({user.username} - {user.role} - {user.department})
                          </span>
                        </div>
                      ))}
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
    maxWidth: '700px',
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
    fontSize: '24px',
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
    backgroundColor: '#f0f7ff',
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
  errorItem: {
    marginBottom: '15px',
    paddingBottom: '15px',
    borderBottom: '1px solid #f5c6cb',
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
  },
  successTitle: {
    margin: '0 0 10px 0',
    fontSize: '16px',
    color: '#28a745',
  },
  successList: {
    maxHeight: '200px',
    overflowY: 'auto',
    backgroundColor: '#fff',
    border: '1px solid #c3e6cb',
    borderRadius: '4px',
    padding: '10px',
  },
  successItem: {
    padding: '8px',
    marginBottom: '5px',
    backgroundColor: '#d4edda',
    borderRadius: '4px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  successName: {
    fontWeight: '600',
    color: '#155724',
  },
  successDetails: {
    fontSize: '14px',
    color: '#155724',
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

export default BulkUserUploadModal
