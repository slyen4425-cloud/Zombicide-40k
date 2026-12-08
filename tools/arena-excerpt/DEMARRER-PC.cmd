@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 22 ou plus recent est necessaire. https://nodejs.org/
 pause
 exit /b 1
)
set ARENA_EXCERPT_HOST=127.0.0.1
echo Ouvre http://localhost:8787 dans ton navigateur apres le demarrage.
node runtime\excerpt.mjs
pause
