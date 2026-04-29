@echo off
REM =====================================================
REM  PM2 Service Reinstall: rebind shared PM2 to the intended owner
REM  Run this ONCE as Administrator
REM =====================================================

echo ===== PM2 Service Reinstall (Run as Admin) =====
echo.
echo This will remove the old PM2 service (LOCAL SYSTEM)
echo and reinstall it under the configured Windows account.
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

if not defined PM2_SERVICE_INSTALL_CMD (
    echo ERROR: Could not resolve pm2-service-install.cmd.
    pause
    exit /b 1
)

if not defined PM2_SERVICE_UNINSTALL_CMD (
    echo ERROR: Could not resolve pm2-service-uninstall.cmd.
    pause
    exit /b 1
)

setx PM2_HOME "%PM2_SHARED_HOME%" /M >nul 2>&1
setx PM2_HOME "%PM2_SHARED_HOME%" >nul 2>&1
set "PM2_SERVICE_SCRIPTS=%PM2_ECOSYSTEM%"

echo [Step 1/7] Stopping PM2 service if present...
sc query PM2 >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    net stop PM2 >nul 2>&1
    echo Done.
) else (
    echo PM2 service is not currently installed. Skipping stop.
)

echo.
echo [Step 2/7] Killing orphan PM2/node processes...
call "%PM2_CMD%" kill >nul 2>&1
taskkill /F /IM "PM2 Service.exe" >nul 2>&1
taskkill /F /IM pm2.exe >nul 2>&1
REM Give processes time to exit
timeout /t 3 /nobreak >nul
echo Done.

echo.
echo [Step 3/6] Uninstalling old PM2 service...
call "%PM2_SERVICE_UNINSTALL_CMD%" --unattended
if %ERRORLEVEL% NEQ 0 (
    echo WARNING: Uninstall returned an error (service may not exist). Continuing...
)
timeout /t 2 /nobreak >nul
echo Done.

echo.
echo [Step 4/6] Cleaning stale PM2 sockets and pid files...
del /Q "%PM2_SHARED_RPC_SOCK%" >nul 2>&1
del /Q "%PM2_SHARED_PUB_SOCK%" >nul 2>&1
del /Q "%PM2_SHARED_PID_FILE%" >nul 2>&1
if exist "%PM2_USER_HOME%\rpc.sock" del /Q "%PM2_USER_HOME%\rpc.sock" >nul 2>&1
if exist "%PM2_USER_HOME%\pub.sock" del /Q "%PM2_USER_HOME%\pub.sock" >nul 2>&1
if exist "%PM2_USER_HOME%\pm2.pid" del /Q "%PM2_USER_HOME%\pm2.pid" >nul 2>&1
echo Done.

echo.
echo [Step 5/6] Reinstalling PM2 service under %PM2_SERVICE_ACCOUNT%...
echo NOTE: You will be prompted for your Windows password.
call "%PM2_SERVICE_INSTALL_CMD%" --unattended --username "%PM2_SERVICE_ACCOUNT%"
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Service install failed.
    pause
    exit /b 1
)
echo Done.

echo.
echo [Step 6/6] Finalizing service-only reinstall...
echo Shared PM2 state is ready at %PM2_SHARED_HOME%.
echo Do NOT start apps from this elevated window.
echo Done.

echo.
echo ===== REINSTALL COMPLETE =====
echo.
echo The PM2 service now runs under %PM2_SERVICE_ACCOUNT%.
echo.
echo Verify with:
echo   pm2-recreate.bat shared
echo   pm2-verify.bat shared
echo   pm2-doctor.bat shared  (if pipe access fails)
echo.
echo Backend: http://localhost:8000
echo.
pause