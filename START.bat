@echo off
setlocal
title Renegade Map Maker
cd /d "%~dp0"
echo.
echo   RENEGADE MAP MAKER
echo   ------------------
echo.
if not exist "map.mjs" goto notunpacked
set "PATH=%PATH%;%ProgramFiles%\nodejs;%LOCALAPPDATA%\Programs\Ollama"

echo   1 of 3  Node.js, the engine of the map maker
where node >nul 2>nul
if not errorlevel 1 goto nodethere
echo           It is missing. It is free and comes from nodejs.org.
choice /c YN /m "          Install it now"
if errorlevel 2 goto nodeself
where winget >nul 2>nul
if errorlevel 1 goto nodeself
winget install --id OpenJS.NodeJS.LTS -e --source winget
where node >nul 2>nul
if errorlevel 1 goto nodeself
:nodethere
node -e "process.exit(+process.versions.node.split('.')[0]>=22?0:1)"
if errorlevel 1 goto nodeold
echo           ready

echo   2 of 3  Ollama, the AI on your own computer
where ollama >nul 2>nul
if not errorlevel 1 goto ollamathere
echo           It is missing. It is free and comes from ollama.com.
echo           Without it you can make maps from sentences, but not from pictures.
choice /c YN /m "          Install it now"
if errorlevel 2 goto open
where winget >nul 2>nul
if errorlevel 1 goto ollamaself
winget install --id Ollama.Ollama -e --source winget
where ollama >nul 2>nul
if errorlevel 1 goto ollamaself
:ollamathere
ollama list >nul 2>nul
if not errorlevel 1 goto ollamaruns
start "" /min ollama serve
timeout /t 6 /nobreak >nul 2>nul
:ollamaruns
echo           ready

echo   3 of 3  The AI model qwen3.5:9b
ollama list 2>nul | findstr /i /c:"qwen3.5:9b" >nul
if not errorlevel 1 goto modelthere
echo           It is missing. It is a download of about 6.6 GB, once.
choice /c YN /m "          Download it now"
if errorlevel 2 goto open
ollama pull qwen3.5:9b
if errorlevel 1 echo           The download did not finish. Start this file again to go on with it.
:modelthere
echo           ready

:open
echo.
echo   Opening the map maker in your browser.
node map.mjs window
goto end

:notunpacked
echo   This file has to stay in the folder of the map maker.
echo   Right-click renegade-map-maker.zip, choose Extract All,
echo   open the new folder and double-click START.bat there.
goto end
:nodeself
echo.
echo   Open https://nodejs.org in your browser, click the big button for
echo   Windows, run the file and click Next until it is done.
echo   Then double-click START.bat again.
goto end
:nodeold
echo.
echo   Your Node.js is too old: version 22 or newer is needed.
echo   Get the new one from https://nodejs.org and double-click START.bat again.
goto end
:ollamaself
echo.
echo   Get Ollama from https://ollama.com/download and run the file.
echo   Then double-click START.bat again.
goto open
:end
echo.
pause
