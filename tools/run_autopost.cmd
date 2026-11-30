@echo off
REM One autopilot tick: post if a slot is due, make a reel if the folder is empty.
cd /d "%~dp0.."
"C:\Python314\python.exe" -I -X utf8 tools\autopost.py tick >> "Exports\logs\autopost_run.log" 2>&1
