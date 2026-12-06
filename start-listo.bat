@echo off
setlocal enabledelayedexpansion
title Listo - preview 127.0.0.1:3100

rem === Listo launcher v3 (mandiri, tidak butuh file lain) ===
set "VERSION=v3"
set "HOST=127.0.0.1"
set "PORT=3100"
set "URL=http://%HOST%:%PORT%"
rem Lokasi proyek (dipakai kalau file ini dijalankan dari salinan di luar folder proyek)
set "PROJECT=C:\Users\elsyi\06 My Own Desktop\Dokumen\06 Coding\Listo"

rem --- Cari folder proyek: folder ini atau induknya (maks. 5 tingkat) yang punya package.json
set "DIR=%~dp0"
set "ROOT="
for /l %%i in (1,1,5) do (
  if exist "!DIR!package.json" (
    set "ROOT=!DIR!"
    goto :found
  )
  for %%p in ("!DIR!..") do set "DIR=%%~fp\"
)
:found

if not defined ROOT (
  if exist "%PROJECT%\package.json" set "ROOT=%PROJECT%\"
)

if not defined ROOT (
  echo.
  echo [Listo %VERSION%] package.json tidak ditemukan dari folder ini.
  echo         Jalankan start-listo.bat yang ada di folder proyek Listo.
  echo.
  pause
  exit /b 1
)

cd /d "!ROOT!"
echo [Listo %VERSION%] Folder proyek: !ROOT!

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [Listo] Node.js tidak ditemukan di PATH.
  echo         Install dulu dari https://nodejs.org lalu jalankan lagi.
  echo.
  pause
  exit /b 1
)

netstat -ano | findstr /C:"LISTENING" | findstr /C:":%PORT% " >nul
if not errorlevel 1 (
  echo [Listo] Port %PORT% sudah dipakai - preview kemungkinan sudah jalan.
  echo         Membuka %URL%
  start "" "%URL%"
  ping -n 3 127.0.0.1 >nul
  exit /b 0
)

if not exist "node_modules" (
  echo [Listo] node_modules belum ada - menjalankan npm install dulu...
  call npm install
  if errorlevel 1 (
    echo.
    echo [Listo] npm install gagal. Perbaiki error di atas lalu coba lagi.
    pause
    exit /b 1
  )
)

echo.
echo [Listo] Menyalakan next dev di %URL%
echo         Jendela ini adalah rumah server-nya.
echo         Kamu boleh menutup Freebuff - server ini tetap jalan.
echo         Tekan Ctrl+C di sini untuk mematikan server.
echo.

start "" powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 120;$i++){try{Invoke-WebRequest -UseBasicParsing '%URL%' -TimeoutSec 1 | Out-Null; Start-Process '%URL%'; exit}catch{Start-Sleep -Milliseconds 800}}"

call npx next dev -p %PORT% -H %HOST%
echo.
echo [Listo] Server berhenti.
pause
