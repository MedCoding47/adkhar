' Runs run_autopost.cmd with no window (used by Windows Task Scheduler).
Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.Run "cmd /c """ & dir & "\run_autopost.cmd""", 0, True
