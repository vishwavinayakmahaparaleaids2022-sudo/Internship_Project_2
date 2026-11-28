# ==============================================================================
# Decathlon Sports Retail Analytics - Launch Services via PowerShell
# Usage: .\start.ps1
# ==============================================================================

$ProjectRoot = $PSScriptRoot
Set-Location $ProjectRoot

$VenvPython = Join-Path $ProjectRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    Write-Host "[ERROR] Virtual environment (.venv) not found! Please run .\setup.ps1 first." -ForegroundColor Red
    exit 1
}

$NodeModules = Join-Path $ProjectRoot "frontend\node_modules"
if (-not (Test-Path $NodeModules)) {
    Write-Host "[ERROR] Frontend node_modules not found! Please run .\setup.ps1 first." -ForegroundColor Red
    exit 1
}

Write-Host "Starting FastAPI Backend..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$ProjectRoot'; & '$VenvPython' -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

Write-Host "Starting Next.js Frontend..." -ForegroundColor Cyan
$FrontendDir = Join-Path $ProjectRoot "frontend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$FrontendDir'; npm run dev"

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Green
Write-Host " Decathlon Sports Retail Analytics Started!" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Green
Write-Host " - Backend API:       http://127.0.0.1:8000" -ForegroundColor White
Write-Host " - Swagger UI Docs:   http://127.0.0.1:8000/docs" -ForegroundColor White
Write-Host " - ReDoc UI Docs:     http://127.0.0.1:8000/redoc" -ForegroundColor White
Write-Host " - Frontend Web App:  http://localhost:3000" -ForegroundColor White
Write-Host "======================================================================" -ForegroundColor Green
Write-Host "Two separate PowerShell windows are running the servers." -ForegroundColor Yellow
Write-Host "To stop the servers, close those windows or press Ctrl+C." -ForegroundColor Yellow
Write-Host ""
