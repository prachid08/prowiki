@echo off
echo ===== ProAI PM2 Doctor =====
echo.

call "%~dp0pm2-env.bat" %*
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)

set "PM2_SERVICE_PRESENT=0"
sc query PM2 >nul 2>&1
if %ERRORLEVEL% EQU 0 set "PM2_SERVICE_PRESENT=1"

echo [Context]
echo   User: %USERNAME%
echo   Project root: %PROJECT_ROOT%
echo   PM2 mode: %PM2_MODE_LABEL% (%PM2_MODE%)
echo   PM2_HOME: %PM2_HOME%
echo   PM2 CLI: %PM2_CMD%
echo   Service account: %PM2_SERVICE_ACCOUNT%
echo   User-local PM2 dir: %PM2_LOCAL_HOME%
echo   Shared PM2 dir: %PM2_SHARED_HOME%
echo.

echo [Service]
if "%PM2_SERVICE_PRESENT%"=="1" (
    sc query PM2 | findstr "STATE"
) else (
    echo   PM2 service is not installed
)
if "%PM2_SERVICE_PRESENT%"=="1" if /I not "%PM2_MODE%"=="shared" echo   [WARN] PM2 service exists, but this check is targeting user-local PM2. Use: pm2-doctor.bat shared
if "%PM2_SERVICE_PRESENT%"=="0" if /I "%PM2_MODE%"=="shared" echo   [WARN] Shared mode selected, but PM2 service is not installed.
echo.

echo [Effective PM2 State]
if exist "%PM2_RPC_SOCK%" (
    echo   [FOUND] %PM2_RPC_SOCK%
) else (
    echo   [MISSING] %PM2_RPC_SOCK%
)
if exist "%PM2_PUB_SOCK%" (
    echo   [FOUND] %PM2_PUB_SOCK%
) else (
    echo   [MISSING] %PM2_PUB_SOCK%
)
if exist "%PM2_PID_FILE%" (
    echo   [FOUND] %PM2_PID_FILE%
) else (
    echo   [MISSING] %PM2_PID_FILE%
)
echo.

echo [Shared PM2 State]
if exist "%PM2_SHARED_RPC_SOCK%" (
    echo   [FOUND] %PM2_SHARED_RPC_SOCK%
) else (
    echo   [MISSING] %PM2_SHARED_RPC_SOCK%
)
if exist "%PM2_SHARED_PUB_SOCK%" (
    echo   [FOUND] %PM2_SHARED_PUB_SOCK%
) else (
    echo   [MISSING] %PM2_SHARED_PUB_SOCK%
)
if exist "%PM2_SHARED_PID_FILE%" (
    echo   [FOUND] %PM2_SHARED_PID_FILE%
) else (
    echo   [MISSING] %PM2_SHARED_PID_FILE%
)
echo.

echo [User-local PM2 State]
if exist "%PM2_LOCAL_RPC_SOCK%" (
    echo   [FOUND] %PM2_LOCAL_RPC_SOCK%
) else (
    echo   [MISSING] %PM2_LOCAL_RPC_SOCK%
)
if exist "%PM2_LOCAL_PUB_SOCK%" (
    echo   [FOUND] %PM2_LOCAL_PUB_SOCK%
) else (
    echo   [MISSING] %PM2_LOCAL_PUB_SOCK%
)
if exist "%PM2_LOCAL_PID_FILE%" (
    echo   [FOUND] %PM2_LOCAL_PID_FILE%
) else (
    echo   [MISSING] %PM2_LOCAL_PID_FILE%
)
echo.

echo [Connectivity]
call "%PM2_CMD%" ping >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Current shell can talk to the PM2 daemon
    call "%PM2_CMD%" list
) else (
    echo   [FAIL] Current shell cannot access the PM2 daemon
    echo   Next step: run pm2-recover.bat %PM2_MODE%
)
echo.
pause