@echo off
REM PM2 Verification Script - Comprehensive System Status Check
REM Use this to verify the backend is properly configured and running

call "%~dp0pm2-env.bat" %*
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)

cd /d "%PROJECT_ROOT%"

set "PM2_SERVICE_PRESENT=0"
sc query PM2 >nul 2>&1
if %ERRORLEVEL% EQU 0 set "PM2_SERVICE_PRESENT=1"

echo =====================================
echo ProAI Backend Verification Report
echo =====================================
echo.
echo [%date% %time%]
echo.
echo [Context]
echo   Project root: %PROJECT_ROOT%
echo   PM2 mode: %PM2_MODE_LABEL% (%PM2_MODE%)
echo   PM2_HOME: %PM2_HOME%
echo   PM2 CLI: %PM2_CMD%
echo   Service account: %PM2_SERVICE_ACCOUNT%
if "%PM2_SERVICE_PRESENT%"=="1" if /I not "%PM2_MODE%"=="shared" echo   [INFO] PM2 service is installed; rerun this script as: pm2-verify.bat shared
echo.

REM Check 1: PM2 Daemon Status
echo [1/7] Checking PM2 Daemon...
call "%PM2_CMD%" ping > nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] PM2 daemon is running
) else (
    echo   [FAIL] PM2 daemon is NOT running
    if exist "%PM2_RPC_SOCK%" echo   [INFO] Active PM2 pipe exists but is not accessible from this session
    echo   Run pm2-doctor.bat %PM2_MODE%, then pm2-recover.bat %PM2_MODE% if needed
    goto :end
)
echo.

REM Check 2: PM2 Process Status
echo [2/7] Checking PM2 Processes...
call "%PM2_CMD%" list
echo.

REM Check 3: Backend Process Specific Details
echo [3/7] Backend Process Details...
call "%PM2_CMD%" show proai-backend 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo   [FAIL] proai-backend process not found
) else (
    echo   [OK] proai-backend process exists
)
echo.

REM Check 4: Python Virtual Environment
echo [4/7] Checking Python Virtual Environment...
if exist "%PROJECT_ROOT%\api\venv\Scripts\python.exe" (
    echo   [OK] Python virtual environment found
    "%PROJECT_ROOT%\api\venv\Scripts\python.exe" --version
) else (
    echo   [FAIL] Python virtual environment NOT found at expected path
)
echo.

REM Check 5: Backend Health Endpoint
echo [5/7] Testing Backend Health Endpoint...
echo   Attempting to reach http://localhost:8000/api/financials/health
curl -s http://localhost:8000/api/financials/health 2>nul
if %ERRORLEVEL% EQU 0 (
    echo.
    echo   [OK] Backend is responding
) else (
    echo   [FAIL] Backend is NOT responding (curl failed)
)
echo.

REM Check 6: PM2 State Files
echo [6/7] Checking PM2 State Files...
if exist "%PM2_RPC_SOCK%" (
    echo   [OK] Active rpc.sock found at %PM2_RPC_SOCK%
) else (
    echo   [INFO] Active rpc.sock not present
)
if exist "%PM2_PUB_SOCK%" (
    echo   [OK] Active pub.sock found at %PM2_PUB_SOCK%
) else (
    echo   [INFO] Active pub.sock not present
)
if exist "%PM2_PID_FILE%" (
    echo   [OK] Active pm2.pid found at %PM2_PID_FILE%
) else (
    echo   [INFO] Active pm2.pid not present
)
echo.

REM Check 7: Recent PM2 Logs
echo [7/7] Recent Backend Logs (last 15 lines)...
echo =====================================
call "%PM2_CMD%" logs proai-backend --lines 15 --nostream 2>nul
echo.

:end
echo =====================================
echo Verification Complete
echo =====================================
echo.
echo If backend is not running, try:
echo   1. pm2-start.bat %PM2_MODE%     (Start processes)
echo   2. pm2-restart.bat %PM2_MODE%   (Restart processes)
echo   3. pm2-doctor.bat %PM2_MODE%    (Diagnose PM2 pipe access)
echo   4. pm2-recover.bat %PM2_MODE%   (Reset active PM2 state)
echo.
echo Startup log location: %PROJECT_ROOT%\pm2-startup.log
echo.
pause