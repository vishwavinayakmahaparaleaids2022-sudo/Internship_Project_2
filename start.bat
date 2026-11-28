@echo off
setlocal enabledelayedexpansion

echo ======================================================================
echo  Launching Decathlon Sports Retail Analytics & ML Platform
echo ======================================================================
echo.

cd /d "%~dp0"

:: Check virtual environment
if not exist ".venv\Scripts\activate.bat" (
    echo [ERROR] Python virtual environment (.venv) was not found!
    echo Please run setup.bat first to install all required dependencies.
    echo.
    pause
    exit /b 1
)

:: Check frontend dependencies
if not exist "frontend\node_modules" (
    echo [ERROR] Frontend dependencies (frontend\node_modules) were not found!
    echo Please run setup.bat first to install all required dependencies.
    echo.
    pause
    exit /b 1
)

:: Ensure .env.local exists
if not exist "frontend\.env.local" (
    copy frontend\.env.example frontend\.env.local >nul
)

echo Starting FastAPI Backend in a new window...
start "Decathlon Sports Retail - Backend API" cmd /k "title Decathlon Backend API && cd /d "%~dp0" && call .venv\Scripts\activate.bat && echo Starting Uvicorn on http://127.0.0.1:8000 ... && python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

echo Starting Next.js Frontend in a new window...
start "Decathlon Sports Retail - Frontend Web" cmd /k "title Decathlon Frontend Web && cd /d "%~dp0frontend" && echo Starting Next.js development server on http://localhost:3000 ... && npm run dev"

echo.
echo ======================================================================
echo  Services Started Successfully!
echo ======================================================================
echo.
echo  - Backend API:       http://127.0.0.1:8000
echo  - Swagger UI Docs:   http://127.0.0.1:8000/docs
echo  - ReDoc UI Docs:     http://127.0.0.1:8000/redoc
echo  - Frontend Web App:  http://localhost:3000
echo.
echo  Two separate terminal windows are now running the servers.
echo  To shut down: close those terminal windows or press Ctrl+C in each.
echo ======================================================================
echo.
