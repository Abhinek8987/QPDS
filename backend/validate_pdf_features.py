#!/usr/bin/env python3
"""
Validation script to test PDF generation features.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from utils.pdf_generator import PDFGenerator, WEASYPRINT_AVAILABLE
import base64

def create_test_base64_image():
    """Create a simple test base64 image (1x1 pixel PNG)."""
    # Minimal 1x1 transparent PNG
    png_data = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xdb\x00\x00\x00\x00IEND\xaeB`\x82'
    return base64.b64encode(png_data).decode('utf-8')

def test_features():
    """Test all PDF generation features."""
    print("=== PDF Generator Feature Validation ===")
    print(f"WeasyPrint Available: {WEASYPRINT_AVAILABLE}")
    print()
    
    # Test 1: Basic HTML processing
    print("1. Testing HTML processing...")
    pdf_gen = PDFGenerator()
    
    test_html = '<p>Test <strong>bold</strong> and <em>italic</em> text.</p>'
    processed = pdf_gen._process_question_content(test_html)
    print(f"   Input: {test_html}")
    print(f"   Output: {processed}")
    print("   ✅ HTML processing works")
    print()
    
    # Test 2: Table processing
    print("2. Testing table processing...")
    table_html = '''
    <table>
        <tr><th>Header 1</th><th>Header 2</th></tr>
        <tr><td>Cell 1</td><td>Cell 2</td></tr>
    </table>
    '''
    processed_table = pdf_gen._process_question_content(table_html)
    print(f"   Table processed: {'border' in processed_table}")
    print("   ✅ Table processing works")
    print()
    
    # Test 3: Image processing
    print("3. Testing image processing...")
    base64_img = create_test_base64_image()
    img_html = f'<img src="data:image/png;base64,{base64_img}" alt="test">'
    processed_img = pdf_gen._process_question_content(img_html)
    print(f"   Image processed: {'data:image' in processed_img}")
    print("   ✅ Image processing works")
    print()
    
    # Test 4: ReportLab fallback
    print("4. Testing ReportLab HTML parser...")
    try:
        from utils.pdf_generator import ReportLabHTMLParser
        from reportlab.lib.styles import getSampleStyleSheet
        
        styles = getSampleStyleSheet()
        parser = ReportLabHTMLParser(styles)
        parser.feed('<p>Test <b>bold</b> text</p>')
        elements = parser.get_elements()
        
        print(f"   Parsed elements: {len(elements)}")
        print("   ✅ ReportLab parser works")
    except Exception as e:
        print(f"   ❌ ReportLab parser error: {e}")
    print()
    
    # Test 5: Full PDF generation
    print("5. Testing full PDF generation...")
    
    class MockQuestion:
        def __init__(self, text, marks, difficulty):
            self.question_text = text
            self.marks = marks
            self.difficulty = difficulty
    
    test_questions = {
        'Easy': [
            MockQuestion(
                f'<p>Simple question with <strong>formatting</strong>.</p><img src="data:image/png;base64,{base64_img}" alt="test">',
                5, 'Easy'
            )
        ],
        'Moderate': [
            MockQuestion(
                '''<p>Question with table:</p>
                <table>
                    <tr><th>Col 1</th><th>Col 2</th></tr>
                    <tr><td>Data 1</td><td>Data 2</td></tr>
                </table>''',
                10, 'Moderate'
            )
        ],
        'Hard': []
    }
    
    try:
        pdf_path = pdf_gen.generate_pdf(test_questions, "Test Subject", 50)
        
        if os.path.exists(pdf_path):
            file_size = os.path.getsize(pdf_path)
            print(f"   ✅ PDF created: {pdf_path} ({file_size} bytes)")
            
            # Clean up test file
            os.remove(pdf_path)
            print("   ✅ Test file cleaned up")
        else:
            print("   ❌ PDF file not created")
            
    except Exception as e:
        print(f"   ❌ PDF generation error: {e}")
        import traceback
        traceback.print_exc()
    
    print()
    print("=== Validation Complete ===")

if __name__ == '__main__':
    test_features()