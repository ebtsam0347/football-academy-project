@echo off
echo ============================================
echo   Football Academy Management System Setup
echo ============================================
echo.

cd /d "%~dp0backend"

echo [1/4] Setting up Python virtual environment...
python -m venv venv
call venv\Scripts\activate

echo [2/4] Installing Python dependencies...
pip install -r requirements.txt

echo [3/4] Running Django migrations...
python manage.py makemigrations accounts
python manage.py makemigrations students
python manage.py makemigrations coaches
python manage.py makemigrations fees
python manage.py makemigrations slots
python manage.py makemigrations attendance
python manage.py makemigrations reports
python manage.py migrate

echo [4/4] Creating superuser (follow prompts)...
python manage.py createsuperuser

echo.
echo ============================================
echo   Backend setup complete!
echo   Run backend:  start_backend.bat
echo   Run frontend: start_frontend.bat
echo ============================================
pause
