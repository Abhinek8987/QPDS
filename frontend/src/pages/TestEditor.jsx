import React, { useState } from 'react'
import RichTextEditor from '../components/RichTextEditor'

const TestEditor = () => {
  const [content, setContent] = useState(`
    <h2>Sample Question with Rich Content</h2>
    <p>This is a <strong>bold</strong> text with <em>italic</em> and <u>underlined</u> formatting.</p>
    
    <h3>Sample Table:</h3>
    <table style="border-collapse: collapse; width: 100%; border: 1px solid #ccc;">
      <tr style="border: 1px solid #ccc;">
        <th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px; font-weight: bold;">Header 1</th>
        <th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px; font-weight: bold;">Header 2</th>
        <th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px; font-weight: bold;">Header 3</th>
      </tr>
      <tr style="border: 1px solid #ccc;">
        <td style="border: 1px solid #ccc; padding: 8px; min-width: 100px;">Cell 1</td>
        <td style="border: 1px solid #ccc; padding: 8px; min-width: 100px;">Cell 2</td>
        <td style="border: 1px solid #ccc; padding: 8px; min-width: 100px;">Cell 3</td>
      </tr>
    </table>
    
    <h3>Sample List:</h3>
    <ul>
      <li>First item</li>
      <li>Second item with <strong>bold</strong> text</li>
      <li>Third item</li>
    </ul>
    
    <p>Try uploading an image using the 📷 Image button above!</p>
  `)

  return (
    <div className="card">
      <h2>Rich Text Editor Test</h2>
      <p>Test the enhanced rich text editor with image upload and table functionality.</p>
      
      <div style={{ marginBottom: '2rem' }}>
        <h3>Editor:</h3>
        <RichTextEditor
          content={content}
          onChange={setContent}
        />
      </div>
      
      <div style={{ marginBottom: '2rem' }}>
        <h3>HTML Output:</h3>
        <textarea
          value={content}
          readOnly
          style={{
            width: '100%',
            height: '200px',
            fontFamily: 'monospace',
            fontSize: '12px',
            padding: '10px',
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </div>
      
      <div>
        <h3>Rendered Preview:</h3>
        <div 
          style={{
            border: '1px solid #ccc',
            borderRadius: '4px',
            padding: '15px',
            backgroundColor: '#fafafa',
            minHeight: '200px'
          }}
          dangerouslySetInnerHTML={{ __html: content }}
        />
      </div>
    </div>
  )
}

export default TestEditor