try:
    from weasyprint import HTML, CSS
    WEASYPRINT_AVAILABLE = True
except ImportError:
    WEASYPRINT_AVAILABLE = False
    # Fallback to reportlab
    from reportlab.lib.pagesizes import A4
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.lib import colors
    from reportlab.lib.utils import ImageReader
    from reportlab.lib.enums import TA_LEFT, TA_CENTER

from datetime import datetime
import os
import random
import base64
import re
import io
from typing import List, Dict, Any
from html.parser import HTMLParser
import html

class PDFGenerator:
    def __init__(self):
        self.setup_css_styles()
    
    def setup_css_styles(self):
        """Setup enhanced CSS styles for the PDF with proper image and table support."""
        self.css_styles = """
        @page {
            size: A4;
            margin: 2cm;
            @top-center {
                content: "Question Paper";
            }
        }
        
        body {
            font-family: 'Times New Roman', serif;
            font-size: 12pt;
            line-height: 1.6;
            color: #000;
            white-space: pre-wrap;
        }
        
        .college-header {
            display: flex;
            align-items: center;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 1pt solid #000;
        }
        
        .college-logo {
            width: 80px;
            height: 80px;
            margin-right: 20px;
            float: left;
        }
        
        .college-info {
            flex: 1;
            text-align: center;
        }
        
        .college-name {
            font-size: 16pt;
            font-weight: bold;
            margin-bottom: 3px;
            color: #000;
        }
        
        .college-location {
            font-size: 12pt;
            margin-bottom: 8px;
            color: #000;
        }
        
        .paper-title {
            font-size: 14pt;
            font-weight: bold;
            color: #000;
            text-decoration: underline;
        }
        
        .exam-info-table {
            width: 100%;
            margin: 15px 0;
            border: 1pt solid #000;
            border-collapse: collapse;
            font-size: 11pt;
        }
        
        .exam-info-table td {
            border: 1pt solid #000;
            padding: 6px 8px;
            vertical-align: middle;
        }
        
        .exam-info-label {
            font-weight: bold;
            background-color: #f5f5f5;
            width: 25%;
        }
        
        .instructions {
            margin: 20px 0;
            padding: 15px;
            background-color: #f9f9f9;
            border: 1px solid #ddd;
            border-radius: 4px;
        }
        
        .section-header {
            font-size: 14pt;
            font-weight: bold;
            margin: 25px 0 15px 0;
            padding: 10px;
            background-color: #f0f0f0;
            border-left: 4px solid #333;
            border-radius: 2px;
        }
        
        .question {
            margin: 20px 0;
            padding: 15px 0;
            border-bottom: 1px dotted #ccc;
            page-break-inside: avoid;
        }
        
        .question-header {
            margin-bottom: 10px;
            overflow: hidden;
        }
        
        .question-number {
            font-weight: bold;
            font-size: 13pt;
            float: left;
            margin-right: 10px;
        }
        
        .question-marks {
            float: right;
            font-weight: bold;
            color: #666;
            font-size: 11pt;
        }
        
        .question-content {
            clear: both;
            margin-top: 10px;
        }
        
        /* Enhanced Table Styling */
        table {
            border-collapse: collapse !important;
            width: 100% !important;
            margin: 15px 0 !important;
            border: 2px solid #000 !important;
            font-size: 11pt;
        }
        
        table td, table th {
            border: 1px solid #000 !important;
            padding: 8px 12px !important;
            vertical-align: top !important;
            text-align: left !important;
            word-wrap: break-word;
        }
        
        table th {
            background-color: #f5f5f5 !important;
            font-weight: bold !important;
        }
        
        table p {
            margin: 0 !important;
            padding: 0 !important;
        }
        
        /* Enhanced Image Styling */
        img {
            max-width: 100% !important;
            height: auto !important;
            margin: 15px 0 !important;
            border: 1px solid #ddd !important;
            border-radius: 4px !important;
            display: block !important;
            page-break-inside: avoid;
        }
        
        /* List Styling */
        ul, ol {
            margin: 10px 0 !important;
            padding-left: 25px !important;
        }
        
        li {
            margin: 5px 0 !important;
            line-height: 1.4;
        }
        
        /* Text Formatting */
        strong, b {
            font-weight: bold !important;
        }
        
        em, i {
            font-style: italic !important;
        }
        
        u {
            text-decoration: underline !important;
        }
        
        /* Heading Styling */
        h1, h2, h3, h4, h5, h6 {
            margin: 15px 0 10px 0 !important;
            font-weight: bold !important;
            line-height: 1.3;
        }
        
        h1 { font-size: 16pt !important; }
        h2 { font-size: 14pt !important; }
        h3 { font-size: 13pt !important; }
        h4 { font-size: 12pt !important; }
        
        /* Paragraph Styling */
        p {
            margin: 8px 0 !important;
            line-height: 1.5;
        }
        
        /* Prevent page breaks */
        .page-break {
            page-break-before: always;
        }
        
        .no-break {
            page-break-inside: avoid;
        }
        """
    
    def select_questions(self, questions: List, total_marks: int, 
                        num_questions: int, difficulty_ratio: Dict[str, int]) -> Dict[str, List]:
        """
        Select questions based on difficulty ratio and constraints.
        """
        # Group questions by difficulty
        questions_by_difficulty = {
            'Easy': [q for q in questions if q.difficulty == 'Easy'],
            'Moderate': [q for q in questions if q.difficulty == 'Moderate'],
            'Hard': [q for q in questions if q.difficulty == 'Hard']
        }
        
        # Calculate number of questions needed for each difficulty
        easy_count = int(num_questions * difficulty_ratio['Easy'] / 100)
        moderate_count = int(num_questions * difficulty_ratio['Moderate'] / 100)
        hard_count = num_questions - easy_count - moderate_count
        
        selected = {
            'Easy': [],
            'Moderate': [],
            'Hard': []
        }
        
        # Select questions randomly from each category
        if questions_by_difficulty['Easy']:
            selected['Easy'] = random.sample(
                questions_by_difficulty['Easy'],
                min(easy_count, len(questions_by_difficulty['Easy']))
            )
        
        if questions_by_difficulty['Moderate']:
            selected['Moderate'] = random.sample(
                questions_by_difficulty['Moderate'],
                min(moderate_count, len(questions_by_difficulty['Moderate']))
            )
        
        if questions_by_difficulty['Hard']:
            selected['Hard'] = random.sample(
                questions_by_difficulty['Hard'],
                min(hard_count, len(questions_by_difficulty['Hard']))
            )
        
        return selected
    
    def generate_pdf(self, selected_questions: Dict[str, List], 
                    subject_name: str, total_marks: int) -> str:
        """
        Generate a PDF question paper using WeasyPrint for better HTML support.
        Falls back to basic text if WeasyPrint is not available.
        """
        # Create output directory if it doesn't exist
        output_dir = 'generated_papers'
        os.makedirs(output_dir, exist_ok=True)
        
        # Generate filename
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"{subject_name.replace(' ', '_')}_{timestamp}.pdf"
        filepath = os.path.join(output_dir, filename)
        
        if WEASYPRINT_AVAILABLE:
            # Generate HTML content
            html_content = self._generate_html_content(selected_questions, subject_name, total_marks)
            
            # Create PDF from HTML
            HTML(string=html_content).write_pdf(
                filepath,
                stylesheets=[CSS(string=self.css_styles)]
            )
        else:
            # Fallback to basic ReportLab PDF
            self._generate_basic_pdf(selected_questions, subject_name, total_marks, filepath)
        
        return filepath
    
    def _generate_html_content(self, selected_questions: Dict[str, List], 
                              subject_name: str, total_marks: int) -> str:
        """
        Generate enhanced HTML content for the question paper with proper formatting.
        """
        # Check if logo exists
        logo_path = "Logo.png"
        logo_exists = os.path.exists(logo_path)
        
        html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>{html.escape(subject_name)} - Question Paper</title>
        </head>
        <body>
            <div class="college-header">
                {f'<img src="{logo_path}" class="college-logo" alt="College Logo">' if logo_exists else ''}
                <div class="college-info">
                    <div class="college-name">SRI VENKATESHWARA COLLEGE OF ENGINEERING (AUTONOMOUS)</div>
                    <div class="college-location">Bengaluru – 562157</div>
                    <div class="paper-title">INTERNAL ASSESSMENT TEST QUESTION PAPER</div>
                </div>
            </div>
            
            <table class="exam-info-table">
                <tr>
                    <td class="exam-info-label">Programme:</td>
                    <td>UG CSE (Data Science)</td>
                    <td class="exam-info-label">Format No.:</td>
                    <td>ACD 50</td>
                </tr>
                <tr>
                    <td class="exam-info-label">Semester:</td>
                    <td>VII</td>
                    <td class="exam-info-label">Date:</td>
                    <td>{datetime.now().strftime('%d/%m/%Y')}</td>
                </tr>
                <tr>
                    <td class="exam-info-label">Section:</td>
                    <td>A</td>
                    <td class="exam-info-label">Rev. No.:</td>
                    <td>01</td>
                </tr>
                <tr>
                    <td class="exam-info-label">Test:</td>
                    <td>IA TEST-1</td>
                    <td class="exam-info-label">Page:</td>
                    <td>1 of 2</td>
                </tr>
                <tr>
                    <td class="exam-info-label">Term:</td>
                    <td>Aug-2025 to Dec-2025</td>
                    <td class="exam-info-label">Duration:</td>
                    <td>90 mins</td>
                </tr>
                <tr>
                    <td class="exam-info-label">Subject:</td>
                    <td>{html.escape(subject_name)}</td>
                    <td class="exam-info-label">Max Marks:</td>
                    <td>{total_marks}</td>
                </tr>
            </table>
            
            <div class="instructions">
                <strong>NOTE: Answer One Full Question from each Part</strong><br>
                1. Answer all questions.<br>
                2. All questions carry equal marks unless specified.<br>
                3. Write clearly and legibly.<br>
                4. Use diagrams wherever necessary.
            </div>
        """
        
        question_number = 1
        
        # Part A - Easy Questions
        if selected_questions['Easy']:
            html += '<div class="section-header">PART A - (Answer all questions)</div>'
            for question in selected_questions['Easy']:
                processed_content = self._process_question_content(question.question_text)
                html += f'''
                <div class="question no-break">
                    <div class="question-header">
                        <span class="question-number">{question_number}.</span>
                        <span class="question-marks">({question.marks} marks)</span>
                    </div>
                    <div class="question-content">{processed_content}</div>
                </div>
                '''
                question_number += 1
        
        # Part B - Moderate Questions
        if selected_questions['Moderate']:
            html += '<div class="section-header">PART B - (Answer all questions)</div>'
            for question in selected_questions['Moderate']:
                processed_content = self._process_question_content(question.question_text)
                html += f'''
                <div class="question no-break">
                    <div class="question-header">
                        <span class="question-number">{question_number}.</span>
                        <span class="question-marks">({question.marks} marks)</span>
                    </div>
                    <div class="question-content">{processed_content}</div>
                </div>
                '''
                question_number += 1
        
        # Part C - Hard Questions
        if selected_questions['Hard']:
            html += '<div class="section-header">PART C - (Answer all questions)</div>'
            for question in selected_questions['Hard']:
                processed_content = self._process_question_content(question.question_text)
                html += f'''
                <div class="question no-break">
                    <div class="question-header">
                        <span class="question-number">{question_number}.</span>
                        <span class="question-marks">({question.marks} marks)</span>
                    </div>
                    <div class="question-content">{processed_content}</div>
                </div>
                '''
                question_number += 1
        
        html += """
        </body>
        </html>
        """
        
        return html
    
    def _process_question_content(self, html_content: str) -> str:
        """
        Enhanced processing of question content to ensure proper formatting in PDF.
        """
        if not html_content:
            return ""
        
        # Clean up the HTML content
        processed = html_content.strip()
        
        # Fix malformed HTML tags
        processed = self._fix_html_tags(processed)
        
        # Process base64 images
        processed = self._process_images(processed)
        
        # Process tables
        processed = self._process_tables(processed)
        
        # Process LaTeX equations
        processed = self._process_latex_equations(processed)
        
        # Clean up whitespace and formatting
        processed = self._clean_html_formatting(processed)
        
        return processed
    
    def _fix_html_tags(self, html_content: str) -> str:
        """Fix common HTML tag issues."""
        # Ensure proper img tag closure
        html_content = re.sub(r'<img([^>]*?)(?<!/)>', r'<img\1/>', html_content)
        
        # Fix unclosed tags
        html_content = re.sub(r'<br(?!\s*/)>', '<br/>', html_content)
        
        # Remove empty paragraphs
        html_content = re.sub(r'<p>\s*</p>', '', html_content)
        
        return html_content
    
    def _process_images(self, html_content: str) -> str:
        """Process and validate base64 images."""
        def fix_base64_image(match):
            img_attrs_before = match.group(1)
            img_format = match.group(2)
            base64_data = match.group(3)
            img_attrs_after = match.group(4)
            
            # Clean base64 data (remove any whitespace/newlines)
            clean_base64 = re.sub(r'\s+', '', base64_data)
            
            # Validate base64 format
            try:
                base64.b64decode(clean_base64, validate=True)
                return f'<img{img_attrs_before}src="data:image/{img_format};base64,{clean_base64}"{img_attrs_after}/>'
            except Exception:
                # If base64 is invalid, return a placeholder
                return '<p><em>[Invalid image data]</em></p>'
        
        # Process base64 images
        processed = re.sub(
            r'<img([^>]*?)src="data:image/([^;]+);base64,([^"]+)"([^>]*?)/?>', 
            fix_base64_image, 
            html_content
        )
        
        # Process local image paths (if any)
        processed = re.sub(
            r'<img([^>]*?)src="(/static/images/[^"]+)"([^>]*?)/?>', 
            r'<img\1src="\2"\3/>', 
            processed
        )
        
        return processed
    
    def _process_tables(self, html_content: str) -> str:
        """Enhance table formatting for better PDF rendering."""
        # Add proper table styling if not present
        def enhance_table(match):
            table_content = match.group(1)
            
            # Add border styling to table if not present
            if 'style=' not in table_content and 'border' not in table_content:
                table_content = table_content.replace('<table', '<table style="border-collapse: collapse; width: 100%; border: 2px solid #000;"')
            
            # Enhance td and th elements
            table_content = re.sub(
                r'<td(?![^>]*style=)([^>]*)>', 
                r'<td style="border: 1px solid #000; padding: 8px 12px; vertical-align: top;"\1>', 
                table_content
            )
            
            table_content = re.sub(
                r'<th(?![^>]*style=)([^>]*)>', 
                r'<th style="border: 1px solid #000; background-color: #f5f5f5; padding: 8px 12px; font-weight: bold; vertical-align: top;"\1>', 
                table_content
            )
            
            return f'<table{table_content}</table>'
        
        # Process tables
        processed = re.sub(r'<table([^>]*?)>(.*?)</table>', enhance_table, html_content, flags=re.DOTALL)
        
        return processed
    
    def _process_latex_equations(self, html_content: str) -> str:
        """Process LaTeX equations and convert them for PDF rendering."""
        try:
            # Process LaTeX nodes with data-type="latex"
            def process_latex_node(match):
                full_match = match.group(0)
                
                # Extract latex and display attributes
                latex_match = re.search(r'data-latex="([^"]*)"', full_match)
                display_match = re.search(r'data-display="([^"]*)"', full_match)
                
                if latex_match:
                    latex = latex_match.group(1)
                    is_display = display_match and display_match.group(1).lower() == 'true'
                    
                    # Convert LaTeX to rendered format
                    return self._render_latex_equation(latex, is_display)
                
                return full_match
            
            # Process span elements with data-type="latex"
            processed = re.sub(
                r'<span[^>]*data-type="latex"[^>]*>.*?</span>',
                process_latex_node,
                html_content,
                flags=re.DOTALL
            )
            
            return processed
            
        except Exception as e:
            # If LaTeX processing fails, return original content
            return html_content
    
    def _render_latex_equation(self, latex: str, is_display: bool = False) -> str:
        """Render LaTeX equation for PDF output."""
        try:
            if WEASYPRINT_AVAILABLE:
                # For WeasyPrint, convert LaTeX to Unicode/HTML
                rendered = self._latex_to_unicode(latex)
                
                if is_display:
                    return f'<div class="math-display" style="text-align: center; margin: 15px 0; font-style: italic; font-size: 14pt;">{rendered}</div>'
                else:
                    return f'<span class="math-inline" style="font-style: italic;">{rendered}</span>'
            else:
                # For ReportLab fallback, convert to simple text
                simplified = self._simplify_latex(latex)
                
                if is_display:
                    return f'<div style="text-align: center; margin: 10px 0; font-style: italic; font-weight: bold;">{simplified}</div>'
                else:
                    return f'<span style="font-style: italic;">{simplified}</span>'
                    
        except Exception as e:
            # Fallback to raw LaTeX with formatting
            return f'<span style="font-family: monospace; background-color: #f0f0f0; padding: 2px 4px; border-radius: 2px;">{latex}</span>'
    
    def _latex_to_unicode(self, latex: str) -> str:
        """Convert common LaTeX symbols to Unicode equivalents."""
        # Common LaTeX to Unicode mappings
        replacements = {
            # Greek letters (lowercase)
            r'\\alpha': 'α', r'\\beta': 'β', r'\\gamma': 'γ', r'\\delta': 'δ',
            r'\\epsilon': 'ε', r'\\zeta': 'ζ', r'\\eta': 'η', r'\\theta': 'θ',
            r'\\iota': 'ι', r'\\kappa': 'κ', r'\\lambda': 'λ', r'\\mu': 'μ',
            r'\\nu': 'ν', r'\\xi': 'ξ', r'\\pi': 'π', r'\\rho': 'ρ',
            r'\\sigma': 'σ', r'\\tau': 'τ', r'\\upsilon': 'υ', r'\\phi': 'φ',
            r'\\chi': 'χ', r'\\psi': 'ψ', r'\\omega': 'ω',
            
            # Greek letters (uppercase)
            r'\\Alpha': 'Α', r'\\Beta': 'Β', r'\\Gamma': 'Γ', r'\\Delta': 'Δ',
            r'\\Epsilon': 'Ε', r'\\Zeta': 'Ζ', r'\\Eta': 'Η', r'\\Theta': 'Θ',
            r'\\Iota': 'Ι', r'\\Kappa': 'Κ', r'\\Lambda': 'Λ', r'\\Mu': 'Μ',
            r'\\Nu': 'Ν', r'\\Xi': 'Ξ', r'\\Pi': 'Π', r'\\Rho': 'Ρ',
            r'\\Sigma': 'Σ', r'\\Tau': 'Τ', r'\\Upsilon': 'Υ', r'\\Phi': 'Φ',
            r'\\Chi': 'Χ', r'\\Psi': 'Ψ', r'\\Omega': 'Ω',
            
            # Mathematical operators
            r'\\sum': '∑', r'\\prod': '∏', r'\\int': '∫', r'\\oint': '∮',
            r'\\infty': '∞', r'\\partial': '∂', r'\\nabla': '∇',
            r'\\pm': '±', r'\\mp': '∓', r'\\times': '×', r'\\div': '÷',
            r'\\cdot': '⋅', r'\\bullet': '•',
            
            # Comparison operators
            r'\\leq': '≤', r'\\geq': '≥', r'\\neq': '≠', r'\\approx': '≈',
            r'\\equiv': '≡', r'\\propto': '∝', r'\\sim': '∼', r'\\simeq': '≃',
            
            # Set theory
            r'\\in': '∈', r'\\notin': '∉', r'\\subset': '⊂', r'\\supset': '⊃',
            r'\\subseteq': '⊆', r'\\supseteq': '⊇', r'\\cup': '∪', r'\\cap': '∩',
            r'\\emptyset': '∅', r'\\varnothing': '∅',
            
            # Arrows
            r'\\rightarrow': '→', r'\\leftarrow': '←', r'\\leftrightarrow': '↔',
            r'\\Rightarrow': '⇒', r'\\Leftarrow': '⇐', r'\\Leftrightarrow': '⇔',
            r'\\uparrow': '↑', r'\\downarrow': '↓', r'\\updownarrow': '↕',
            
            # Other symbols
            r'\\forall': '∀', r'\\exists': '∃', r'\\nexists': '∄',
            r'\\therefore': '∴', r'\\because': '∵', r'\\angle': '∠',
            r'\\perp': '⊥', r'\\parallel': '∥', r'\\degree': '°',
        }
        
        result = latex
        for latex_cmd, unicode_char in replacements.items():
            result = re.sub(latex_cmd, unicode_char, result)
        
        # Handle fractions
        result = re.sub(r'\\frac\{([^}]+)\}\{([^}]+)\}', r'(\1)/(\2)', result)
        
        # Handle superscripts and subscripts (simplified)
        result = re.sub(r'\^(\w+)', r'^\1', result)
        result = re.sub(r'_(\w+)', r'_\1', result)
        result = re.sub(r'\^(\{[^}]+\})', lambda m: '^' + m.group(1)[1:-1], result)
        result = re.sub(r'_(\{[^}]+\})', lambda m: '_' + m.group(1)[1:-1], result)
        
        # Handle square roots
        result = re.sub(r'\\sqrt\{([^}]+)\}', r'√(\1)', result)
        
        # Handle common functions
        result = re.sub(r'\\sin', 'sin', result)
        result = re.sub(r'\\cos', 'cos', result)
        result = re.sub(r'\\tan', 'tan', result)
        result = re.sub(r'\\log', 'log', result)
        result = re.sub(r'\\ln', 'ln', result)
        result = re.sub(r'\\exp', 'exp', result)
        
        # Clean up remaining backslashes and braces
        result = re.sub(r'\\([a-zA-Z]+)', r'\1', result)
        result = re.sub(r'[{}]', '', result)
        
        return result
    
    def _simplify_latex(self, latex: str) -> str:
        """Simplify LaTeX for text-only rendering."""
        # Remove LaTeX commands and convert to readable text
        simplified = latex
        
        # Convert fractions
        simplified = re.sub(r'\\frac\{([^}]+)\}\{([^}]+)\}', r'(\1)/(\2)', simplified)
        
        # Convert common symbols to text
        simplified = re.sub(r'\\sum', 'SUM', simplified)
        simplified = re.sub(r'\\int', 'INTEGRAL', simplified)
        simplified = re.sub(r'\\prod', 'PRODUCT', simplified)
        simplified = re.sub(r'\\alpha', 'alpha', simplified)
        simplified = re.sub(r'\\beta', 'beta', simplified)
        simplified = re.sub(r'\\gamma', 'gamma', simplified)
        simplified = re.sub(r'\\delta', 'delta', simplified)
        simplified = re.sub(r'\\pi', 'pi', simplified)
        simplified = re.sub(r'\\theta', 'theta', simplified)
        simplified = re.sub(r'\\lambda', 'lambda', simplified)
        simplified = re.sub(r'\\mu', 'mu', simplified)
        simplified = re.sub(r'\\sigma', 'sigma', simplified)
        simplified = re.sub(r'\\omega', 'omega', simplified)
        simplified = re.sub(r'\\infty', 'infinity', simplified)
        
        # Handle superscripts and subscripts
        simplified = re.sub(r'\^(\w+)', r'^(\1)', simplified)
        simplified = re.sub(r'_(\w+)', r'_(\1)', simplified)
        
        # Handle square roots
        simplified = re.sub(r'\\sqrt\{([^}]+)\}', r'sqrt(\1)', simplified)
        
        # Remove remaining LaTeX commands
        simplified = re.sub(r'\\[a-zA-Z]+', '', simplified)
        simplified = re.sub(r'[{}]', '', simplified)
        
        return simplified.strip()
    
    def _clean_html_formatting(self, html_content: str) -> str:
        """Clean up HTML formatting issues."""
        # Remove excessive whitespace
        html_content = re.sub(r'\s+', ' ', html_content)
        
        # Fix spacing around tags
        html_content = re.sub(r'>\s+<', '><', html_content)
        
        # Ensure proper paragraph spacing
        html_content = re.sub(r'</p>\s*<p>', '</p><p>', html_content)
        
        # Clean up list formatting
        html_content = re.sub(r'</li>\s*<li>', '</li><li>', html_content)
        
        return html_content.strip()
    
    def _generate_basic_pdf(self, selected_questions: Dict[str, List], 
                           subject_name: str, total_marks: int, filepath: str):
        """
        Enhanced fallback PDF generation using ReportLab with image and table support.
        """
        doc = SimpleDocTemplate(filepath, pagesize=A4, topMargin=1*inch, bottomMargin=1*inch)
        styles = getSampleStyleSheet()
        
        # Create custom styles
        styles.add(ParagraphStyle(
            name='QuestionNumber',
            parent=styles['Normal'],
            fontSize=12,
            fontName='Helvetica-Bold',
            spaceAfter=6
        ))
        
        styles.add(ParagraphStyle(
            name='QuestionContent',
            parent=styles['Normal'],
            fontSize=11,
            leftIndent=20,
            spaceAfter=12
        ))
        
        story = []
        
        # Professional College Header
        self._add_professional_header(story, styles, subject_name, total_marks)
        
        # Instructions
        instructions = """
        <b>NOTE: Answer One Full Question from each Part</b><br/>
        1. Answer all questions.<br/>
        2. All questions carry equal marks unless specified.<br/>
        3. Write clearly and legibly.<br/>
        4. Use diagrams wherever necessary.
        """
        story.append(Paragraph(instructions, styles['Normal']))
        story.append(Spacer(1, 20))
        
        question_number = 1
        
        # Add questions by sections
        for difficulty in ['Easy', 'Moderate', 'Hard']:
            if selected_questions[difficulty]:
                part_letter = chr(65 + ['Easy', 'Moderate', 'Hard'].index(difficulty))
                story.append(Paragraph(f"PART {part_letter} - (Answer all questions)", styles['Heading2']))
                story.append(Spacer(1, 10))
                
                for question in selected_questions[difficulty]:
                    # Add question number and marks
                    q_header = f"{question_number}. ({question.marks} marks)"
                    story.append(Paragraph(q_header, styles['QuestionNumber']))
                    
                    # Process question content
                    content_elements = self._parse_html_for_reportlab(question.question_text, styles)
                    story.extend(content_elements)
                    
                    story.append(Spacer(1, 15))
                    question_number += 1
                
                story.append(Spacer(1, 20))
        
        doc.build(story)
    
    def _add_professional_header(self, story, styles, subject_name: str, total_marks: int):
        """Add professional college header to ReportLab PDF."""
        
        # Add custom styles for header
        styles.add(ParagraphStyle(
            name='CollegeName',
            parent=styles['Normal'],
            fontSize=14,
            fontName='Helvetica-Bold',
            alignment=TA_CENTER,
            spaceAfter=3
        ))
        
        styles.add(ParagraphStyle(
            name='CollegeLocation',
            parent=styles['Normal'],
            fontSize=10,
            alignment=TA_CENTER,
            spaceAfter=5
        ))
        
        styles.add(ParagraphStyle(
            name='PaperTitle',
            parent=styles['Normal'],
            fontSize=12,
            fontName='Helvetica-Bold',
            alignment=TA_CENTER,
            spaceAfter=15
        ))
        
        # Create header table with logo and college info
        header_data = []
        
        # Check if logo exists
        logo_path = "Logo.png"
        if os.path.exists(logo_path):
            try:
                logo = RLImage(logo_path, width=60, height=60)
                college_info = [
                    Paragraph("SRI VENKATESHWARA COLLEGE OF ENGINEERING (AUTONOMOUS)", styles['CollegeName']),
                    Paragraph("Bengaluru – 562157", styles['CollegeLocation']),
                    Paragraph("<u>INTERNAL ASSESSMENT TEST QUESTION PAPER</u>", styles['PaperTitle'])
                ]
                header_data = [[logo, college_info]]
            except Exception:
                # If logo fails to load, use text only
                header_data = [["", [
                    Paragraph("SRI VENKATESHWARA COLLEGE OF ENGINEERING (AUTONOMOUS)", styles['CollegeName']),
                    Paragraph("Bengaluru – 562157", styles['CollegeLocation']),
                    Paragraph("<u>INTERNAL ASSESSMENT TEST QUESTION PAPER</u>", styles['PaperTitle'])
                ]]]
        else:
            # No logo, center the text
            story.append(Paragraph("SRI VENKATESHWARA COLLEGE OF ENGINEERING (AUTONOMOUS)", styles['CollegeName']))
            story.append(Paragraph("Bengaluru – 562157", styles['CollegeLocation']))
            story.append(Paragraph("<u>INTERNAL ASSESSMENT TEST QUESTION PAPER</u>", styles['PaperTitle']))
        
        if header_data:
            header_table = Table(header_data, colWidths=[80, 450])
            header_table.setStyle(TableStyle([
                ('ALIGN', (0, 0), (0, 0), 'LEFT'),
                ('ALIGN', (1, 0), (1, 0), 'CENTER'),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('LEFTPADDING', (0, 0), (-1, -1), 0),
                ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                ('TOPPADDING', (0, 0), (-1, -1), 0),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
            ]))
            story.append(header_table)
        
        # Add border line
        story.append(Spacer(1, 10))
        border_table = Table([[""]], colWidths=[530])
        border_table.setStyle(TableStyle([
            ('LINEBELOW', (0, 0), (-1, -1), 1, colors.black),
        ]))
        story.append(border_table)
        story.append(Spacer(1, 15))
        
        # Exam information table
        exam_info_data = [
            ["Programme:", "UG CSE (Data Science)", "Format No.:", "ACD 50"],
            ["Semester:", "VII", "Date:", datetime.now().strftime('%d/%m/%Y')],
            ["Section:", "A", "Rev. No.:", "01"],
            ["Test:", "IA TEST-1", "Page:", "1 of 2"],
            ["Term:", "Aug-2025 to Dec-2025", "Duration:", "90 mins"],
            ["Subject:", subject_name, "Max Marks:", str(total_marks)]
        ]
        
        exam_info_table = Table(exam_info_data, colWidths=[80, 135, 80, 135])
        exam_info_table.setStyle(TableStyle([
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),  # First column bold
            ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),  # Third column bold
            ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
            ('BACKGROUND', (2, 0), (2, -1), colors.lightgrey),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ]))
        
        story.append(exam_info_table)
        story.append(Spacer(1, 20))
    
    def _parse_html_for_reportlab(self, html_content: str, styles) -> List:
        """
        Parse HTML content and convert to ReportLab elements with image and table support.
        """
        if not html_content:
            return [Paragraph("", styles['Normal'])]
        
        elements = []
        parser = ReportLabHTMLParser(styles)
        
        try:
            parser.feed(html_content)
            elements = parser.get_elements()
        except Exception as e:
            # Fallback to simple text extraction
            clean_text = self._strip_html(html_content)
            elements = [Paragraph(clean_text, styles['QuestionContent'])]
        
        return elements if elements else [Paragraph("", styles['Normal'])]
    
    def _strip_html(self, html_text: str) -> str:
        """Strip HTML tags for basic PDF generation."""
        if not html_text:
            return ""
        
        # Remove HTML tags but preserve content
        clean = re.compile('<.*?>')
        text = re.sub(clean, '', html_text)
        
        # Clean up whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Decode HTML entities
        text = html.unescape(text)
        
        return text.strip()


class ReportLabHTMLParser(HTMLParser):
    """Custom HTML parser for converting HTML to ReportLab elements."""
    
    def __init__(self, styles):
        super().__init__()
        self.styles = styles
        self.elements = []
        self.current_text = ""
        self.current_tags = []
        self.table_data = []
        self.current_row = []
        self.in_table = False
        self.in_list = False
        self.list_items = []
        self.list_type = None

    def handle_starttag(self, tag, attrs):
        if tag == 'table':
            self.in_table = True
            self.table_data = []
            self.current_row = []
            self.current_text = ""
        elif tag == 'tr' and self.in_table:
            if hasattr(self, 'current_row') and self.current_row:
                self.table_data.append(self.current_row)
            self.current_row = []
        elif tag in ['td', 'th'] and self.in_table:
            # Save any pending text content before starting a new cell
            if hasattr(self, 'current_cell_text'):
                self.current_text = self.current_cell_text
                self._flush_text()
            self.current_cell_text = ""
            self.cell_tags = []
        elif tag in ['ul', 'ol']:
            self.in_list = True
            self.list_type = tag
            self.list_items = []
        elif tag == 'li' and self.in_list:
            self.current_text = ""
        elif tag == 'img':
            self._handle_image(attrs)
        elif tag == 'span' and any(attr[0] == 'data-type' and attr[1] == 'latex' for attr in attrs):
            self._handle_latex(attrs)
        elif tag in ['p', 'div']:
            self._flush_text()
        elif tag in ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']:
            self._flush_text()
            self.current_tags.append(tag)
        elif tag in ['strong', 'b', 'em', 'i', 'u']:
            if self.in_table and hasattr(self, 'current_cell_text'):
                self.cell_tags.append(tag)
                self.current_cell_text += f'<{tag}>'
            else:
                self.current_tags.append(tag)
        elif tag == 'br':
            if self.in_table and hasattr(self, 'current_cell_text'):
                self.current_cell_text += '<br/>'
            else:
                self.current_text += '<br/>'

    def handle_endtag(self, tag):
        if tag == 'table':
            # Add the last row if it exists
            if hasattr(self, 'current_row') and self.current_row:
                self.table_data.append(self.current_row)
            self.in_table = False
            self._create_table()
            # Clean up table-related attributes
            if hasattr(self, 'current_row'):
                del self.current_row
            if hasattr(self, 'current_cell_text'):
                del self.current_cell_text
        elif tag == 'tr' and self.in_table and hasattr(self, 'current_row'):
            # Add the current row to table data
            if self.current_row:
                self.table_data.append(self.current_row)
                self.current_row = []
        elif tag in ['td', 'th'] and self.in_table and hasattr(self, 'current_cell_text'):
            # Process any remaining tags and add the cell content to the row
            if hasattr(self, 'cell_tags'):
                # Close any open tags in reverse order
                for t in reversed(self.cell_tags):
                    self.current_cell_text += f'</{t}>'
                del self.cell_tags

            # Add the cell content to the current row
            cell_content = self.current_cell_text.strip()
            if not cell_content:
                cell_content = ' '  # Ensure empty cells are preserved
            self.current_row.append(cell_content)
            del self.current_cell_text
        elif tag in ['ul', 'ol']:
            self.in_list = False
            self._create_list()
        elif tag == 'li' and self.in_list:
            self.list_items.append(self.current_text.strip())
            self.current_text = ""
        elif tag in ['p', 'div']:
            self._flush_text()
        elif tag in ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']:
            self._flush_text_with_style(tag)
            if tag in self.current_tags:
                self.current_tags.remove(tag)
        elif tag in ['strong', 'b', 'em', 'i', 'u']:
            if self.in_table and hasattr(self, 'cell_tags') and tag in self.cell_tags:
                self.current_cell_text += f'</{tag}>'
                self.cell_tags.remove(tag)
            elif tag in self.current_tags:
                self.current_tags.remove(tag)

    def handle_data(self, data):
        if not data.strip():
            return

        if self.in_table and hasattr(self, 'current_cell_text'):
            # Handle text within table cells
            if hasattr(self, 'cell_tags') and self.cell_tags:
                # Apply any open cell tags to the text
                formatted_data = data
                for tag in self.cell_tags:
                    if tag in ['strong', 'b', 'em', 'i', 'u']:
                        formatted_data = f'<{tag}>{formatted_data}</{tag}>'
                self.current_cell_text += formatted_data
            else:
                self.current_cell_text += data
        else:
            # Handle regular text content
            formatted_data = self._format_text(data)
            self.current_text += formatted_data

    def _format_text(self, text):
        """Apply formatting based on current tags."""
        if not text.strip():
            return text

        formatted = text

        for tag in self.current_tags:
            if tag in ['strong', 'b']:
                formatted = f"<b>{formatted}</b>"
            elif tag in ['em', 'i']:
                formatted = f"<i>{formatted}</i>"
            elif tag == 'u':
                formatted = f"<u>{formatted}</u>"

        return formatted

    def _flush_text(self):
        """Flush current text as a paragraph."""
        if self.current_text.strip():
            self.elements.append(Paragraph(self.current_text.strip(), self.styles['QuestionContent']))
            self.current_text = ""

    def _flush_text_with_style(self, heading_tag):
        """Flush text with heading style."""
        if self.current_text.strip():
            style_name = 'Heading2' if heading_tag in ['h1', 'h2'] else 'Heading3'
            self.elements.append(Paragraph(self.current_text.strip(), self.styles[style_name]))
            self.current_text = ""

    def _handle_image(self, attrs):
        """Handle image elements."""
        src = None
        for attr_name, attr_value in attrs:
            if attr_name == 'src':
                src = attr_value
                break

        if src:
            try:
                if src.startswith('data:image/'):
                    # Handle base64 images
                    self._add_base64_image(src)
                else:
                    # Handle file path images
                    self._add_file_image(src)
            except Exception as e:
                # Add placeholder text if image fails
                self.elements.append(Paragraph("<i>[Image could not be loaded]</i>", self.styles['Normal']))

    def _add_base64_image(self, src):
        """Add base64 encoded image."""
        try:
            # Extract base64 data
            header, data = src.split(',', 1)
            image_data = base64.b64decode(data)

            # Create image from bytes
            img_buffer = io.BytesIO(image_data)
            img = RLImage(img_buffer, width=2.5*inch, height=2*inch)
            img.hAlign = 'LEFT'

            self.elements.append(img)
            self.elements.append(Spacer(1, 10))
        except Exception as e:
            self.elements.append(Paragraph("<i>[Invalid base64 image]</i>", self.styles['Normal']))

    def _add_file_image(self, src):
        """Add image from file path."""
        try:
            if os.path.exists(src):
                img = RLImage(src, width=2.5*inch, height=2*inch)
                img.hAlign = 'LEFT'
                self.elements.append(img)
                self.elements.append(Spacer(1, 10))
            else:
                self.elements.append(Paragraph(f"<i>[Image not found: {src}]</i>", self.styles['Normal']))
        except Exception as e:
            self.elements.append(Paragraph(f"<i>[Error loading image: {src}]</i>", self.styles['Normal']))

    def _create_table(self):
        """Create a ReportLab table from collected data with proper column sizing."""
        if not self.table_data:
            return

        try:
            # Calculate column widths - distribute evenly across 450 points
            num_columns = len(self.table_data[0]) if self.table_data else 1
            col_width = 450 / num_columns
            col_widths = [col_width] * num_columns

            # Convert table data to Paragraph objects to handle HTML formatting
            formatted_data = []
            for row in self.table_data:
                formatted_row = []
                for cell in row:
                    # Handle both string and list types in cells
                    if isinstance(cell, list):
                        cell_content = "".join(str(item) for item in cell if item)
                    else:
                        cell_content = str(cell) if cell is not None else ""

                    # Create a Paragraph to handle HTML formatting within cells
                    if cell_content.strip():
                        p = Paragraph(cell_content, self.styles['Normal'])
                    else:
                        p = Paragraph("&nbsp;", self.styles['Normal'])  # Non-breaking space for empty cells
                    formatted_row.append(p)
                formatted_data.append(formatted_row)

            # Create table with fixed column widths
            table = Table(formatted_data, colWidths=col_widths)

            # Apply enhanced table style
            table_style = TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey),  # Header background
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.black),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),             # Center align all cells
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),            # Middle vertical align
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),  # Header font
                ('FONTSIZE', (0, 0), (-1, -1), 10),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
                ('TOPPADDING', (0, 0), (-1, -1), 8),
                ('LEFTPADDING', (0, 0), (-1, -1), 6),
                ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),      # Grid lines
                ('BOX', (0, 0), (-1, -1), 1, colors.black),       # Outer border
                ('INNERGRID', (0, 0), (-1, -1), 1, colors.black), # Inner grid lines
            ])

            # Apply header style to the first row
            if self.table_data:
                table_style.add('FONTWEIGHT', (0, 0), (-1, 0), 'BOLD')
                table_style.add('BACKGROUND', (0, 0), (-1, 0), colors.lightgrey)

            table.setStyle(table_style)
            self.elements.append(table)
            self.elements.append(Spacer(1, 10))

        except Exception as e:
            # Fallback to simple text representation
            table_text = "\n".join([" | ".join(str(cell) for cell in row) for row in self.table_data])
            self.elements.append(Paragraph(f"<pre>{table_text}</pre>", self.styles['Normal']))

        self.table_data = []

    def _create_list(self):
        """Create a formatted list."""
        if not self.list_items:
            return

        
        list_text = ""
        for i, item in enumerate(self.list_items):
            if self.list_type == 'ol':
                list_text += f"{i+1}. {item}<br/>"
            else:
                list_text += f"• {item}<br/>"
        
        self.elements.append(Paragraph(list_text, self.styles['QuestionContent']))
        self.elements.append(Spacer(1, 5))
        self.list_items = []
    
    def _handle_latex(self, attrs):
        """Handle LaTeX equation elements."""
        latex = None
        display = False
        
        for attr_name, attr_value in attrs:
            if attr_name == 'data-latex':
                latex = attr_value
            elif attr_name == 'data-display':
                display = attr_value.lower() == 'true'
        
        if latex:
            # Simplify LaTeX for ReportLab
            simplified = self._simplify_latex_for_reportlab(latex)
            
            if display:
                # Block equation
                self.elements.append(Paragraph(f'<i><b>{simplified}</b></i>', self.styles['Normal']))
                self.elements.append(Spacer(1, 5))
            else:
                # Inline equation
                self.current_text += f'<i>{simplified}</i>'
    
    def _simplify_latex_for_reportlab(self, latex):
        """Simplify LaTeX for ReportLab rendering."""
        # Convert fractions
        simplified = re.sub(r'\\frac\{([^}]+)\}\{([^}]+)\}', r'(\1)/(\2)', latex)
        
        # Convert common symbols
        replacements = {
            r'\\sum': 'Σ', r'\\int': '∫', r'\\prod': 'Π',
            r'\\alpha': 'α', r'\\beta': 'β', r'\\gamma': 'γ', r'\\delta': 'δ',
            r'\\epsilon': 'ε', r'\\theta': 'θ', r'\\lambda': 'λ', r'\\mu': 'μ',
            r'\\pi': 'π', r'\\sigma': 'σ', r'\\omega': 'ω', r'\\phi': 'φ',
            r'\\infty': '∞', r'\\partial': '∂', r'\\pm': '±', r'\\times': '×',
            r'\\leq': '≤', r'\\geq': '≥', r'\\neq': '≠', r'\\approx': '≈',
            r'\\rightarrow': '→', r'\\leftarrow': '←', r'\\leftrightarrow': '↔'
        }
        
        for latex_cmd, unicode_char in replacements.items():
            simplified = re.sub(latex_cmd, unicode_char, simplified)
        
        # Handle superscripts and subscripts
        simplified = re.sub(r'\^(\w+)', r'^(\1)', simplified)
        simplified = re.sub(r'_(\w+)', r'_(\1)', simplified)
        simplified = re.sub(r'\^(\{[^}]+\})', lambda m: '^(' + m.group(1)[1:-1] + ')', simplified)
        simplified = re.sub(r'_(\{[^}]+\})', lambda m: '_(' + m.group(1)[1:-1] + ')', simplified)
        
        # Handle square roots
        simplified = re.sub(r'\\sqrt\{([^}]+)\}', r'√(\1)', simplified)
        
        # Clean up remaining LaTeX commands
        simplified = re.sub(r'\\[a-zA-Z]+', '', simplified)
        simplified = re.sub(r'[{}]', '', simplified)
        
        return simplified.strip()
    
    def get_elements(self):
        """Get all parsed elements."""
        # Flush any remaining text
        self._flush_text()
        return self.elements