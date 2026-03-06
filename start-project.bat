@echo off
setlocal EnableDelayedExpansion
title Civic Connect - Project Launcher
color 0A

echo.
echo ============================================
echo   Civic Connect - Project Launcher
echo ============================================
echo.

:: Get project root (directory where this .bat file is located)
set "PROJECT_ROOT=%~dp0"
set "PROJECT_ROOT=%PROJECT_ROOT:~0,-1%"
cd /d "%PROJECT_ROOT%"

:: ============================================
:: STEP 1: CHECK PREREQUISITES
:: ============================================
echo [1/4] Checking prerequisites...
echo.

:: Check Node.js
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo Recommended: LTS version
    echo.
    start https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v 2^>nul') do set NODE_VER=%%i
echo   [OK] Node.js: %NODE_VER%

:: Check npm
where npm >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] npm is not found. It should come with Node.js.
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm -v 2^>nul') do set NPM_VER=%%i
echo   [OK] npm: %NPM_VER%
echo.

:: ============================================
:: STEP 2: STOP EXISTING PROCESSES
:: ============================================
echo [2/4] Stopping existing processes on required ports...
echo.

call :KillPort 5000
call :KillPort 8080
call :KillPort 8081
call :KillPort 5173
goto :PortsCleared

:KillPort
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":%1" ^| findstr "LISTENING" 2^>nul') do (
    if not "%%a"=="" if not "%%a"=="0" (
        echo   Stopping process on port %1 ^(PID: %%a^)
        taskkill /PID %%a /F >nul 2>&1
    )
)
goto :eof

:PortsCleared

:: Brief pause to allow ports to be released
timeout /t 2 /nobreak >nul
echo   [OK] Ports cleared.
echo.

:: ============================================
:: STEP 3: INSTALL DEPENDENCIES (if needed)
:: ============================================
echo [3/4] Checking dependencies...
echo.

if not exist "frontend\node_modules" (
    echo   Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Frontend npm install failed.
        pause
        exit /b 1
    )
)

if not exist "backend\node_modules" (
    echo   Installing backend dependencies...
    cd backend
    call npm install
    cd ..
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Backend npm install failed.
        pause
        exit /b 1
    )
)

echo   [OK] Dependencies ready.
echo.

:: ============================================
:: STEP 4: START BACKEND AND FRONTEND
:: ============================================
echo [4/4] Starting servers...
echo.

:: Start backend in new window
echo   Starting backend server (port 5000)...
start "Civic Connect - Backend" cmd /k "cd /d ""%PROJECT_ROOT%\backend"" && npm run dev"

:: Wait for backend to initialize
echo   Waiting for backend to initialize...
timeout /t 5 /nobreak >nul

:: Start frontend in new window
echo   Starting frontend server...
start "Civic Connect - Frontend" cmd /k "cd /d ""%PROJECT_ROOT%\frontend"" && npm run dev"

echo.
echo ============================================
echo   Project started successfully!
echo ============================================
echo.
echo   Backend:  http://localhost:5000
echo   Frontend: http://localhost:8080 (or 8081 if 8080 is in use)
echo.
echo   Two terminal windows have been opened.
echo   Close those windows to stop the servers.
echo.
echo ============================================
echo.
timeout /t 5
exit /b 0
