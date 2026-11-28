@echo off
setlocal enabledelayedexpansion

echo ======================================================================
echo  Decathlon Sports Retail Analytics - Automated Windows Setup
echo ======================================================================
echo.

cd /d "%~dp0"

:: 1. Check Python
echo [1/6] Checking Python installation...
where python >nul 2>&1
if %ERRORLEVEL% neq 0 (
    where py >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Python was not found in your PATH.
        echo Please download and install Python 3.11+ from https://www.python.org/downloads/
        echo Make sure to check the box: "Add python.exe to PATH" during installation.
        pause
        exit /b 1
    ) else (
        set PYTHON_CMD=py -3
    )
) else (
    set PYTHON_CMD=python
)
%PYTHON_CMD% --version
echo [OK] Python is available.
echo.

:: 2. Check Node.js and npm
echo [2/6] Checking Node.js and npm...
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js was not found in your PATH.
    echo Please download and install Node.js 20.9+ LTS (or 22 LTS) from https://nodejs.org/
    pause
    exit /b 1
)
where npm >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] npm was not found in your PATH.
    echo Please ensure npm is installed alongside Node.js.
    pause
    exit /b 1
)
node --version
npm --version
echo [OK] Node.js and npm are available.
echo.

:: 3. Setup Python Virtual Environment (.venv)
echo [3/6] Configuring Python virtual environment (.venv)...
if not exist ".venv\Scripts\activate.bat" (
    echo Creating fresh virtual environment at .venv...
    %PYTHON_CMD% -m venv .venv
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
)
call .venv\Scripts\activate.bat
echo [OK] Virtual environment activated.
echo.

:: 4. Install Backend Dependencies
echo [4/6] Installing backend Python dependencies...
python -m pip install --upgrade pip --quiet
pip install -r backend\requirements.txt
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Failed to install backend dependencies.
    pause
    exit /b 1
)
echo [OK] Backend dependencies installed successfully.
echo.

:: 5. Ensure Environment Files & SQLite Database
echo [5/6] Verifying environment configuration and database...
if not exist ".env" (
    echo Creating root .env from .env.example...
    copy .env.example .env >nul
)
if not exist "frontend\.env.local" (
    echo Creating frontend\.env.local from frontend\.env.example...
    copy frontend\.env.example frontend\.env.local >nul
)
if not exist "data\database\sports_retail.db" (
    echo SQLite database not found. Ingesting client Excel workbook into SQLite...
    python scripts\ingest_data.py
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Database ingestion failed.
        pause
        exit /b 1
    )
) else (
    echo [OK] SQLite database already present at data\database\sports_retail.db
)
echo.

:: 6. Install Frontend Dependencies
echo [6/6] Installing frontend dependencies (npm install)...
cd frontend
call npm install
if %ERRORLEVEL% neq 0 (
    echo [ERROR] npm install failed in frontend.
    cd ..
    pause
    exit /b 1
)
cd ..
echo [OK] Frontend dependencies installed successfully.
echo.

echo ======================================================================
echo  [SUCCESS] Decathlon Sports Retail Analytics is ready!
echo ======================================================================
echo.
echo To launch the system, execute:
echo     start.bat
echo.
echo Or manually start each component:
echo     Backend:  .venv\Scripts\activate ^&^& python -m uvicorn backend.app.main:app --port 8000 --reload
echo     Frontend: cd frontend ^&^& npm run dev
echo ======================================================================
pause
