import React, { useRef, useEffect, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import Document from '@tiptap/extension-document'
import Paragraph from '@tiptap/extension-paragraph'
import Text from '@tiptap/extension-text'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Underline from '@tiptap/extension-underline'
import Strike from '@tiptap/extension-strike'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import FontFamily from '@tiptap/extension-font-family'
import Heading from '@tiptap/extension-heading'
import BulletList from '@tiptap/extension-bullet-list'
import OrderedList from '@tiptap/extension-ordered-list'
import ListItem from '@tiptap/extension-list-item'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableHeader from '@tiptap/extension-table-header'
import TableCell from '@tiptap/extension-table-cell'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import HorizontalRule from '@tiptap/extension-horizontal-rule'
import TextAlign from '@tiptap/extension-text-align'
import History from '@tiptap/extension-history'
import LaTeXExtension from './LaTeXExtension'
// import autoCorrection from '../utils/autoCorrection'

const RichTextEditor = ({ content, onChange }) => {
  const fileInputRef = useRef(null)
  const replaceImageInputRef = useRef(null)
  const [autoCorrectionEnabled, setAutoCorrectionEnabled] = useState(true)
  const [correctionMessage, setCorrectionMessage] = useState('')
  const [contextMenu, setContextMenu] = useState(null)
  const [selectedImageSrc, setSelectedImageSrc] = useState(null)

  // Initialize MathJax
  useEffect(() => {
    if (!window.MathJax) {
      const script = document.createElement('script')
      script.src = 'https://polyfill.io/v3/polyfill.min.js?features=es6'
      document.head.appendChild(script)

      const mathJaxScript = document.createElement('script')
      mathJaxScript.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js'
      mathJaxScript.async = true
      
      window.MathJax = {
        tex: {
          inlineMath: [['\\(', '\\)']],
          displayMath: [['\\[', '\\]']],
          processEscapes: true,
          processEnvironments: true
        },
        options: {
          skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre']
        }
      }
      
      document.head.appendChild(mathJaxScript)
    }
  }, [])

  const editor = useEditor({
    extensions: [
      Document,
      Paragraph.configure({
        HTMLAttributes: {
          style: 'margin: 0.5em 0; line-height: 1.6;'
        },
      }),
      Text,
      TextStyle,
      Bold,
      Italic,
      Underline,
      Strike,
      Subscript,
      Superscript,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      FontFamily.configure({
        types: ['textStyle'],
      }),
      Heading.configure({
        levels: [1, 2, 3, 4, 5, 6],
      }),
      BulletList,
      OrderedList,
      ListItem,
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          style: 'border-collapse: collapse; width: 100%; border: 2px solid #333; margin: 15px 0;'
        },
      }),
      TableRow.configure({
        HTMLAttributes: {
          style: 'border: 1px solid #333;'
        },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          style: 'border: 1px solid #333; background-color: #f5f5f5; padding: 10px 12px; font-weight: bold; text-align: center;'
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          style: 'border: 1px solid #333; padding: 10px 12px; text-align: center; vertical-align: middle;'
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: true,
        HTMLAttributes: {
          style: 'max-width: 100%; height: auto; border-radius: 4px; margin: 10px 0; display: block;'
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          style: 'color: #667eea; text-decoration: underline;'
        },
      }),
      HorizontalRule,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      History,
      LaTeXExtension,
    ],
    content: content || '<p></p>',
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
    editorProps: {
      handleKeyDown: (view, event) => {
        // Check if we're inside a table
        const { state } = view
        const { selection } = state
        const { $from } = selection
        
        // Check if cursor is inside a table cell
        const isInTable = $from.node(-1)?.type.name === 'tableCell' || 
                         $from.node(-1)?.type.name === 'tableHeader' ||
                         $from.node(-2)?.type.name === 'tableRow' ||
                         $from.node(-3)?.type.name === 'table'
        
        // Handle ENTER key in table - exit table if cell is empty
        if (event.key === 'Enter' && isInTable && !event.shiftKey) {
          // Check if current cell is empty
          const currentNode = $from.node(-1)
          const cellContent = currentNode?.textContent || ''
          
          if (cellContent.trim() === '') {
            // Empty cell - exit table
            event.preventDefault()
            
            // Find table end and insert paragraph after it
            const { doc } = state
            let tableEnd = null
            doc.descendants((node, pos) => {
              if (node.type.name === 'table') {
                tableEnd = pos + node.nodeSize
              }
            })
            
            if (tableEnd) {
              // Insert paragraph after table and move cursor there
              const tr = state.tr
              const paragraph = state.schema.nodes.paragraph.create()
              tr.insert(tableEnd, paragraph)
              tr.setSelection(state.selection.constructor.near(tr.doc.resolve(tableEnd + 1)))
              view.dispatch(tr)
              
              console.log('✅ Exited table with Enter key')
              return true
            }
          }
          // If cell has content, allow normal Enter behavior (new line in cell)
          return false
        }
        
        // Handle TAB key
        if (event.key === 'Tab') {
          if (isInTable) {
            // Allow default table navigation (move to next cell)
            return false
          } else {
            // Outside table: trigger auto-correction
            event.preventDefault()
            handleLightCorrection()
            return true
          }
        }
        
        // Handle CTRL+SPACE for medium correction
        if (event.key === ' ' && event.ctrlKey && !event.shiftKey) {
          event.preventDefault()
          handleMediumCorrection()
          return true
        }
        
        // Handle CTRL+SHIFT+SPACE to disable correction
        if (event.key === ' ' && event.ctrlKey && event.shiftKey) {
          event.preventDefault()
          handleDisableCorrection()
          return true
        }
        
        return false
      }
    },
    onCreate: ({ editor }) => {
      // Add custom command for inserting table with paragraph after
      // FIXED: Transaction-based approach - no setTimeout needed!
      editor.commands.insertTableWithParagraph = () => {
        return editor.chain()
          .focus()
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .command(({ tr, dispatch }) => {
            if (dispatch) {
              // Insert empty paragraph after table in same transaction
              const paragraph = tr.doc.type.schema.nodes.paragraph.create()
              tr.insert(tr.selection.to, paragraph)
              // Move cursor to the new paragraph
              const newPos = tr.selection.to + 1
              tr.setSelection(tr.selection.constructor.near(tr.doc.resolve(newPos)))
              console.log('✅ Table + paragraph inserted, cursor at position:', newPos)
            }
            return true
          })
          .run()
      }
      
      editor.commands.insertImageWithParagraph = (src) => {
        // Insert image first
        editor.chain().focus().setImage({ src }).run()
        
        // Add paragraph after image
        setTimeout(() => {
          const { state } = editor
          const { doc } = state
          
          // Find the last image position
          let imageEnd = null
          doc.descendants((node, pos) => {
            if (node.type.name === 'image') {
              imageEnd = pos + node.nodeSize
            }
          })
          
          if (imageEnd) {
            // Insert paragraph after image
            editor.chain()
              .insertContentAt(imageEnd, '<p><br></p>')
              .focus(imageEnd + 1)
              .run()
          }
        }, 50)
      }
    },
  })

  // Handle content updates from parent component
  useEffect(() => {
    if (!editor) return
    
    // Handle empty content
    if (!content || content === '' || content === '<p></p>') {
      if (editor.getHTML() !== '<p></p>') {
        editor.commands.clearContent()
      }
      return
    }
    
    const currentContent = editor.getHTML()
    
    // Normalize HTML for comparison (remove extra whitespace)
    const normalizeHTML = (html) => html.replace(/>\s+</g, '><').trim()
    const normalizedContent = normalizeHTML(content)
    const normalizedCurrent = normalizeHTML(currentContent)
    
    // Only update if content is actually different
    if (normalizedContent !== normalizedCurrent) {
      try {
        // Use setContent with emitUpdate: false to prevent onChange firing
        // This preserves images and other content
        editor.commands.setContent(content, false)
        
        // Count images for debugging
        const imageCount = (content.match(/<img/g) || []).length
        console.log('✅ Editor content loaded, images:', imageCount)
        
        // Verify images are in the document
        setTimeout(() => {
          let docImageCount = 0
          editor.state.doc.descendants((node) => {
            if (node.type.name === 'image') docImageCount++
          })
          console.log('✅ Images in document:', docImageCount)
          
          if (imageCount > 0 && docImageCount === 0) {
            console.warn('⚠️ Images in HTML but not in document! Retrying...')
            // Retry loading
            editor.commands.setContent(content, true)
          }
        }, 200)
      } catch (error) {
        console.error('❌ Content update error:', error)
        // Fallback: try with emitUpdate true
        try {
          editor.commands.setContent(content, true)
        } catch (fallbackError) {
          console.error('❌ Fallback also failed:', fallbackError)
        }
      }
    }
  }, [editor, content])

  // Auto-correction handlers (temporarily disabled)
  const handleLightCorrection = () => {
    if (!editor || !autoCorrectionEnabled) return
    showCorrectionMessage('Auto-correction temporarily disabled', 'info')
    
    // const currentContent = editor.getText()
    // const result = autoCorrection.performLightCorrection(currentContent)
    
    // if (result.corrections.length > 0) {
    //   const htmlContent = editor.getHTML()
    //   const correctedHtml = autoCorrection.applyCorrections(htmlContent, result.corrections)
    //   editor.commands.setContent(correctedHtml)
    //   showCorrectionMessage(result.message, 'success')
    // } else {
    //   showCorrectionMessage(result.message, 'info')
    // }
  }

  const handleMediumCorrection = () => {
    if (!editor || !autoCorrectionEnabled) return
    showCorrectionMessage('Auto-correction temporarily disabled', 'info')
    
    // const currentContent = editor.getText()
    // const result = autoCorrection.performMediumCorrection(currentContent)
    
    // if (result.corrections.length > 0) {
    //   const htmlContent = editor.getHTML()
    //   const correctedHtml = autoCorrection.applyCorrections(htmlContent, result.corrections)
    //   editor.commands.setContent(correctedHtml)
    //   showCorrectionMessage(result.message, 'success')
    // } else {
    //   showCorrectionMessage(result.message, 'info')
    // }
  }

  const handleDisableCorrection = () => {
    // autoCorrection.disableTemporarily()
    showCorrectionMessage('Auto-correction disabled for 10 seconds', 'warning')
  }

  const showCorrectionMessage = (message, type) => {
    setCorrectionMessage({ text: message, type })
    setTimeout(() => setCorrectionMessage(''), 3000)
  }

  const toggleAutoCorrection = () => {
    const newState = !autoCorrectionEnabled
    setAutoCorrectionEnabled(newState)
    
    if (newState) {
      // autoCorrection.enable()
      showCorrectionMessage('Auto-correction enabled (temporarily disabled)', 'success')
    } else {
      // autoCorrection.disable()
      showCorrectionMessage('Auto-correction disabled', 'warning')
    }
  }

  // Handle right-click on images
  useEffect(() => {
    if (!editor) return

    const handleContextMenu = (e) => {
      const target = e.target
      
      // Check if right-clicked on an image
      if (target.tagName === 'IMG') {
        e.preventDefault()
        setSelectedImageSrc(target.src)
        setContextMenu({
          x: e.clientX,
          y: e.clientY
        })
      }
    }

    const editorElement = editor.view.dom
    editorElement.addEventListener('contextmenu', handleContextMenu)

    return () => {
      editorElement.removeEventListener('contextmenu', handleContextMenu)
    }
  }, [editor])

  // Close context menu when clicking elsewhere
  useEffect(() => {
    const handleClick = () => setContextMenu(null)
    if (contextMenu) {
      document.addEventListener('click', handleClick)
      return () => document.removeEventListener('click', handleClick)
    }
  }, [contextMenu])

  // Handle image replacement
  const handleReplaceImage = () => {
    setContextMenu(null)
    replaceImageInputRef.current?.click()
  }

  const onReplaceImageSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file || !selectedImageSrc) return

    // Validate file
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPG, PNG, GIF, etc.)')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const newImageSrc = e.target?.result
      if (newImageSrc && editor && selectedImageSrc) {
        // Find and replace the image in the editor content
        const currentContent = editor.getHTML()
        const updatedContent = currentContent.replace(selectedImageSrc, newImageSrc)
        
        // Update editor content WITH onChange trigger
        editor.commands.setContent(updatedContent, true)
        
        // Clear selected image
        setSelectedImageSrc(null)
        
        // Show success message
        showCorrectionMessage('✅ Image replaced successfully!', 'success')
        
        console.log('✅ Right-click image replaced, onChange triggered')
      }
    }
    reader.readAsDataURL(file)
    
    // Reset input
    event.target.value = ''
  }

  if (!editor) {
    return null
  }

  const handleImageUpload = () => {
    fileInputRef.current?.click()
  }

  const onImageSelect = (event) => {
    const file = event.target.files?.[0]
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file (JPG, PNG, GIF, etc.)')
        return
      }

      // Check file size (limit to 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB')
        return
      }

      const reader = new FileReader()
      reader.onload = (e) => {
        const base64 = e.target?.result
        if (base64) {
          if (editor.commands.insertImageWithParagraph) {
            editor.commands.insertImageWithParagraph(base64)
          } else {
            editor.chain().focus().setImage({ src: base64 }).run()
          }
        }
      }
      reader.readAsDataURL(file)
    }
    // Reset input value to allow selecting the same file again
    event.target.value = ''
  }

  const replaceSelectedImage = () => {
    // Look for all images in the document
    const images = []
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'image') {
        images.push({ node, pos, src: node.attrs.src })
      }
    })
    
    // Debug logging
    console.log('🔍 Images found in document:', images.length)
    const htmlContent = editor.getHTML()
    const imgTagCount = (htmlContent.match(/<img/g) || []).length
    console.log('🔍 <img> tags in HTML:', imgTagCount)
    
    if (images.length === 0) {
      if (imgTagCount > 0) {
        alert(`⚠️ Found ${imgTagCount} image(s) in HTML but they are not loaded in the editor.\n\nPlease:\n1. Refresh the page (Ctrl+Shift+R)\n2. Or re-insert the images\n3. Or check browser console for errors`)
      } else {
        alert('❌ No images found. Please insert an image first.')
      }
      return
    }
    
    // Check if cursor is on an image
    const { selection } = editor.state
    const { from } = selection
    const currentNode = editor.state.doc.nodeAt(from)
    
    let imageNode = null
    let imagePos = null
    
    if (currentNode && currentNode.type.name === 'image') {
      // Cursor is on an image
      imageNode = currentNode
      imagePos = from
    } else if (images.length === 1) {
      // Only one image, use it
      imageNode = images[0].node
      imagePos = images[0].pos
    } else {
      // Multiple images - ask user to click on one
      alert(`📷 Found ${images.length} images. Please:\n1. Click directly on the image you want to replace\n2. Then click the Replace button again`)
      return
    }
    
    // Create file input for replacement
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = (event) => {
      const file = event.target.files?.[0]
      if (!file) return
      
      // Validate file
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file (JPG, PNG, GIF, etc.)')
        return
      }
      
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB')
        return
      }
      
      const reader = new FileReader()
      reader.onload = (e) => {
        const base64 = e.target?.result
        if (base64 && imageNode) {
          // Get the old image src
          const oldSrc = imageNode.attrs.src
          
          // Replace in HTML content
          const currentHTML = editor.getHTML()
          const updatedHTML = currentHTML.replace(oldSrc, base64)
          
          // Update editor content WITH onChange trigger
          editor.commands.setContent(updatedHTML, true)
          
          // Show success message
          showCorrectionMessage('✅ Image replaced successfully!', 'success')
          
          console.log('✅ Image replaced:', {
            oldSrc: oldSrc.substring(0, 50) + '...',
            newSrc: base64.substring(0, 50) + '...',
            updated: 'onChange triggered'
          })
        }
      }
      reader.readAsDataURL(file)
    }
    input.click()
  }

  const removeSelectedImage = () => {
    // Look for all images in the document
    const images = []
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'image') {
        images.push({ node, pos, src: node.attrs.src })
      }
    })
    
    console.log('🔍 Images found for removal:', images.length)
    
    if (images.length === 0) {
      alert('❌ No images found in the document.')
      return
    }
    
    // Check if cursor is on an image
    const { selection } = editor.state
    const { from } = selection
    const currentNode = editor.state.doc.nodeAt(from)
    
    let imageToRemove = null
    
    if (currentNode && currentNode.type.name === 'image') {
      // Cursor is on an image
      imageToRemove = { node: currentNode, pos: from, src: currentNode.attrs.src }
    } else if (images.length === 1) {
      // Only one image, use it
      imageToRemove = images[0]
    } else {
      // Multiple images - ask user to click on one
      alert(`📷 Found ${images.length} images. Please:\n1. Click directly on the image you want to remove\n2. Then click the Remove button again`)
      return
    }
    
    if (confirm('Are you sure you want to remove this image?')) {
      // Get the image src to remove
      const imageSrc = imageToRemove.src
      
      // Remove from HTML
      const currentHTML = editor.getHTML()
      
      // Create regex to match the img tag with this src
      const imgRegex = new RegExp(`<img[^>]*src="${imageSrc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'g')
      const updatedHTML = currentHTML.replace(imgRegex, '')
      
      // Update editor content WITH onChange trigger
      editor.commands.setContent(updatedHTML, true)
      
      // Show success message
      showCorrectionMessage('✅ Image removed successfully!', 'success')
      
      console.log('✅ Image removed, onChange triggered')
    }
  }

  const addTable = () => {
    if (editor.commands.insertTableWithParagraph) {
      editor.commands.insertTableWithParagraph()
    } else {
      editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
    }
  }

  const addTableRow = () => {
    editor.chain().focus().addRowAfter().run()
  }

  const addTableColumn = () => {
    editor.chain().focus().addColumnAfter().run()
  }

  const deleteTableRow = () => {
    editor.chain().focus().deleteRow().run()
  }

  const deleteTableColumn = () => {
    editor.chain().focus().deleteColumn().run()
  }

  const deleteTable = () => {
    if (confirm('Are you sure you want to delete the entire table?')) {
      editor.chain().focus().deleteTable().run()
    }
  }

  const addLaTeX = () => {
    const latex = window.prompt('Enter LaTeX equation (e.g., E = mc^2, \\frac{a+b}{c}):')
    if (latex) {
      editor.chain().focus().setLaTeX({ latex, display: false }).run()
    }
  }

  const addDisplayLaTeX = () => {
    const latex = window.prompt('Enter LaTeX equation for display mode (e.g., \\sum_{i=1}^{n} x_i):')
    if (latex) {
      editor.chain().focus().setLaTeX({ latex, display: true }).run()
    }
  }

  const setLink = () => {
    const url = window.prompt('Enter URL:')
    if (url) {
      editor.chain().focus().setLink({ href: url }).run()
    }
  }

  const fontFamilies = [
    'Arial', 'Helvetica', 'Times New Roman', 'Courier New', 'Verdana', 
    'Georgia', 'Palatino', 'Garamond', 'Bookman', 'Comic Sans MS'
  ]

  const fontSizes = ['8px', '9px', '10px', '11px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px']

  return (
    <div>
      {/* Auto-correction status and controls */}
      <div style={{ 
        padding: '0.5rem 1rem', 
        background: '#f8f9fa', 
        border: '1px solid #dee2e6',
        borderRadius: '4px 4px 0 0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.9rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ color: '#666' }}>
            Auto-correction: Safe Mode – Press TAB to correct spelling, CTRL+SPACE for grammar
          </span>
          {correctionMessage && (
            <span style={{ 
              color: correctionMessage.type === 'success' ? '#28a745' : 
                     correctionMessage.type === 'warning' ? '#ffc107' : '#17a2b8',
              fontWeight: '500'
            }}>
              {correctionMessage.text}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={autoCorrectionEnabled}
              onChange={toggleAutoCorrection}
              style={{ margin: 0 }}
            />
            <span style={{ color: autoCorrectionEnabled ? '#28a745' : '#dc3545', fontWeight: '500' }}>
              Auto-Correction: {autoCorrectionEnabled ? 'ON' : 'OFF'}
            </span>
          </label>
        </div>
      </div>
      
      <div className="editor-toolbar">
        {/* Row 1: Font and Basic Formatting */}
        <div className="toolbar-row">
          {/* Font Family */}
          <select
            onChange={(e) => editor.chain().focus().setFontFamily(e.target.value).run()}
            className="editor-select"
            value={editor.getAttributes('textStyle').fontFamily || ''}
          >
            <option value="">Font Family</option>
            {fontFamilies.map(font => (
              <option key={font} value={font}>{font}</option>
            ))}
          </select>

          {/* Font Size */}
          <select
            onChange={(e) => {
              const size = e.target.value
              if (size) {
                editor.chain().focus().setMark('textStyle', { fontSize: size }).run()
              }
            }}
            className="editor-select"
          >
            <option value="">Size</option>
            {fontSizes.map(size => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>

          {/* Text Formatting */}
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`editor-btn ${editor.isActive('bold') ? 'active' : ''}`}
            title="Bold"
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`editor-btn ${editor.isActive('italic') ? 'active' : ''}`}
            title="Italic"
          >
            <em>I</em>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={`editor-btn ${editor.isActive('underline') ? 'active' : ''}`}
            title="Underline"
          >
            <u>U</u>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`editor-btn ${editor.isActive('strike') ? 'active' : ''}`}
            title="Strikethrough"
          >
            <s>S</s>
          </button>

          {/* Superscript/Subscript */}
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleSuperscript().run()}
            className={`editor-btn ${editor.isActive('superscript') ? 'active' : ''}`}
            title="Superscript"
          >
            X<sup>2</sup>
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleSubscript().run()}
            className={`editor-btn ${editor.isActive('subscript') ? 'active' : ''}`}
            title="Subscript"
          >
            X<sub>2</sub>
          </button>

          {/* Text Color */}
          <input
            type="color"
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
            className="editor-color"
            title="Text Color"
          />

          {/* Highlight */}
          <input
            type="color"
            onChange={(e) => editor.chain().focus().toggleHighlight({ color: e.target.value }).run()}
            className="editor-color"
            title="Highlight Color"
          />
        </div>

        {/* Row 2: Headings and Structure */}
        <div className="toolbar-row">
          {/* Headings */}
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`editor-btn ${editor.isActive('heading', { level: 1 }) ? 'active' : ''}`}
            title="Heading 1"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`editor-btn ${editor.isActive('heading', { level: 2 }) ? 'active' : ''}`}
            title="Heading 2"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`editor-btn ${editor.isActive('heading', { level: 3 }) ? 'active' : ''}`}
            title="Heading 3"
          >
            H3
          </button>

          {/* Lists */}
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`editor-btn ${editor.isActive('bulletList') ? 'active' : ''}`}
            title="Bullet List"
          >
            • List
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`editor-btn ${editor.isActive('orderedList') ? 'active' : ''}`}
            title="Numbered List"
          >
            1. List
          </button>

          {/* Alignment */}
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            className={`editor-btn ${editor.isActive({ textAlign: 'left' }) ? 'active' : ''}`}
            title="Align Left"
          >
            ⬅️
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            className={`editor-btn ${editor.isActive({ textAlign: 'center' }) ? 'active' : ''}`}
            title="Align Center"
          >
            ↔️
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            className={`editor-btn ${editor.isActive({ textAlign: 'right' }) ? 'active' : ''}`}
            title="Align Right"
          >
            ➡️
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('justify').run()}
            className={`editor-btn ${editor.isActive({ textAlign: 'justify' }) ? 'active' : ''}`}
            title="Justify"
          >
            ⬌
          </button>
        </div>

        {/* Row 3: Insert and Special Functions */}
        <div className="toolbar-row">{/* Insert Options */}
          <button
            type="button"
            onClick={handleImageUpload}
            className="editor-btn"
            title="Insert Image"
          >
            📷 Image
          </button>

          <button
            type="button"
            onClick={replaceSelectedImage}
            className="editor-btn"
            title="Replace Selected Image"
            style={{ fontSize: '0.85rem' }}
          >
            🔄 Replace
          </button>

          <button
            type="button"
            onClick={removeSelectedImage}
            className="editor-btn"
            title="Remove Selected Image"
            style={{ fontSize: '0.85rem', color: '#dc3545' }}
          >
            🗑️ Remove
          </button>
          
          <button
            type="button"
            onClick={addTable}
            className="editor-btn"
            title="Insert Table"
          >
            📊 Table
          </button>

          {/* Table Management */}
          <button
            type="button"
            onClick={addTableRow}
            className="editor-btn"
            title="Add Row"
            style={{ fontSize: '0.85rem' }}
          >
            ➕ Row
          </button>
          <button
            type="button"
            onClick={addTableColumn}
            className="editor-btn"
            title="Add Column"
            style={{ fontSize: '0.85rem' }}
          >
            ➕ Col
          </button>
          <button
            type="button"
            onClick={deleteTableRow}
            className="editor-btn"
            title="Delete Row"
            style={{ fontSize: '0.85rem', color: '#dc3545' }}
          >
            ➖ Row
          </button>
          <button
            type="button"
            onClick={deleteTableColumn}
            className="editor-btn"
            title="Delete Column"
            style={{ fontSize: '0.85rem', color: '#dc3545' }}
          >
            ➖ Col
          </button>
          <button
            type="button"
            onClick={deleteTable}
            className="editor-btn"
            title="Delete Table"
            style={{ fontSize: '0.85rem', color: '#dc3545' }}
          >
            🗑️ Table
          </button>

          {/* LaTeX Equations */}
          <button
            type="button"
            onClick={addLaTeX}
            className="editor-btn"
            title="Insert Inline Equation"
          >
            fx Equation
          </button>
          <button
            type="button"
            onClick={addDisplayLaTeX}
            className="editor-btn"
            title="Insert Display Equation"
          >
            📐 Display Eq
          </button>

          {/* Link */}
          <button
            type="button"
            onClick={setLink}
            className="editor-btn"
            title="Insert Link"
          >
            🔗 Link
          </button>

          {/* Horizontal Rule */}
          <button
            type="button"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className="editor-btn"
            title="Insert Horizontal Line"
          >
            ➖ Line
          </button>

          {/* History */}
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            className="editor-btn"
            title="Undo"
          >
            ↶ Undo
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            className="editor-btn"
            title="Redo"
          >
            ↷ Redo
          </button>

          {/* Clear Formatting */}
          <button
            type="button"
            onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
            className="editor-btn"
            title="Clear Formatting"
          >
            🧹 Clear
          </button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={onImageSelect}
          style={{ display: 'none' }}
        />
      </div>
      
      <div style={{ position: 'relative' }}>
        <EditorContent editor={editor} />
        
        {/* Context Menu for Image Operations */}
        {contextMenu && (
          <div
            style={{
              position: 'fixed',
              top: contextMenu.y,
              left: contextMenu.x,
              background: 'white',
              border: '1px solid #dee2e6',
              borderRadius: '4px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
              zIndex: 10000,
              minWidth: '150px'
            }}
          >
            <button
              onClick={handleReplaceImage}
              style={{
                width: '100%',
                padding: '10px 15px',
                background: 'white',
                border: 'none',
                textAlign: 'left',
                cursor: 'pointer',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => e.target.style.background = '#f8f9fa'}
              onMouseLeave={(e) => e.target.style.background = 'white'}
            >
              🔄 Replace Image
            </button>
          </div>
        )}
        
        {/* Hidden file input for image replacement */}
        <input
          ref={replaceImageInputRef}
          type="file"
          accept="image/*"
          onChange={onReplaceImageSelect}
          style={{ display: 'none' }}
        />
      </div>
    </div>
  )
}

export default RichTextEditor