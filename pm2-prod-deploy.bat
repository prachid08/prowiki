@echo off
echo ===== ProAI PROD Deploy (pull + install + build + recreate) =====
echo.

set "PROJECT_ROOT=%~dp0"
if "%PROJECT_ROOT:~-1%"=="\" set "PROJECT_ROOT=%PROJECT_ROOT:~0,-1%"

cd /d "%PROJECT_ROOT%"
echo Working directory: %CD%
echo.

echo [1/5] Pulling latest from git...
call git pull
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: git pull failed. Aborting deploy.
    pause
    exit /b 1
)

for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set "CURRENT_BRANCH=%%b"
for /f "delims=" %%c in ('git log -1 --oneline') do set "CURRENT_COMMIT=%%c"
echo Branch: %CURRENT_BRANCH%
echo HEAD:   %CURRENT_COMMIT%
echo.

echo [2/5] Running npm install...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: npm install failed.
    pause
    exit /b 1
)

echo.
echo [3/5] Building frontend ^(npm run build^)...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: npm run build failed. Aborting deploy.
    pause
    exit /b 1
)

if not exist "%PROJECT_ROOT%\dist\index.html" (
    echo ERROR: dist\index.html not found after build. Aborting.
    pause
    exit /b 1
)

echo.
echo [4/6] Recreating PM2 processes ^(prod + dev^)...
call "%PROJECT_ROOT%\pm2-recreate-all.bat" %*
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: pm2-recreate-all.bat failed.
    pause
    exit /b 1
)

echo.
echo [4.5/6] Guard: repo nginx.conf must serve SPA from C:\ProAI-prod\dist...
if exist "%PROJECT_ROOT%\nginx.conf" (
    findstr /I /C:"C:/ProAI-prod/dist" "%PROJECT_ROOT%\nginx.conf" >nul
    if %ERRORLEVEL% NEQ 0 (
        echo ERROR: %PROJECT_ROOT%\nginx.conf does not contain 'C:/ProAI-prod/dist'.
        echo        Refusing to deploy a config that would point prod at a profile / dev tree.
        echo        Edit nginx.conf so every 'location /' root is C:/ProAI-prod/dist, then re-run.
        pause
        exit /b 1
    )
) else (
    echo WARNING: %PROJECT_ROOT%\nginx.conf not found. Skipping guard ^& Nginx update.
)

echo.
echo [5/6] Updating and reloading Nginx config...
if exist "C:\nginx\nginx.exe" (
    if exist "%PROJECT_ROOT%\nginx.conf" (
        copy /Y "%PROJECT_ROOT%\nginx.conf" "C:\nginx\conf\nginx.conf" >nul
        if %ERRORLEVEL% NEQ 0 (
            echo WARNING: Failed to copy nginx.conf. Skipping reload.
        ) else (
            pushd "C:\nginx"
            nginx -t
            if %ERRORLEVEL% NEQ 0 (
                echo WARNING: nginx -t failed. Not reloading Nginx.
            ) else (
                nginx -s reload
                if %ERRORLEVEL% NEQ 0 (
                    echo WARNING: nginx -s reload failed. Try restarting the Nginx service manually.
                ) else (
                    echo Nginx reloaded successfully.
                )
            )
            REM Post-reload sanity check: active config must not point prod at a profile tree.
            nginx -T 2>nul | findstr /I /C:"C:/ProAI-prod/dist" >nul
            if %ERRORLEVEL% NEQ 0 (
                echo WARNING: Active nginx config does not reference C:/ProAI-prod/dist.
                echo          Run: powershell -ExecutionPolicy Bypass -File "%PROJECT_ROOT%\scripts\check-prod-dist.ps1" -NginxConf "C:\nginx\conf\nginx.conf"
            )
            popd
        )
    ) else (
        echo WARNING: %PROJECT_ROOT%\nginx.conf not found. Skipping Nginx update.
    )
) else (
    echo WARNING: C:\nginx\nginx.exe not found. Skipping Nginx update.
)

echo.
echo [6/6] Deploy complete.
echo Branch: %CURRENT_BRANCH%
echo HEAD:   %CURRENT_COMMIT%
echo.
echo Hard-refresh your browser ^(Ctrl+F5^) to load the new bundle.
echo.
pause
