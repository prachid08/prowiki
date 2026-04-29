@echo off
REM ===== PM2 + Nginx Windows Service Uninstaller (NSSM) =====
REM Run as Administrator

call "%~dp0pm2-env.bat"
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)

net session >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: This script must be run as Administrator.
    pause
    exit /b 1
)

echo.
echo ============================================
echo   PM2 + Nginx Windows Service Uninstaller
echo ============================================
echo.
echo This will remove both PM2 and Nginx Windows services.
echo Your applications will no longer auto-start on boot.
echo.

set /p confirm="Are you sure? (Y/N): "
if /i not "%confirm%"=="Y" (
    echo Cancelled.
    pause
    exit /b 0
)

REM Locate nssm
set NSSM_CMD=
where nssm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set NSSM_CMD=nssm
) else if exist "C:\nginx\nssm.exe" (
    set NSSM_CMD=C:\nginx\nssm.exe
)

if not defined NSSM_CMD (
    echo WARNING: nssm not found. Falling back to sc commands.
    echo.
    echo [1/2] Removing PM2 service...
    sc stop PM2 >nul 2>&1
    sc delete PM2 >nul 2>&1
    echo   Done.
    echo.
    echo [2/2] Removing Nginx service...
    sc stop nginx >nul 2>&1
    sc delete nginx >nul 2>&1
    echo   Done.
    goto :finish
)

echo.
echo [1/2] Removing PM2 service...
call "%PM2_CMD%" kill >nul 2>&1
%NSSM_CMD% stop PM2 >nul 2>&1
%NSSM_CMD% remove PM2 confirm >nul 2>&1
del /Q "%PM2_RPC_SOCK%" >nul 2>&1
del /Q "%PM2_PUB_SOCK%" >nul 2>&1
del /Q "%PM2_PID_FILE%" >nul 2>&1
echo   Done.

echo.
echo [2/2] Removing Nginx service...
%NSSM_CMD% stop nginx >nul 2>&1
%NSSM_CMD% remove nginx confirm >nul 2>&1
echo   Done.

:finish
echo.
echo ============================================
echo   UNINSTALL COMPLETE
echo ============================================
echo.
echo Both services have been removed.
echo Applications are no longer set to auto-start.
echo.
pause
