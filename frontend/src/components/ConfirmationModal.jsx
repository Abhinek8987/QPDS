import React from 'react'

const ConfirmationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = "Are you sure?", 
  message, 
  confirmText = "Confirm", 
  cancelText = "Cancel",
  confirmColor = "#28a745",
  cancelColor = "#dc3545",
  type = "default" // default, danger, warning, info
}) => {
  if (!isOpen) return null

  const getTypeColors = () => {
    switch (type) {
      case 'danger':
        return {
          confirmColor: '#dc3545',
          cancelColor: '#6c757d',
          iconColor: '#dc3545',
          icon: '⚠️'
        }
      case 'warning':
        return {
          confirmColor: '#ffc107',
          cancelColor: '#6c757d',
          iconColor: '#ffc107',
          icon: '⚠️'
        }
      case 'info':
        return {
          confirmColor: '#17a2b8',
          cancelColor: '#6c757d',
          iconColor: '#17a2b8',
          icon: 'ℹ️'
        }
      default:
        return {
          confirmColor: confirmColor,
          cancelColor: cancelColor,
          iconColor: '#0d6efd',
          icon: '❓'
        }
    }
  }

  const colors = getTypeColors()

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        animation: 'fadeIn 0.3s ease-out'
      }}
      onClick={onClose}
    >
      <div 
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '2rem',
          width: '90%',
          maxWidth: '450px',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          transform: 'scale(1)',
          animation: 'modalSlideIn 0.3s ease-out',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '15px',
            right: '15px',
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            color: '#6c757d',
            cursor: 'pointer',
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease'
          }}
          onMouseOver={(e) => {
            e.target.style.background = '#f8f9fa'
            e.target.style.color = '#495057'
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'none'
            e.target.style.color = '#6c757d'
          }}
        >
          ×
        </button>

        {/* Icon */}
        <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: `${colors.iconColor}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto',
            fontSize: '1.5rem'
          }}>
            {colors.icon}
          </div>
        </div>

        {/* Title */}
        <h3 style={{
          textAlign: 'center',
          margin: '0 0 1rem 0',
          color: '#333',
          fontSize: '1.5rem',
          fontWeight: '600'
        }}>
          {title}
        </h3>

        {/* Message */}
        <p style={{
          textAlign: 'center',
          margin: '0 0 2rem 0',
          color: '#666',
          fontSize: '1rem',
          lineHeight: '1.5'
        }}>
          {message}
        </p>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          justifyContent: 'center'
        }}>
          <button
            onClick={onConfirm}
            style={{
              padding: '12px 24px',
              background: colors.confirmColor,
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1rem',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              minWidth: '120px',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
            }}
            onMouseOver={(e) => {
              e.target.style.transform = 'translateY(-1px)'
              e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)'
              e.target.style.filter = 'brightness(0.9)'
            }}
            onMouseOut={(e) => {
              e.target.style.transform = 'translateY(0)'
              e.target.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.15)'
              e.target.style.filter = 'brightness(1)'
            }}
          >
            {confirmText}
          </button>
          
          <button
            onClick={onClose}
            style={{
              padding: '12px 24px',
              background: colors.cancelColor,
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1rem',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              minWidth: '120px',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)'
            }}
            onMouseOver={(e) => {
              e.target.style.transform = 'translateY(-1px)'
              e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)'
              e.target.style.filter = 'brightness(0.9)'
            }}
            onMouseOut={(e) => {
              e.target.style.transform = 'translateY(0)'
              e.target.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.15)'
              e.target.style.filter = 'brightness(1)'
            }}
          >
            {cancelText}
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: scale(0.9) translateY(-20px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  )
}

export default ConfirmationModal