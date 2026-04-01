#!/usr/bin/env python3
"""
Test script for PDF generator with rich content including images and tables.
"""

from utils.pdf_generator import PDFGenerator
from datetime import datetime
import os

class MockQuestion:
    """Mock question class for testing."""
    def __init__(self, question_text, marks, difficulty):
        self.question_text = question_text
        self.marks = marks
        self.difficulty = difficulty

def test_pdf_generator():
    """Test the PDF generator with various content types."""
    
    # Create test questions with rich content
    test_questions = {
        'Easy': [
            MockQuestion(
                '<p><strong>Define</strong> what is an algorithm and <em>list</em> its characteristics.</p>',
                5, 'Easy'
            ),
            MockQuestion(
                '<p>What is the time complexity of bubble sort algorithm?</p>',
                3, 'Easy'
            )
        ],
        'Moderate': [
            MockQuestion(
                '''<p>Explain the difference between <strong>linear search</strong> and <strong>binary search</strong> algorithms.</p>
                <table style="border-collapse: collapse; width: 100%; border: 1px solid #ccc;">
                    <tr>
                        <th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px;">Algorithm</th>
                        <th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px;">Time Complexity</th>
                        <th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px;">Space Complexity</th>
                    </tr>
                    <tr>
                        <td style="border: 1px solid #ccc; padding: 8px;">Linear Search</td>
                        <td style="border: 1px solid #ccc; padding: 8px;">O(n)</td>
                        <td style="border: 1px solid #ccc; padding: 8px;">O(1)</td>
                    </tr>
                    <tr>
                        <td style="border: 1px solid #ccc; padding: 8px;">Binary Search</td>
                        <td style="border: 1px solid #ccc; padding: 8px;">O(log n)</td>
                        <td style="border: 1px solid #ccc; padding: 8px;">O(1)</td>
                    </tr>
                </table>''',
                10, 'Moderate'
            ),
            MockQuestion(
                '''<h3>Compare and contrast stack and queue data structures</h3>
                <p>Include the following points in your answer:</p>
                <ul>
                    <li><strong>LIFO vs FIFO</strong> principles</li>
                    <li>Basic operations and their <em>time complexity</em></li>
                    <li>Real-world applications</li>
                    <li>Implementation differences</li>
                </ul>''',
                8, 'Moderate'
            )
        ],
        'Hard': [
            MockQuestion(
                '''<p>Design and implement a complete binary search tree with the following operations:</p>
                <ol>
                    <li><strong>Insertion</strong> - Add new nodes</li>
                    <li><strong>Deletion</strong> - Remove nodes</li>
                    <li><strong>Traversal</strong> - In-order, pre-order, post-order</li>
                </ol>
                <p>Analyze the <em>time complexity</em> of each operation.</p>''',
                15, 'Hard'
            )
        ]
    }
    
    # Initialize PDF generator
    pdf_generator = PDFGenerator()
    
    # Test PDF generation
    try:
        print("Testing PDF generation...")
        
        pdf_path = pdf_generator.generate_pdf(
            test_questions,
            "Computer Science Fundamentals",
            100
        )
        
        print(f"✅ PDF generated successfully: {pdf_path}")
        
        # Check if file exists and has content
        if os.path.exists(pdf_path):
            file_size = os.path.getsize(pdf_path)
            print(f"✅ PDF file size: {file_size} bytes")
            
            if file_size > 1000:  # Reasonable minimum size
                print("✅ PDF appears to have content")
            else:
                print("⚠️  PDF file seems too small")
        else:
            print("❌ PDF file was not created")
            
    except Exception as e:
        print(f"❌ Error generating PDF: {e}")
        import traceback
        traceback.print_exc()

def test_html_processing():
    """Test HTML content processing."""
    pdf_generator = PDFGenerator()
    
    test_html = '''
    <p>This is a <strong>bold</strong> and <em>italic</em> text.</p>
    <table>
        <tr><th>Header 1</th><th>Header 2</th></tr>
        <tr><td>Cell 1</td><td>Cell 2</td></tr>
    </table>
    <ul>
        <li>Item 1</li>
        <li>Item 2</li>
    </ul>
    '''
    
    processed = pdf_generator._process_question_content(test_html)
    print("Original HTML:")
    print(test_html)
    print("\nProcessed HTML:")
    print(processed)

if __name__ == '__main__':
    print("=== PDF Generator Test ===")
    print(f"Test started at: {datetime.now()}")
    print()
    
    # Test HTML processing
    print("1. Testing HTML processing...")
    test_html_processing()
    print()
    
    # Test PDF generation
    print("2. Testing PDF generation...")
    test_pdf_generator()
    print()
    
    print("=== Test Complete ===")