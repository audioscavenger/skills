@echo off
if "%~1"=="" exit /b 0

REM Keep the dispatch label local and preserve the script path in %0.
setlocal DisableDelayedExpansion
set "label=%~1"
shift /1
endlocal & goto %label%

:Error
REM Load colors in the caller's scope. SHIFT leaves the label in %*.
if not defined END call "%~dp0setColors.cmd" >nul 2>&1
for /f "tokens=1,* delims= " %%A in ('echo %*') do echo %r%Error:%HIGH% %%B%END%
exit /b 0

:ReadKey
REM Read one console key or one redirected answer without echoing a prompt.
REM Redirected branch reads bytes one by one from the raw stream and stops
REM at the newline because a buffered reader would swallow later answers
REM when this short-lived PowerShell process exits.
powershell.exe -NoProfile -Command "if ([Console]::IsInputRedirected) { $s=[Console]::OpenStandardInput(); $b=New-Object System.Collections.Generic.List[byte]; while(($x=$s.ReadByte()) -ge 0 -and $x -ne 10){ if($x -ne 13){$b.Add([byte]$x)} }; [Console]::Write([Text.Encoding]::UTF8.GetString($b.ToArray())) } else { [Console]::Write([Console]::ReadKey($true).KeyChar) }"
exit /b %errorlevel%
