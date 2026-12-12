@echo off
setlocal
cd /d "%~dp0"

echo ===============================================================
echo   Sistema Electoral Universitario (UCE) - Lanzador Windows
echo ===============================================================

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo ERROR: No se encontro Node.js. Descarguelo en https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias por primera vez...
  call npm install
  if %errorlevel% neq 0 (
    echo Error durante npm install.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo Compilando interfaz web...
  call npm run build
  if %errorlevel% neq 0 (
    echo Error durante npm run build.
    pause
    exit /b 1
  )
)

echo Abriendo navegador en http://localhost:3000 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"

call npm start
pause
