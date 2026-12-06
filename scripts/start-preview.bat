@echo off
rem Pintasan lama: teruskan ke start-listo.bat di folder proyek (satu-satunya logika).
if not exist "%~dp0..\start-listo.bat" (
  echo.
  echo [Listo] start-listo.bat tidak ditemukan di folder proyek.
  echo         Jalankan start-listo.bat yang ada di folder utama Listo.
  echo.
  pause
  exit /b 1
)
call "%~dp0..\start-listo.bat"
