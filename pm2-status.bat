@echo off
call "%~dp0pm2-env.bat" %*
if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b 1
)

echo PM2 mode: %PM2_MODE_LABEL% (%PM2_MODE%)
echo PM2_HOME: %PM2_HOME%
echo PM2 CLI:  %PM2_CMD%
call "%PM2_CMD%" ping >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    if exist "%PM2_RPC_SOCK%" (
        echo ERROR: PM2 daemon exists but is not accessible from this session.
        echo Run pm2-doctor.bat %PM2_MODE% or pm2-recover.bat %PM2_MODE%.
    ) else (
        echo PM2 daemon is not running in %PM2_MODE_LABEL% mode yet.
        echo Use pm2-start.bat %PM2_MODE% to start the managed processes.
    )
    pause
    exit /b 1
)

call "%PM2_CMD%" list
pause
