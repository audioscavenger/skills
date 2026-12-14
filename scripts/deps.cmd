@echo off
setlocal EnableDelayedExpansion
REM Dependency links management script
REM Manages dependency links for pstack and skills-mattpocock.

pushd "%~dp0.."
for %%I in ("%CD%") do set "REPO_ROOT=%%~fI"

:MENU
echo.
echo ========================================================
echo   Dependency Links Manager
echo ========================================================
echo Destination root: "!SKILLS_DEST!"
echo.

REM Check blank keys
if "%SKILLS_DEST%"=="" (
    echo Refused: SKILLS_DEST is blank in helper_custom.cmd.
    goto :DONE
)

echo   #   Dependency            Source Path                          Installed
echo   --- --------------------- ------------------------------------ ---------

set "ROW=0"

REM Row 1: pstack
set /a "ROW+=1"
set "DEP_NAME_1=pstack"
set "DEP_SRC_1=%CURSOR_PLUGINS%\pstack"
set "DEP_DEST_1=%SKILLS_DEST%\pstack"
set "DEP_BLANK_1=%CURSOR_PLUGINS%"
set "DEP_KEY_NAME_1=CURSOR_PLUGINS"
call :CHECK_INSTALLED 1
echo   !ROW!   pstack                !DEP_SRC_1!                          !INSTALLED_1!

REM Row 2: skills-mattpocock
set /a "ROW+=1"
set "DEP_NAME_2=skills-mattpocock"
set "DEP_SRC_2=%SKILLS_MATTPOCOCK%\skills"
set "DEP_DEST_2=%SKILLS_DEST%\skills-mattpocock"
set "DEP_BLANK_2=%SKILLS_MATTPOCOCK%"
set "DEP_KEY_NAME_2=SKILLS_MATTPOCOCK"
call :CHECK_INSTALLED 2
echo   !ROW!   skills-mattpocock     !DEP_SRC_2!                          !INSTALLED_2!

echo.
echo   1. Install dependency 1 (pstack)
echo   2. Install dependency 2 (skills-mattpocock)
echo   A. Install all dependencies
echo   R. Remove a dependency link
echo   0. Back to main menu
echo.

set "CHOICE="
set /p "CHOICE=Enter choice: "
if "!CHOICE!"=="0" goto :DONE
if /i "!CHOICE!"=="A" goto :INSTALL_ALL
if /i "!CHOICE!"=="R" goto :REMOVE_ONE
if "!CHOICE!"=="1" goto :INSTALL_1
if "!CHOICE!"=="2" goto :INSTALL_2

echo Invalid choice: "!CHOICE!".
goto :MENU

:CHECK_INSTALLED
rem %1 = index
set "INSTALLED_%~1=no"
set "BLANK_VAL=!DEP_BLANK_%~1!"
if "!BLANK_VAL!"=="" set "INSTALLED_%~1=blank" & exit /b 0
if exist "!DEP_DEST_%~1!\NUL" (
    call "scripts\_link.cmd"
    call :LINK_VERIFY "!DEP_DEST_%~1!"
    if "!LINK_OK!"=="yes" set "INSTALLED_%~1=yes"
)
exit /b 0

:INSTALL_1
call :DO_INSTALL 1
goto :MENU

:INSTALL_2
call :DO_INSTALL 2
goto :MENU

:INSTALL_ALL
call :DO_INSTALL 1
call :DO_INSTALL 2
echo Install all dependencies complete.
goto :MENU

:DO_INSTALL
rem %1 = index
set "IDX=%~1"
set "BVAL=!DEP_BLANK_%IDX%!"
if "!BVAL!"=="" (
    echo Refused: !DEP_KEY_NAME_%IDX%! is blank in helper_custom.cmd. Please configure it before installing !DEP_NAME_%IDX%!.
    exit /b 0
)
if not exist "!BVAL!\NUL" (
    echo Error: Source path "!BVAL!" does not exist on disk.
    exit /b 0
)
if not exist "!SKILLS_DEST!\NUL" mkdir "!SKILLS_DEST!" >nul 2>&1

REM Check if already linked or installed
call :CHECK_INSTALLED %IDX%
set "CUR_STAT=!INSTALLED_%IDX%!"
if "!CUR_STAT!"=="yes" (
    echo "!DEP_NAME_%IDX%!" already installed - skipped.
    exit /b 0
)
if exist "!DEP_DEST_%IDX%!\NUL" (
    echo Error: "!DEP_DEST_%IDX%!" exists and is not a reparse point - skipped.
    exit /b 0
)

call "scripts\_link.cmd"
call :LINK_CREATE "!DEP_DEST_%IDX%!" "!DEP_SRC_%IDX%!"
call :CHECK_INSTALLED %IDX%
if "!INSTALLED_%IDX%!"=="yes" (
    echo Installed "!DEP_NAME_%IDX%!".
) else (
    echo Error: install of "!DEP_NAME_%IDX%!" failed verification.
)
exit /b 0

:REMOVE_ONE
set "RPICK="
set /p "RPICK=Enter row number to remove [1-2]: "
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
set "LDest=!DEP_DEST_%RIDX%!"
call "scripts\_link.cmd"
call :LINK_VERIFY "!LDest!"
if "!LINK_OK!"=="no" (
    echo Refused: "!LDest!" is not a link or does not exist; nothing removed.
    goto :MENU
)
call :LINK_REMOVE "!LDest!"
if errorlevel 1 (
    echo Error: failed to remove link "!LDest!".
) else (
    echo Removed link "!DEP_NAME_%RIDX%!".
)
goto :MENU

:DONE
popd
exit /b 0
