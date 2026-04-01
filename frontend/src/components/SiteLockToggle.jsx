import React, { useState, useEffect } from 'react'

/**
 * Site Lock Toggle Component
 * Allows admin to enable/disable screenshot protection
 * Can be placed anywhere in the admin interface
 */
const SiteLockToggle = () => {
  const [isEnabled, setIsEnabled] = useState(true)
  const [showSettings, setShowSettings] = useState(false)

  // Load saved setting from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('siteLockEnabled')
    if (saved !== null) {
      const enabled = saved === 'true'
      setIsEnabled(enabled)
      updateSiteLock(enabled)
    }
  }, [])

  // Update site lock status
  const updateSiteLock = (enabled) => {
    // Send message to siteLock.js
    window.postMessage({
      type: 'SITE_LOCK_TOGGLE',
      enabled: enabled
    }, '*')

    // Also update via direct DOM manipulation
    const overlay = document.getElementById('screenshot-dark-overlay')
    if (overlay) {
      overlay.style.display = enabled ? 'block' : 'none'
    }
  }

  // Toggle handler
  const handleToggle = () => {
    const newState = !isEnabled
    setIsEnabled(newState)
    localStorage.setItem('siteLockEnabled', newState.toString())
    updateSiteLock(newState)
  }

  return (
    <div style={styles.container}>
      {/* Toggle Button */}
      <button
        onClick={() => setShowSettings(!showSettings)}
        style={styles.toggleButton}
        title="Site Protection Settings"
        onMouseEnter={(e) => {
          e.target.style.transform = 'translateY(-2px)';
          e.target.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
        }}
      >
        🔒 Protection
      </button>

      {/* Settings Panel */}
      {showSettings && (
        <div style={styles.panel}>
          <div style={styles.panelHeader}>
            <h3 style={styles.panelTitle}>🔒 Site Protection</h3>
            <button
              onClick={() => setShowSettings(false)}
              style={styles.closeButton}
            >
              ✕
            </button>
          </div>

          <div style={styles.panelContent}>
            <div style={styles.settingRow}>
              <div style={styles.settingInfo}>
                <strong style={styles.settingLabel}>Screenshot Protection</strong>
                <p style={styles.settingDesc}>
                  When enabled, screen goes dark when screenshot is attempted
                </p>
              </div>
              <label style={styles.switch}>
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={handleToggle}
                  style={styles.checkbox}
                />
                <span style={{
                  ...styles.slider,
                  ...(isEnabled ? styles.sliderActive : {})
                }}></span>
              </label>
            </div>

            <div style={styles.statusRow}>
              <span style={styles.statusLabel}>Status:</span>
              <span style={{
                ...styles.statusBadge,
                ...(isEnabled ? styles.statusActive : styles.statusInactive)
              }}>
                {isEnabled ? '✅ Active' : '❌ Disabled'}
              </span>
            </div>

            <div style={styles.infoBox}>
              <strong>ℹ️ Note:</strong>
              <ul style={styles.infoList}>
                <li>Right-click, F12, and copy are always blocked</li>
                <li>This toggle only controls screenshot darkness</li>
                <li>Setting is saved per browser</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: 999997,
    display: 'block',
  },
  toggleButton: {
    padding: '12px 20px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    borderRadius: '50px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
    transition: 'transform 0.2s, box-shadow 0.2s',
    display: 'block',
  },
  panel: {
    position: 'absolute',
    bottom: '60px',
    right: '0',
    width: '350px',
    background: 'white',
    borderRadius: '12px',
    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.2)',
    overflow: 'hidden',
    animation: 'slideUp 0.3s ease-out',
  },
  panelHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '15px 20px',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
  },
  panelTitle: {
    margin: 0,
    fontSize: '16px',
    fontWeight: '600',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    color: 'white',
    fontSize: '20px',
    cursor: 'pointer',
    padding: '0',
    width: '24px',
    height: '24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelContent: {
    padding: '20px',
  },
  settingRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  settingInfo: {
    flex: 1,
    marginRight: '15px',
  },
  settingLabel: {
    display: 'block',
    fontSize: '14px',
    color: '#333',
    marginBottom: '5px',
  },
  settingDesc: {
    margin: 0,
    fontSize: '12px',
    color: '#666',
    lineHeight: '1.4',
  },
  switch: {
    position: 'relative',
    display: 'inline-block',
    width: '50px',
    height: '26px',
    flexShrink: 0,
  },
  checkbox: {
    opacity: 0,
    width: 0,
    height: 0,
  },
  slider: {
    position: 'absolute',
    cursor: 'pointer',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: '#ccc',
    transition: '0.3s',
    borderRadius: '26px',
  },
  sliderActive: {
    background: '#4CAF50',
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '15px',
    padding: '10px',
    background: '#f8f9fa',
    borderRadius: '6px',
  },
  statusLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#666',
  },
  statusBadge: {
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '600',
  },
  statusActive: {
    background: '#d4edda',
    color: '#155724',
  },
  statusInactive: {
    background: '#f8d7da',
    color: '#721c24',
  },
  infoBox: {
    background: '#e7f3ff',
    padding: '12px',
    borderRadius: '6px',
    fontSize: '12px',
    color: '#004085',
    lineHeight: '1.5',
  },
  infoList: {
    margin: '8px 0 0 0',
    paddingLeft: '20px',
  },
}

export default SiteLockToggle
