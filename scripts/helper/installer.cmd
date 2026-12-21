@echo off
setlocal EnableDelayedExpansion
if not defined END call "%~dp0..\..\lib\helper\setColors.cmd" >nul 2>&1
REM Installer: table over SKILLS_DEST. Rows are dirs in skills\ with SKILL.md.
REM Installed = entry at SKILLS_DEST\<name> is a reparse point (fsutil check).
REM Install: mklink /D, fallback /J. Remove: rmdir link only, verify source.

if "!SKILLS_DEST!"=="" goto :REFUSE_BLANK
if not exist "!SKILLS_DEST!\" mkdir "!SKILLS_DEST!" >nul 2>&1
pushd "%~dp0..\.."
for %%I in ("%CD%") do set "REPO_ROOT=%%~fI"
goto :MENU

:REFUSE_BLANK
call "%~dp0..\..\lib\helper\common.cmd" :Error Refused: SKILLS_DEST is blank in helper_custom.cmd. Please configure SKILLS_DEST before running Link skills to the destination.
exit /b 1

:MENU
set "SKILL_COUNT=0"
set "CHOICE="
for /D %%D in ("skills\*") do if exist "%%D\SKILL.md" set /a "SKILL_COUNT+=1"
if "!SKILL_COUNT!"=="0" goto :NO_SKILLS
echo.
echo ========================================================
echo   Installer - link skills to destination
echo ========================================================
echo Destination: "!SKILLS_DEST!"
echo.
echo   #   Skill                      Installed
echo   --- -------------------------- ---------
set "ROW=0"
for /D %%D in ("skills\*") do call :ROW_ITEM "%%D"
echo.
echo   A. Install all missing skills
echo   R. Remove a skill link
echo   0. Back to main menu
echo.
echo Enter choice:
for /f "delims=" %%K in ('call "%~dp0..\..\lib\helper\common.cmd" :ReadKey') do set "CHOICE=%%K"
if not defined CHOICE goto :DONE
if "!CHOICE!"=="0" goto :DONE
if /i "!CHOICE!"=="A" goto :INSTALL_ALL
if /i "!CHOICE!"=="R" goto :REMOVE_ONE
call set "TARGET_NAME=%%SKILL_!CHOICE!%%"
if "!TARGET_NAME!"=="" goto :BAD_PICK
if !CHOICE! GTR !ROW! goto :BAD_PICK
call :DO_INSTALL "!TARGET_NAME!"
goto :MENU
:BAD_PICK
echo Invalid choice: "!CHOICE!".
goto :MENU
:NO_SKILLS
echo No skill directories with SKILL.md found in skills\.
goto :DONE

:ROW_ITEM
REM %1 = skills\<name> path. Prints one table row and stores SKILL_<n>.
if exist "%~1\SKILL.md" call :ROW_PRINT "%~1"
exit /b 0

:ROW_PRINT
set /a "ROW+=1"
set "SKILL_!ROW!=%~nx1"
call :IS_INSTALLED "%~nx1"
echo   !ROW!   %~nx1         !INSTALLED!
exit /b 0

:INSTALL_ALL
for /D %%D in ("skills\*") do call :INSTALL_ROW "%%D"
echo Install all complete.
goto :DONE

:INSTALL_ROW
REM %1 = skills\<name> path from for /D. Installs only dirs holding SKILL.md.
if exist "%~1\SKILL.md" call :DO_INSTALL "%~nx1"
exit /b 0

:REMOVE_ONE
set "RPICK="
set /p "RPICK=Enter row number to remove: "
if not defined RPICK goto :MENU
call set "RNAME2=%%SKILL_!RPICK!%%"
if "!RNAME2!"=="" goto :BAD_REMOVE
if !RPICK! GTR !ROW! goto :BAD_REMOVE
set "LINK_PATH=!SKILLS_DEST!\!RNAME2!"
fsutil reparsepoint query "!LINK_PATH!" >nul 2>&1
if errorlevel 1 goto :REMOVE_NOT_LINK
rmdir "!LINK_PATH!"
if errorlevel 1 goto :REMOVE_FAIL
if exist "skills\!RNAME2!\SKILL.md" echo Removed link "!RNAME2!". Source skills\!RNAME2!\SKILL.md still exists.
if not exist "skills\!RNAME2!\SKILL.md" echo Removed link "!RNAME2!". WARNING source skills\!RNAME2!\SKILL.md missing.
goto :MENU
:REMOVE_NOT_LINK
echo Refused: "!LINK_PATH!" is not a link; nothing removed.
goto :MENU
:BAD_REMOVE
echo Invalid row number: "!RPICK!".
goto :MENU
:REMOVE_FAIL
call "%~dp0..\..\lib\helper\common.cmd" :Error failed to remove link "!LINK_PATH!".
goto :MENU

:IS_INSTALLED
REM %1 = name. Sets INSTALLED=yes when dest entry is a reparse point.
set "INSTALLED=no"
if exist "!SKILLS_DEST!\%~1\SKILL.md" call :IS_INSTALLED_CHECK "%~1"
exit /b 0

:IS_INSTALLED_CHECK
fsutil reparsepoint query "!SKILLS_DEST!\%~1" >nul 2>&1
if not errorlevel 1 set "INSTALLED=yes"
exit /b 0

:DO_INSTALL
REM %1 = name. Skips when already a reparse point; verifies after creating.
set "INAME=%~1"
call :IS_INSTALLED "!INAME!"
if "!INSTALLED!"=="yes" call :DI_REPORT_ALREADY
if "!INSTALLED!"=="no" call :DI_DO_MKLINK
exit /b 0

:DI_REPORT_ALREADY
echo "!INAME!" already installed - skipped.
exit /b 0

:DI_NOT_LINK
call "%~dp0..\..\lib\helper\common.cmd" :Error "!SKILLS_DEST!\!INAME!" exists and is not a link - skipped.
exit /b 0

:DI_DO_MKLINK
REM Plain-dir gate uses SKILL.md member test: NUL member fails through a link.
if exist "!SKILLS_DEST!\!INAME!\SKILL.md" call :DI_NOT_LINK
if not exist "!SKILLS_DEST!\!INAME!\SKILL.md" call :DI_MKLINK
exit /b 0

:DI_MKLINK
mklink /D "!SKILLS_DEST!\!INAME!" "!REPO_ROOT!\skills\!INAME!" >nul 2>&1
if errorlevel 1 mklink /J "!SKILLS_DEST!\!INAME!" "!REPO_ROOT!\skills\!INAME!" >nul 2>&1
call :DI_VERIFY
exit /b 0

:DI_VERIFY
call :IS_INSTALLED "!INAME!"
if "!INSTALLED!"=="yes" echo Installed "!INAME!".
if "!INSTALLED!"=="no" call "%~dp0..\..\lib\helper\common.cmd" :Error install of "!INAME!" failed verification - reparse point check failed.
exit /b 0

:DONE
popd
exit /b 0
