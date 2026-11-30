@echo off
REM Makes today's 3 reels into Exports\ready\<date>. Run by Windows Task Scheduler.
cd /d "%~dp0.."
if not exist "Exports\logs" mkdir "Exports\logs"
"C:\Python314\python.exe" -I -X utf8 tools\daily.py >> "Exports\logs\daily.log" 2>&1
