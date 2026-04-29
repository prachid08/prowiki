@echo off
echo ===== PM2 Windows Service Setup (ProAI) =====
echo.

net session >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: This script must be run as Administrator.
    echo Right-click and select "Run as administrator".
    pause
    exit /b 1
)

call "%~dp0pm2-env.bat" shared
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)

echo Target PM2 service account: %PM2_SERVICE_ACCOUNT%
set /p PM2_SERVICE_ACCOUNT_INPUT="Press Enter to keep this account or type a different Windows account: "
if not "%PM2_SERVICE_ACCOUNT_INPUT%"=="" set "PM2_SERVICE_ACCOUNT=%PM2_SERVICE_ACCOUNT_INPUT%"
set "PM2_SERVICE_ACCOUNT_SELECTED=%PM2_SERVICE_ACCOUNT%"
echo.

if not exist "%PROJECT_ROOT%" (
    echo ERROR: Project root not found at %PROJECT_ROOT%
    pause
    exit /b 1
)

if not exist "%PM2_ECOSYSTEM%" (
    echo ERROR: ecosystem.config.cjs not found at %PM2_ECOSYSTEM%
    pause
    exit /b 1
)

if not defined PM2_SERVICE_PM2_DIR (
    echo ERROR: Could not resolve the PM2 installation directory for the Windows service.
    pause
    exit /b 1
)

echo [Step 1/5] Installing pm2-windows-service...
call npm install -g pm2-windows-service
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to install pm2-windows-service
    pause
    exit /b 1
)

call "%~dp0pm2-env.bat" shared
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)
set "PM2_SERVICE_ACCOUNT=%PM2_SERVICE_ACCOUNT_SELECTED%"

if not defined PM2_SERVICE_INSTALL_CMD (
    echo ERROR: Could not resolve pm2-service-install.cmd after installing pm2-windows-service.
    pause
    exit /b 1
)

if not defined PM2_SERVICE_UNINSTALL_CMD (
    echo ERROR: Could not resolve pm2-service-uninstall.cmd after installing pm2-windows-service.
    pause
    exit /b 1
)

echo.
echo [Step 2/5] Preparing shared PM2 environment...
setx PM2_HOME "%PM2_SHARED_HOME%" /M >nul 2>&1
setx PM2_HOME "%PM2_SHARED_HOME%" >nul 2>&1
set "PM2_SERVICE_SCRIPTS=%PM2_ECOSYSTEM%"

if not exist "%PM2_SHARED_HOME%" mkdir "%PM2_SHARED_HOME%"
del /Q "%PM2_SHARED_RPC_SOCK%" >nul 2>&1
del /Q "%PM2_SHARED_PUB_SOCK%" >nul 2>&1
del /Q "%PM2_SHARED_PID_FILE%" >nul 2>&1
if exist "%PM2_USER_HOME%\rpc.sock" del /Q "%PM2_USER_HOME%\rpc.sock" >nul 2>&1
if exist "%PM2_USER_HOME%\pub.sock" del /Q "%PM2_USER_HOME%\pub.sock" >nul 2>&1
if exist "%PM2_USER_HOME%\pm2.pid" del /Q "%PM2_USER_HOME%\pm2.pid" >nul 2>&1

echo.
echo [Step 3/5] Resetting any existing PM2 service...
sc query PM2 >nul 2>&1
if %ERRORLEVEL% EQU 0 net stop PM2 >nul 2>&1
call "%PM2_CMD%" kill >nul 2>&1
call "%PM2_SERVICE_UNINSTALL_CMD%" --unattended >nul 2>&1

echo.
echo [Step 4/5] Installing PM2 as Windows Service...
call "%PM2_SERVICE_INSTALL_CMD%" --unattended --username "%PM2_SERVICE_ACCOUNT%"
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: pm2-service-install failed.
    pause
    exit /b 1
)

echo.
echo [Step 5/5] Finalizing service-only setup...
echo Shared PM2 state is prepared at %PM2_SHARED_HOME%.
echo Do NOT start apps from this elevated window.

echo.
echo ===== SETUP COMPLETE =====
echo.
echo PM2 is now installed as a Windows Service.
echo Target service account: %PM2_SERVICE_ACCOUNT%
echo Check services.msc for "PM2" service.
echo.
echo Next, sign into the intended Windows account and run:
echo   pm2-recreate.bat shared
echo   pm2-verify.bat shared
echo.
echo Backend: http://localhost:8000
echo.
pause