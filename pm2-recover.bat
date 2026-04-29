@echo off
echo ===== ProAI PM2 Recovery =====
echo.
echo This script resets the active PM2 pipe files and restarts the app stack.
echo Selected mode: %~1
echo.

set /p confirm="Continue with PM2 recovery? (Y/N): "
if /i not "%confirm%"=="Y" (
    echo Cancelled.
    pause
    exit /b 0
)

call "%~dp0pm2-env.bat" %*
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)

set "PM2_SERVICE_PRESENT=0"
sc query PM2 >nul 2>&1
if %ERRORLEVEL% EQU 0 set "PM2_SERVICE_PRESENT=1"
set "PM2_CAN_MANAGE_SERVICE=0"
if /I "%PM2_MODE%"=="shared" if "%PM2_SERVICE_PRESENT%"=="1" set "PM2_CAN_MANAGE_SERVICE=1"

echo Active PM2 mode: %PM2_MODE_LABEL% (%PM2_MODE%)
echo Active PM2 home: %PM2_HOME%
echo.

if "%PM2_CAN_MANAGE_SERVICE%"=="1" (
    net session >nul 2>&1
    if %ERRORLEVEL% NEQ 0 (
        echo ERROR: PM2 service is installed; rerun this script as Administrator from the intended PM2 owner account.
        pause
        exit /b 1
    )
)

echo.
echo [1/6] Stopping PM2 service if installed...
if "%PM2_CAN_MANAGE_SERVICE%"=="1" (
    net stop PM2 >nul 2>&1
    echo   PM2 service stop requested.
) else (
    echo   PM2 service stop not required for %PM2_MODE_LABEL% mode.
)

echo.
echo [2/6] Killing PM2 daemons and helper processes...
call "%PM2_CMD%" kill >nul 2>&1
taskkill /F /IM pm2.exe >nul 2>&1
if "%PM2_CAN_MANAGE_SERVICE%"=="1" taskkill /F /IM "PM2 Service.exe" >nul 2>&1
echo   PM2-related processes stopped.

echo.
echo [3/6] Clearing active PM2 state from %PM2_HOME%...
del /Q "%PM2_RPC_SOCK%" >nul 2>&1
del /Q "%PM2_PUB_SOCK%" >nul 2>&1
del /Q "%PM2_PID_FILE%" >nul 2>&1
echo   Active pipe and pid files removed.

echo.
echo [4/6] Resetting the alternate PM2 state view...
if /I "%PM2_MODE%"=="shared" (
    if exist "%PM2_LOCAL_RPC_SOCK%" del /Q "%PM2_LOCAL_RPC_SOCK%" >nul 2>&1
    if exist "%PM2_LOCAL_PUB_SOCK%" del /Q "%PM2_LOCAL_PUB_SOCK%" >nul 2>&1
    if exist "%PM2_LOCAL_PID_FILE%" del /Q "%PM2_LOCAL_PID_FILE%" >nul 2>&1
    echo   User-local PM2 pipe files removed to avoid mixed contexts.
) else (
    echo   Shared PM2 state left untouched while recovering user-local mode.
)

echo.
echo [5/6] Restarting managed processes from ecosystem.config.cjs...
cd /d "%PROJECT_ROOT%"
call "%PM2_CMD%" start "%PM2_ECOSYSTEM%"
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to start PM2 processes after recovery.
    pause
    exit /b 1
)

echo.
echo [6/6] Saving process list and verifying access...
call "%PM2_CMD%" save
call "%PM2_CMD%" ping >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: PM2 daemon is still not accessible from this session.
    echo If you need the Windows service, rerun pm2-service-reinstall.bat.
    pause
    exit /b 1
)

call "%PM2_CMD%" list
echo.
echo Recovery complete.
pause