import React, { useState, useEffect, useRef } from 'react'
import { NodeViewWrapper } from '@tiptap/react'

const LaTeXComponent = ({ node, updateAttributes, deleteNode }) => {
  const [isEditing, setIsEditing] = useState(false)
  const [latex, setLatex] = useState(node.attrs.latex || '')
  const [renderedMath, setRenderedMath] = useState('')
  const [error, setError] = useState('')
  const mathRef = useRef(null)

  useEffect(() => {
    if (latex && window.MathJax) {
      try {
        // Clear previous content
        if (mathRef.current) {
          mathRef.current.innerHTML = ''
        }

        const mathElement = document.createElement('div')
        mathElement.innerHTML = node.attrs.display 
          ? `\\[${latex}\\]` 
          : `\\(${latex}\\)`

        if (mathRef.current) {
          mathRef.current.appendChild(mathElement)
          
          window.MathJax.typesetPromise([mathElement]).then(() => {
            setError('')
          }).catch((err) => {
            setError('Math rendering error')
            console.error('MathJax error:', err)
          })
        }
      } catch (err) {
        setError('Math processing error')
        console.error('LaTeX error:', err)
      }
    } else if (latex) {
      // Fallback display
      setRenderedMath(latex)
    }
  }, [latex, node.attrs.display])

  const handleSave = () => {
    updateAttributes({ latex })
    setIsEditing(false)
  }

  const handleCancel = () => {
    setLatex(node.attrs.latex || '')
    setIsEditing(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSave()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      handleCancel()
    }
  }

  if (isEditing) {
    return (
      <NodeViewWrapper className="latex-editor">
        <div style={{ 
          display: 'inline-block', 
          border: '2px solid #667eea', 
          borderRadius: '4px', 
          padding: '12px',
          backgroundColor: '#f8f9fa',
          minWidth: '300px',
          maxWidth: '500px'
        }}>
          <div style={{ marginBottom: '8px', fontSize: '12px', color: '#666' }}>
            Enter LaTeX equation:
          </div>
          <textarea
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="E.g., E = mc^2, \frac{a+b}{c}, \sum_{i=1}^{n} x_i"
            style={{
              width: '100%',
              height: '80px',
              padding: '8px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontFamily: 'monospace',
              fontSize: '14px',
              resize: 'vertical'
            }}
            autoFocus
          />
          
          <div style={{ marginTop: '8px', display: 'flex', gap: '4px', fontSize: '11px', color: '#666' }}>
            <span>Examples:</span>
            <button type="button" onClick={() => setLatex('E = mc^2')} style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', textDecoration: 'underline' }}>E = mc^2</button>
            <button type="button" onClick={() => setLatex('\\frac{a+b}{c}')} style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', textDecoration: 'underline' }}>fraction</button>
            <button type="button" onClick={() => setLatex('\\sum_{i=1}^{n} x_i')} style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', textDecoration: 'underline' }}>sum</button>
          </div>

          {latex && (
            <div style={{ marginTop: '12px', padding: '8px', backgroundColor: 'white', border: '1px solid #ddd', borderRadius: '4px' }}>
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>Preview:</div>
              {error ? (
                <div style={{ color: '#cc0000', fontSize: '12px', fontFamily: 'monospace' }}>{error}: {latex}</div>
              ) : (
                <div 
                  ref={mathRef}
                  style={{ 
                    minHeight: '30px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: node.attrs.display ? 'center' : 'flex-start'
                  }}
                />
              )}
            </div>
          )}

          <div style={{ marginTop: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <label style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input
                type="checkbox"
                checked={node.attrs.display}
                onChange={(e) => updateAttributes({ display: e.target.checked })}
              />
              Display mode (centered)
            </label>
          </div>

          <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
            <button
              onClick={handleSave}
              style={{
                padding: '6px 12px',
                backgroundColor: '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Save
            </button>
            <button
              onClick={handleCancel}
              style={{
                padding: '6px 12px',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Cancel
            </button>
            <button
              onClick={deleteNode}
              style={{
                padding: '6px 12px',
                backgroundColor: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </NodeViewWrapper>
    )
  }

  return (
    <NodeViewWrapper 
      className="latex-node"
      onClick={() => setIsEditing(true)}
      style={{
        display: node.attrs.display ? 'block' : 'inline-block',
        cursor: 'pointer',
        padding: '4px',
        margin: node.attrs.display ? '10px 0' : '0 2px',
        border: '1px solid transparent',
        borderRadius: '4px',
        backgroundColor: node.attrs.display ? '#f8f9fa' : 'transparent',
        textAlign: node.attrs.display ? 'center' : 'left'
      }}
      onMouseEnter={(e) => {
        e.target.style.border = '1px solid #667eea'
        e.target.style.backgroundColor = '#f0f4ff'
      }}
      onMouseLeave={(e) => {
        e.target.style.border = '1px solid transparent'
        e.target.style.backgroundColor = node.attrs.display ? '#f8f9fa' : 'transparent'
      }}
    >
      {latex ? (
        <div 
          ref={mathRef}
          style={{ 
            minHeight: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: node.attrs.display ? 'center' : 'flex-start'
          }}
        />
      ) : (
        <span style={{ color: '#999', fontStyle: 'italic', fontSize: '14px' }}>
          [Click to add equation]
        </span>
      )}
    </NodeViewWrapper>
  )
}

export default LaTeXComponent