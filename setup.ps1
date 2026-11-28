# ==============================================================================
# Decathlon Sports Retail Analytics - Automated Windows PowerShell Setup
# Usage: .\setup.ps1
# ==============================================================================

$ErrorActionPreference = "Stop"

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host " Decathlon Sports Retail Analytics - PowerShell Setup" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

$ProjectRoot = $PSScriptRoot
Set-Location $ProjectRoot

# 1. Check Python
Write-Host "[1/6] Checking Python installation..." -ForegroundColor Yellow
$PythonCmd = $null
if (Get-Command python -ErrorAction SilentlyContinue) {
    $PythonCmd = "python"
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $PythonCmd = "py -3"
} else {
    Write-Host "[ERROR] Python was not found in your PATH." -ForegroundColor Red
    Write-Host "Please download and install Python 3.11+ from https://www.python.org/downloads/"
    Write-Host "Make sure to check the box: 'Add python.exe to PATH' during installation."
    exit 1
}
& $PythonCmd --version
Write-Host "[OK] Python is available." -ForegroundColor Green
Write-Host ""

# 2. Check Node.js and npm
Write-Host "[2/6] Checking Node.js and npm..." -ForegroundColor Yellow
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js was not found in your PATH." -ForegroundColor Red
    Write-Host "Please download and install Node.js 20.9+ LTS (or 22 LTS) from https://nodejs.org/"
    exit 1
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] npm was not found in your PATH." -ForegroundColor Red
    exit 1
}
& node --version
& npm --version
Write-Host "[OK] Node.js and npm are available." -ForegroundColor Green
Write-Host ""

# 3. Virtual Environment (.venv)
Write-Host "[3/6] Configuring Python virtual environment (.venv)..." -ForegroundColor Yellow
$VenvPython = Join-Path $ProjectRoot ".venv\Scripts\python.exe"
$VenvActivate = Join-Path $ProjectRoot ".venv\Scripts\Activate.ps1"
if (-not (Test-Path $VenvPython)) {
    Write-Host "Creating fresh virtual environment at .venv..."
    & $PythonCmd -m venv .venv
}
Write-Host "[OK] Virtual environment ready." -ForegroundColor Green
Write-Host ""

# 4. Backend Dependencies
Write-Host "[4/6] Installing backend Python dependencies..." -ForegroundColor Yellow
& $VenvPython -m pip install --upgrade pip --quiet
& $VenvPython -m pip install -r (Join-Path $ProjectRoot "backend\requirements.txt")
Write-Host "[OK] Backend dependencies installed." -ForegroundColor Green
Write-Host ""

# 5. Environment & Database
Write-Host "[5/6] Verifying environment configuration and database..." -ForegroundColor Yellow
$EnvRoot = Join-Path $ProjectRoot ".env"
$EnvExample = Join-Path $ProjectRoot ".env.example"
if (-not (Test-Path $EnvRoot) -and (Test-Path $EnvExample)) {
    Copy-Item $EnvExample $EnvRoot
}
$FrontEnvLocal = Join-Path $ProjectRoot "frontend\.env.local"
$FrontEnvExample = Join-Path $ProjectRoot "frontend\.env.example"
if (-not (Test-Path $FrontEnvLocal) -and (Test-Path $FrontEnvExample)) {
    Copy-Item $FrontEnvExample $FrontEnvLocal
}

$DbPath = Join-Path $ProjectRoot "data\database\sports_retail.db"
if (-not (Test-Path $DbPath)) {
    Write-Host "SQLite database not found. Ingesting client Excel workbook into SQLite..."
    & $VenvPython (Join-Path $ProjectRoot "scripts\ingest_data.py")
} else {
    Write-Host "[OK] SQLite database already present." -ForegroundColor Green
}
Write-Host ""

# 6. Frontend Dependencies
Write-Host "[6/6] Installing frontend dependencies (npm install)..." -ForegroundColor Yellow
Set-Location (Join-Path $ProjectRoot "frontend")
& npm install
Set-Location $ProjectRoot
Write-Host "[OK] Frontend dependencies installed successfully." -ForegroundColor Green
Write-Host ""

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host " [SUCCESS] Decathlon Sports Retail Analytics is ready!" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To launch the system, execute:" -ForegroundColor White
Write-Host "    .\start.ps1   (or double click start.bat)" -ForegroundColor Yellow
Write-Host ""
