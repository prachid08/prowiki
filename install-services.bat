@echo off
REM ===== Nginx Windows Service Installer (NSSM) =====
REM PM2 is installed separately via pm2-service-setup.bat
REM Run as Administrator (right-click > Run as Administrator)

net session >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: This script must be run as Administrator.
    echo Right-click and select "Run as administrator"
    pause
    exit /b 1
)

echo.
echo ============================================
echo   Nginx Windows Service Installer (NSSM)
echo   PM2 is managed via pm2-service-setup.bat
echo ============================================
echo.

REM ──────────────────────────────────────────────
REM  PREREQUISITE: Locate nssm.exe
REM ──────────────────────────────────────────────
set NSSM_CMD=
where nssm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set NSSM_CMD=nssm
    echo [OK] nssm found in PATH.
    goto :nssm_found
)

if exist "C:\nginx\nssm.exe" (
    set NSSM_CMD=C:\nginx\nssm.exe
    echo [OK] nssm found at C:\nginx\nssm.exe
    goto :nssm_found
)

echo ERROR: nssm.exe not found.
echo.
echo Please download manually:
echo   1. Open https://nssm.cc/download in your browser
echo   2. Download the latest release zip
echo   3. Extract win64\nssm.exe to C:\nginx\nssm.exe
echo   4. Re-run this script
echo.
pause
exit /b 1

:nssm_found
echo.

REM ──────────────────────────────────────────────
REM  CLEANUP: Kill rogue PM2 daemons & set PM2_HOME
REM ──────────────────────────────────────────────
echo [CLEANUP] Loading shared PM2 environment...
call "%~dp0pm2-env.bat" >nul 2>&1
if %ERRORLEVEL% NEQ 0 set "PM2_HOME=C:\PM2"

echo [CLEANUP] Killing any rogue PM2 daemons...
if defined PM2_CMD (
    call "%PM2_CMD%" kill >nul 2>&1
)

echo [CLEANUP] Removing current-user PM2 directory...
if defined USERPROFILE if exist "%USERPROFILE%\.pm2" rmdir /s /q "%USERPROFILE%\.pm2" >nul 2>&1

echo [CLEANUP] Removing shared PM2 state files...
del /Q "%PM2_HOME%\rpc.sock" >nul 2>&1
del /Q "%PM2_HOME%\pub.sock" >nul 2>&1
del /Q "%PM2_HOME%\pm2.pid" >nul 2>&1

echo [CLEANUP] Setting PM2_HOME system-wide (Machine + User)...
setx PM2_HOME "%PM2_HOME%" /M >nul 2>&1
setx PM2_HOME "%PM2_HOME%" >nul 2>&1

echo.

REM ──────────────────────────────────────────────
REM  NGINX SERVICE (via NSSM)
REM ──────────────────────────────────────────────
echo [1/1] Setting up Nginx as a Windows Service...
echo.

REM Check Nginx exists
if not exist "C:\nginx\nginx.exe" (
    echo   ERROR: Nginx not found at C:\nginx\nginx.exe
    echo   Please install Nginx to C:\nginx\ first.
    echo   Download from: https://nginx.org/en/download.html
    goto :nginx_skip
)

REM Check SSL certificates
if not exist "C:\nginx\proai.pem" (
    echo   ERROR: SSL certificate not found at C:\nginx\proai.pem
    echo   Nginx CANNOT start without SSL certs. To generate:
    echo     1. Install mkcert: choco install mkcert
    echo     2. Run: mkcert -install
    echo     3. Run: mkcert proai
    echo     4. Copy proai.pem and proai-key.pem to C:\nginx\
    echo     5. Re-run this script
    goto :nginx_skip
)

REM Copy project nginx.conf from this repo (same folder as this .bat), not a hardcoded C:\ProAI path
echo   [Nginx 1/3] Copying nginx.conf...
if not exist "C:\nginx\conf" mkdir "C:\nginx\conf"
 copy /Y "%~dp0nginx.conf" "C:\nginx\conf\nginx.conf"

echo   [Nginx 2/3] Registering Nginx service...
%NSSM_CMD% stop nginx >nul 2>&1
%NSSM_CMD% remove nginx confirm >nul 2>&1

%NSSM_CMD% install nginx "C:\nginx\nginx.exe"
%NSSM_CMD% set nginx AppParameters "-g ""daemon off;"""
%NSSM_CMD% set nginx AppDirectory "C:\nginx"
%NSSM_CMD% set nginx DisplayName "Nginx Web Server"
%NSSM_CMD% set nginx Description "Nginx reverse proxy for ProAI"
%NSSM_CMD% set nginx Start SERVICE_AUTO_START
%NSSM_CMD% set nginx AppStopMethodSkip 6
%NSSM_CMD% set nginx AppStopMethodConsole 1500
%NSSM_CMD% set nginx AppStopMethodWindow 1500
%NSSM_CMD% set nginx AppStopMethodThreads 500

echo   [Nginx 3/3] Starting Nginx service...
%NSSM_CMD% start nginx
if %ERRORLEVEL% NEQ 0 (
    echo   WARNING: Nginx service may not have started. Check services.msc
) else (
    echo   [OK] Nginx service installed and started.
)
goto :done

:nginx_skip
echo   [SKIP] Nginx service was not installed.

:done
echo.
echo ============================================
echo   SETUP COMPLETE
echo ============================================
echo.
echo Nginx service installed (check services.msc).
echo For PM2 setup, run: pm2-service-setup.bat
echo.
echo Management commands:
echo   pm2-status.bat      -- check PM2 processes
echo   pm2-restart.bat     -- restart backend
echo   net start nginx     /  net stop nginx
echo   check-services.bat  -- quick status check
echo.
pause
