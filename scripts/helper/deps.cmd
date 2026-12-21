@echo off
setlocal EnableDelayedExpansion
if not defined END call "%~dp0..\..\lib\helper\setColors.cmd" >nul 2>&1
REM Dependency links: pstack and skills-mattpocock into SKILLS_DEST.
REM Installed means the entry is a reparse point, checked with fsutil.
REM Link with mklink /D, fall back to /J. Remove with rmdir, never rd /s.
REM Directory tests use a trailing backslash: "if exist "path\"".
REM A \NUL member test reports false for directories on this Windows build.

if "!SKILLS_DEST!"=="" goto :REFUSE_DEST
pushd "%~dp0..\.."
for %%I in ("%CD%") do set "REPO_ROOT=%%~fI"
goto :MENU

:REFUSE_DEST
call "%~dp0..\..\lib\helper\common.cmd" :Error Refused: SKILLS_DEST is blank in helper_custom.cmd. Please configure it before running Dependency links.
exit /b 1

:MENU
set "SRC_1=%CURSOR_PLUGINS%\pstack\skills"
set "DST_1=!SKILLS_DEST!\pstack"
set "KEY_1=CURSOR_PLUGINS"
set "SRC_2=%SKILLS_MATTPOCOCK%\skills"
set "DST_2=!SKILLS_DEST!\skills-mattpocock"
set "KEY_2=SKILLS_MATTPOCOCK"
set "CHOICE="
REM Main menu choice 1 installs both without a second prompt.
if "%~1"=="1" goto :INSTALL_BOTH
call :STATUS 1
call :STATUS 2
echo.
echo ========================================================
echo   Dependency links
echo ========================================================
echo Destination: "!SKILLS_DEST!"
echo.
echo   #   Dependency            Installed   Source
echo   --- --------------------- ----------- -----------------------------------
echo   1   pstack                !INST_color_1!!INST_1!        !SRC_1! %END%
echo   2   skills-mattpocock     !INST_color_2!!INST_2!        !SRC_2! %END%
echo.
echo   1. Install dependency 1, pstack
echo   2. Install dependency 2, skills-mattpocock
echo   A. Install both
echo   R. Remove a dependency link
echo   0. Back to main menu
echo.
echo Enter choice:
for /f "delims=" %%K in ('call "%~dp0..\..\lib\helper\common.cmd" :ReadKey') do set "CHOICE=%%K"
if not defined CHOICE goto :DONE
if "!CHOICE!"=="0" goto :DONE
if /i "!CHOICE!"=="A" goto :INSTALL_BOTH
if /i "!CHOICE!"=="R" goto :REMOVE_ONE
if "!CHOICE!"=="1" goto :INSTALL_1
if "!CHOICE!"=="2" goto :INSTALL_2
echo Invalid choice: "!CHOICE!".
goto :MENU

:STATUS
REM %1 = row index. Sets INST_<n> to yes, no or blank.
set "INST_color_%~1=%r%"
set "INST_%~1=no"
set "KVAL="
if "%~1"=="1" set "KVAL=%CURSOR_PLUGINS%"
if "%~1"=="2" set "KVAL=%SKILLS_MATTPOCOCK%"
if "!KVAL!"=="" (
    set "INST_%~1=blank"
    exit /b 0
)
if not exist "!DST_%~1!\" exit /b 0
fsutil reparsepoint query "!DST_%~1!" >nul 2>&1
if not errorlevel 1 (
  set "INST_%~1=yes"
  set "INST_color_%~1=%g%"
)
exit /b 0

:INSTALL_1
call :DO_INSTALL 1
goto :MENU

:INSTALL_2
call :DO_INSTALL 2
goto :MENU

:INSTALL_BOTH
call :DO_INSTALL 1
call :DO_INSTALL 2
goto :DONE

:DO_INSTALL
REM %1 = row index. Installs that dependency link when possible.
set "IDX=%~1"
set "KVAL="
if "%IDX%"=="1" set "KVAL=%CURSOR_PLUGINS%"
if "%IDX%"=="2" set "KVAL=%SKILLS_MATTPOCOCK%"
if "!KVAL!"=="" (
    echo Refused: !KEY_%IDX%! is blank in helper_custom.cmd.
    exit /b 0
)
if not exist "!SRC_%IDX%!\" (
    echo Refused: source "!SRC_%IDX%!" does not exist on disk.
    exit /b 0
)
if not exist "!SKILLS_DEST!\" mkdir "!SKILLS_DEST!" >nul 2>&1
call :STATUS %IDX%
if "!INST_%IDX%!"=="yes" (
    echo Already linked: !DST_%IDX%! - skipped.
    exit /b 0
)
if exist "!DST_%IDX%!\" (
    echo Refused: "!DST_%IDX%!" exists and is not a link - skipped.
    exit /b 0
)
mklink /D "!DST_%IDX%!" "!SRC_%IDX%!" >nul 2>&1
if errorlevel 1 mklink /J "!DST_%IDX%!" "!SRC_%IDX%!" >nul 2>&1
call :STATUS %IDX%
if "!INST_%IDX%!"=="yes" (
    echo Linked: !DST_%IDX%!
) else (
    call "%~dp0..\..\lib\helper\common.cmd" :Error link verification failed for "!DST_%IDX%!".
)
exit /b 0

:REMOVE_ONE
set "RPICK="
set /p "RPICK=Enter row number to remove [1-2]: "
if not defined RPICK goto :MENU
if "!RPICK!"=="1" goto :REM_1
if "!RPICK!"=="2" goto :REM_2
echo Invalid row number: "!RPICK!".
goto :MENU

:REM_1
set "RIDX=1"
goto :EXEC_REMOVE

:REM_2
set "RIDX=2"
goto :EXEC_REMOVE

:EXEC_REMOVE
call :STATUS %RIDX%
if not "!INST_%RIDX%!"=="yes" (
    echo Refused: "!DST_%RIDX%!" is not a link or does not exist; nothing removed.
    goto :MENU
)
rmdir "!DST_%RIDX%!"
if exist "!DST_%RIDX%!\" (
    call "%~dp0..\..\lib\helper\common.cmd" :Error could not remove "!DST_%RIDX%!".
    goto :MENU
)
echo Removed link: !DST_%RIDX%!
if exist "!SRC_%RIDX%!\" (
    echo Source intact: !SRC_%RIDX%!
) else (
    echo Warning: source missing after removal: !SRC_%RIDX%!
)
goto :MENU

:DONE
popd
exit /b 0
