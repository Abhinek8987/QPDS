@echo off
echo Setting up Question Paper Generator...

echo.
echo Installing Python dependencies...
cd backend
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo Error installing Python dependencies
    echo Trying to install without WeasyPrint...
    pip install Flask Flask-CORS Flask-SQLAlchemy spacy reportlab Pillow nltk scikit-learn html5lib
)

echo.
echo Testing WeasyPrint installation...
python -c "import weasyprint; print('WeasyPrint: OK')" 2>nul
if %errorlevel% neq 0 (
    echo.
    echo WARNING: WeasyPrint not installed properly.
    echo The app will work but PDFs will have basic formatting only.
    echo For advanced PDF features with images/tables, see INSTALLATION_GUIDE.md
    echo.
) else (
    echo.
    echo Testing PDF generation features...
    python validate_pdf_features.py
    echo.
    echo Testing professional header...
    python test_professional_header.py
    echo.
)

echo.
echo Installing Node.js dependencies...
cd ..\frontend
npm install
if %errorlevel% neq 0 (
    echo Error installing Node.js dependencies
    pause
    exit /b 1
)

echo.
echo Setup completed successfully!
echo.
echo To run the application:
echo 1. Run: start-backend.bat
echo 2. Run: start-frontend.bat  
echo 3. Open http://localhost:5173 in your browser
echo.
echo For troubleshooting, see INSTALLATION_GUIDE.md
echo.
pause