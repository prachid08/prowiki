@echo off
REM ===== PM2 + Nginx + Ollama Service Status Check =====

echo.
echo ============================================
echo   Service Status Check
echo ============================================
echo.

echo [PM2 Service]
sc query PM2 2>nul | findstr "STATE"
if %ERRORLEVEL% NEQ 0 echo   Not installed
echo.

echo [Nginx Service]
sc query nginx 2>nul | findstr "STATE"
if %ERRORLEVEL% NEQ 0 echo   Not installed
echo.

echo [Backend Health Check (PM2 managed)]
curl -s -o nul -w "  HTTP %%{http_code}" http://localhost:8000/api/financials/health 2>nul
if %ERRORLEVEL% NEQ 0 echo   Backend not reachable
echo.

echo [Ollama Health Check (Windows native)]
curl -s -o nul -w "  HTTP %%{http_code}" http://localhost:11434/api/tags 2>nul
if %ERRORLEVEL% NEQ 0 echo   Ollama not reachable
echo.

pause
