@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 22 ou plus recent est necessaire. https://nodejs.org/
 pause
 exit /b 1
)
set ARENA_EXCERPT_HOST=0.0.0.0
echo Uniquement sur ton reseau prive de confiance. Ne redirige pas le port 8787 sur Internet.
echo Cherche l'adresse IPv4 de ton PC avec ipconfig.
echo Ouvre http://ADRESSE-IP-DU-PC:8787 sur tes deux appareils.
node runtime\excerpt.mjs
pause
