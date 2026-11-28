@echo off
rem Flytter GitHub-jobben paa plass (Claude fikk ikke lov til aa skrive i .github-mappa direkte)
cd /d "%~dp0"
if not exist ".github\workflows" mkdir ".github\workflows"
move /Y "workflow\julekalender.yml" ".github\workflows\julekalender.yml"
rmdir "workflow" 2>nul
echo.
echo Ferdig! Filen ligger naa i .github\workflows\julekalender.yml
pause
