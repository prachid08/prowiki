@echo off
REM ===== ProAI PM2 Watchdog =====
REM Runs every 5 minutes via Task Scheduler.
REM 1) If PM2 daemon is down -> resurrect from dump
REM 2) If any app is errored/stopped -> restart it
REM 3) Logs everything to pm2-watchdog.log

setlocal EnableDelayedExpansion

call "%~dp0pm2-env.bat" shared >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [%date% %time%] ERROR: pm2-env.bat failed >> "%~dp0pm2-watchdog.log"
    exit /b 1
)

set "LOG_FILE=%PROJECT_ROOT%\pm2-watchdog.log"
set "TMP_JLIST=%PROJECT_ROOT%\pm2-watchdog-jlist.tmp"

echo [%date% %time%] --- watchdog tick (mode=%PM2_MODE%) --- >> "%LOG_FILE%"

REM Step 1: ping the PM2 daemon
call "%PM2_CMD%" ping >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [%date% %time%] PM2 daemon not responding -- attempting resurrect >> "%LOG_FILE%"
    call "%PM2_CMD%" resurrect >> "%LOG_FILE%" 2>&1
    timeout /t 5 /nobreak >nul
    call "%PM2_CMD%" ping >nul 2>&1
    if !ERRORLEVEL! NEQ 0 (
        echo [%date% %time%] FATAL: resurrect did not bring daemon back -- starting prod ecosystem >> "%LOG_FILE%"
        call "%PM2_CMD%" start "%PM2_ECOSYSTEM%" >> "%LOG_FILE%" 2>&1
        if exist "C:\ProAI-dev\ecosystem.dev.config.cjs" (
            pushd "C:\ProAI-dev"
            call "%PM2_CMD%" start "C:\ProAI-dev\ecosystem.dev.config.cjs" >> "%LOG_FILE%" 2>&1
            popd
        )
        call "%PM2_CMD%" save >> "%LOG_FILE%" 2>&1
    )
)

REM Step 2: scan for errored/stopped apps and restart them
call "%PM2_CMD%" list --no-color > "%TMP_JLIST%" 2>&1

for %%A in (ollama proai-backend nginx proai-dev-backend proai-dev-frontend) do (
    findstr /C:"%%A" "%TMP_JLIST%" | findstr /R /C:"errored" /C:"stopped" >nul
    if !ERRORLEVEL! EQU 0 (
        echo [%date% %time%] App %%A is down -- restarting >> "%LOG_FILE%"
        call "%PM2_CMD%" restart %%A >> "%LOG_FILE%" 2>&1
    )
)

if exist "%TMP_JLIST%" del "%TMP_JLIST%" 2>nul

echo [%date% %time%] --- watchdog tick complete --- >> "%LOG_FILE%"
endlocal
exit /b 0
