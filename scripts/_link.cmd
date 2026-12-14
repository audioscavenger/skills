@echo off
setlocal EnableDelayedExpansion
REM Subroutines for link management: create, verify, remove.
REM Called by installer.cmd and deps.cmd.
exit /b 0

:LINK_CREATE
REM %1 = link path, %2 = target path
if exist "%~1\NUL" exit /b 0
mklink /D "%~1" "%~2" >nul 2>&1
if errorlevel 1 mklink /J "%~1" "%~2" >nul 2>&1
exit /b 0

:LINK_VERIFY
REM %1 = link path. Sets LINK_OK=yes if reparse point.
set "LINK_OK=no"
if exist "%~1\NUL" (
    fsutil reparsepoint query "%~1" >nul 2>&1
    if not errorlevel 1 set "LINK_OK=yes"
)
exit /b 0

:LINK_REMOVE
REM %1 = link path. Removes reparse point link.
if not exist "%~1\NUL" exit /b 0
fsutil reparsepoint query "%~1" >nul 2>&1
if errorlevel 1 exit /b 1
rmdir "%~1"
exit /b %errorlevel%
