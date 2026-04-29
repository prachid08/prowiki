@echo off
REM Windows batch file to update and reload Nginx configuration

echo 🔧 Nginx Configuration Update Script
echo ==================================================

REM Check if we're in the right directory
if not exist nginx.conf (
    echo ❌ nginx.conf not found in current directory
    echo Please run this script from the project root directory
    pause
    exit /b 1
)

REM Check if Nginx directory exists
if not exist "C:\nginx" (
    echo ❌ Nginx is not installed at C:\nginx
    echo Please install Nginx first
    pause
    exit /b 1
)

echo 📋 Copying nginx.conf to C:\nginx\conf\nginx.conf...
copy /Y nginx.conf "C:\nginx\conf\nginx.conf"
if errorlevel 1 (
    echo ❌ Failed to copy nginx.conf
    pause
    exit /b 1
)

echo ✅ Configuration file copied successfully

echo 🧪 Testing Nginx configuration...
cd /d "C:\nginx"
nginx -t
if errorlevel 1 (
    echo ❌ Nginx configuration test failed
    echo Please fix the configuration errors before reloading
    pause
    exit /b 1
)

echo ✅ Configuration test passed

echo 🔄 Restarting Nginx service...
net stop nginx
if errorlevel 1 (
    echo ⚠️ Warning: Failed to stop Nginx service (it may not be running)
)

timeout /t 2 /nobreak >nul

net start nginx
if errorlevel 1 (
    echo ❌ Failed to start Nginx service
    echo Please check Windows Services or run: sc query nginx
    pause
    exit /b 1
)

echo ✅ Nginx reloaded successfully!
echo.
echo You can now access your app at: https://proai
echo.
pause
