@echo off
set "PROJECT_ROOT=%~dp0"
if "%PROJECT_ROOT:~-1%"=="\" set "PROJECT_ROOT=%PROJECT_ROOT:~0,-1%"

set "PM2_SHARED_HOME=C:\PM2"
set "PM2_USER_HOME=%USERPROFILE%\.pm2"
set "PM2_LOCAL_HOME=%PM2_USER_HOME%"

set "PM2_SHARED_RPC_SOCK=%PM2_SHARED_HOME%\rpc.sock"
set "PM2_SHARED_PUB_SOCK=%PM2_SHARED_HOME%\pub.sock"
set "PM2_SHARED_PID_FILE=%PM2_SHARED_HOME%\pm2.pid"
set "PM2_SHARED_DUMP_FILE=%PM2_SHARED_HOME%\dump.pm2"

set "PM2_LOCAL_RPC_SOCK=%PM2_LOCAL_HOME%\rpc.sock"
set "PM2_LOCAL_PUB_SOCK=%PM2_LOCAL_HOME%\pub.sock"
set "PM2_LOCAL_PID_FILE=%PM2_LOCAL_HOME%\pm2.pid"
set "PM2_LOCAL_DUMP_FILE=%PM2_LOCAL_HOME%\dump.pm2"

set "PM2_MODE=%~1"
if not defined PM2_MODE set "PM2_MODE=%PROAI_PM2_MODE%"
if not defined PM2_MODE set "PM2_MODE=local"
if /I not "%PM2_MODE%"=="shared" if /I not "%PM2_MODE%"=="local" set "PM2_MODE=local"

set "PM2_MODE_LABEL=User-local"
if /I "%PM2_MODE%"=="shared" (
    set "PM2_MODE_LABEL=Shared/service"
    set "PM2_HOME=%PM2_SHARED_HOME%"
    set "PM2_RPC_SOCK=%PM2_SHARED_RPC_SOCK%"
    set "PM2_PUB_SOCK=%PM2_SHARED_PUB_SOCK%"
    set "PM2_PID_FILE=%PM2_SHARED_PID_FILE%"
    set "PM2_DUMP_FILE=%PM2_SHARED_DUMP_FILE%"
) else (
    set "PM2_MODE=local"
    set "PM2_HOME=%PM2_LOCAL_HOME%"
    set "PM2_RPC_SOCK=%PM2_LOCAL_RPC_SOCK%"
    set "PM2_PUB_SOCK=%PM2_LOCAL_PUB_SOCK%"
    set "PM2_PID_FILE=%PM2_LOCAL_PID_FILE%"
    set "PM2_DUMP_FILE=%PM2_LOCAL_DUMP_FILE%"
)

if not exist "%PM2_USER_HOME%" mkdir "%PM2_USER_HOME%" >nul 2>&1
if not exist "%PM2_HOME%" mkdir "%PM2_HOME%" >nul 2>&1

set "PM2_SERVICE_ACCOUNT=%PROAI_PM2_SERVICE_ACCOUNT%"
if not defined PM2_SERVICE_ACCOUNT for %%a in ("%USERPROFILE%") do set "PM2_SERVICE_ACCOUNT=%%~nxa"

set "PM2_ECOSYSTEM=%PROJECT_ROOT%\ecosystem.config.cjs"
set "PROAI_PROJECT_ROOT=%PROJECT_ROOT%"
set "PATH=C:\Program Files\nodejs;%PATH%"

set "NPM_PREFIX="
for /f "usebackq delims=" %%a in (`npm config get prefix 2^>nul`) do if not defined NPM_PREFIX set "NPM_PREFIX=%%a"
if defined NPM_PREFIX set "PATH=%NPM_PREFIX%;%PATH%"

set "PM2_CMD="
REM 1. Explicit override
if defined PROAI_PM2_CMD if exist "%PROAI_PM2_CMD%" set "PM2_CMD=%PROAI_PM2_CMD%"

REM 2. NPM prefix (works for normal users with npm config)
if not defined PM2_CMD if defined NPM_PREFIX if exist "%NPM_PREFIX%\pm2.cmd" set "PM2_CMD=%NPM_PREFIX%\pm2.cmd"

REM 3. Common install locations (works for SYSTEM too, which has no npm user config)
if not defined PM2_CMD if exist "%ProgramFiles%\nodejs\pm2.cmd" set "PM2_CMD=%ProgramFiles%\nodejs\pm2.cmd"
if not defined PM2_CMD if exist "%AppData%\npm\pm2.cmd" set "PM2_CMD=%AppData%\npm\pm2.cmd"
if not defined PM2_CMD if exist "C:\Users\bryand.PROCHEMICALS\AppData\Roaming\npm\pm2.cmd" set "PM2_CMD=C:\Users\bryand.PROCHEMICALS\AppData\Roaming\npm\pm2.cmd"

REM 4. Last resort: where pm2.cmd (explicit extension prevents matching extensionless stray files in CWD)
if not defined PM2_CMD for /f "usebackq delims=" %%a in (`where pm2.cmd 2^>nul`) do if not defined PM2_CMD set "PM2_CMD=%%a"

if not defined PM2_CMD (
    echo ERROR: PM2 CLI not found.
    echo Install it with: npm install -g pm2 pm2-windows-service
    echo Or set PROAI_PM2_CMD to the full path of pm2.cmd
    exit /b 1
)

set "PM2_SERVICE_PM2_DIR="
if defined NPM_PREFIX if exist "%NPM_PREFIX%\node_modules\pm2\index.js" set "PM2_SERVICE_PM2_DIR=%NPM_PREFIX%\node_modules\pm2\index.js"
if not defined PM2_SERVICE_PM2_DIR if exist "%AppData%\npm\node_modules\pm2\index.js" set "PM2_SERVICE_PM2_DIR=%AppData%\npm\node_modules\pm2\index.js"

set "PM2_SERVICE_INSTALL_CMD="
if defined NPM_PREFIX if exist "%NPM_PREFIX%\pm2-service-install.cmd" set "PM2_SERVICE_INSTALL_CMD=%NPM_PREFIX%\pm2-service-install.cmd"
if not defined PM2_SERVICE_INSTALL_CMD if exist "%AppData%\npm\pm2-service-install.cmd" set "PM2_SERVICE_INSTALL_CMD=%AppData%\npm\pm2-service-install.cmd"
if not defined PM2_SERVICE_INSTALL_CMD for /f "usebackq delims=" %%a in (`where pm2-service-install 2^>nul`) do if not defined PM2_SERVICE_INSTALL_CMD set "PM2_SERVICE_INSTALL_CMD=%%a"

set "PM2_SERVICE_UNINSTALL_CMD="
if defined NPM_PREFIX if exist "%NPM_PREFIX%\pm2-service-uninstall.cmd" set "PM2_SERVICE_UNINSTALL_CMD=%NPM_PREFIX%\pm2-service-uninstall.cmd"
if not defined PM2_SERVICE_UNINSTALL_CMD if exist "%AppData%\npm\pm2-service-uninstall.cmd" set "PM2_SERVICE_UNINSTALL_CMD=%AppData%\npm\pm2-service-uninstall.cmd"
if not defined PM2_SERVICE_UNINSTALL_CMD for /f "usebackq delims=" %%a in (`where pm2-service-uninstall 2^>nul`) do if not defined PM2_SERVICE_UNINSTALL_CMD set "PM2_SERVICE_UNINSTALL_CMD=%%a"

exit /b 0