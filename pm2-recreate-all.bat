@echo off
echo ===== ProAI Full Recreate (PROD + DEV) =====
echo.

call "%~dp0pm2-env.bat" %*
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)

set "PROD_ECOSYSTEM=%PM2_ECOSYSTEM%"
set "DEV_ROOT=C:\ProAI-dev"
set "DEV_ECOSYSTEM=%DEV_ROOT%\ecosystem.dev.config.cjs"

if not exist "%PROD_ECOSYSTEM%" (
    echo ERROR: prod ecosystem.config.cjs not found at %PROD_ECOSYSTEM%
    pause
    exit /b 1
)

if not exist "%DEV_ECOSYSTEM%" (
    echo WARNING: dev ecosystem not found at %DEV_ECOSYSTEM%
    echo          Dev apps will be skipped.
    set "DEV_ECOSYSTEM="
)

set "PM2_ONLINE=0"
call "%PM2_CMD%" ping >nul 2>&1
if %ERRORLEVEL% EQU 0 set "PM2_ONLINE=1"
if %ERRORLEVEL% NEQ 0 if exist "%PM2_RPC_SOCK%" (
    echo ERROR: PM2 daemon at %PM2_HOME% is not accessible from this session.
    echo Run pm2-recover.bat %PM2_MODE% first to reset the active pipe files.
    pause
    exit /b 1
)

if "%PM2_ONLINE%"=="1" goto :do_clean
echo [1/5] No existing PM2 daemon found in %PM2_MODE_LABEL% mode. Skipping stop/delete.
echo [2/5] Preparing a clean start from ecosystem files...
goto :start_prod

:do_clean
echo [1/5] Stopping all processes...
call "%PM2_CMD%" stop all
echo [2/5] Deleting all processes...
call "%PM2_CMD%" delete all

:start_prod
cd /d "%PROJECT_ROOT%"
echo [3/5] Starting PROD ecosystem...
echo        %PROD_ECOSYSTEM%
call "%PM2_CMD%" start "%PROD_ECOSYSTEM%"
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to start PROD ecosystem.
    pause
    exit /b 1
)

if not defined DEV_ECOSYSTEM goto :skip_dev
cd /d "%DEV_ROOT%"
echo [4/5] Starting DEV ecosystem...
echo        %DEV_ECOSYSTEM%
call "%PM2_CMD%" start "%DEV_ECOSYSTEM%"
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Failed to start DEV ecosystem.
    pause
    exit /b 1
)
goto :after_dev

:skip_dev
echo [4/5] Skipping DEV ecosystem (not found).

:after_dev
echo [5/5] Saving process list...
call "%PM2_CMD%" save

echo.
echo ===== Verifying dump contains all 5 apps =====
set "DUMP_FILE=%PM2_HOME%\dump.pm2"
if not exist "%DUMP_FILE%" (
    echo WARNING: dump.pm2 not found at %DUMP_FILE%
) else (
    for %%A in (ollama proai-backend nginx proai-dev-backend proai-dev-frontend) do (
        findstr /C:"%%A" "%DUMP_FILE%" >nul
        if errorlevel 1 (
            echo MISSING from dump: %%A
        ) else (
            echo OK in dump:        %%A
        )
    )
)

echo.
echo ===== Recreate complete =====
echo PM2 mode: %PM2_MODE_LABEL% [%PM2_MODE%]
echo PM2_HOME: %PM2_HOME%
call "%PM2_CMD%" list
echo.
echo Prod backend:  http://localhost:8000
echo Dev backend:   http://localhost:8001
echo Dev frontend:  http://localhost:8080
echo.
pause
