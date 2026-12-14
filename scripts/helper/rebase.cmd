@echo off
setlocal EnableDelayedExpansion
REM Rebase the skills-mattpocock fork onto upstream/main, once per day.
for %%I in ("%~dp0..\..") do set "REPO_ROOT=%%~fI"
if exist "%REPO_ROOT%\lib\helper\get_date_format.cmd" call "%REPO_ROOT%\lib\helper\get_date_format.cmd" >nul 2>&1
if "%SKILLS_MATTPOCOCK%"=="" goto :FAIL_BLANK
if not exist "%SKILLS_MATTPOCOCK%\" goto :FAIL_MISSING
if exist "%REPO_ROOT%\helper.rebase.%GOOD_DATE%" goto :ALREADY
git -C "%SKILLS_MATTPOCOCK%" checkout -- . >nul 2>&1
if errorlevel 1 goto :FAIL_CHECKOUT
git -C "%SKILLS_MATTPOCOCK%" fetch upstream >nul 2>&1
if errorlevel 1 goto :FAIL_FETCH
git -C "%SKILLS_MATTPOCOCK%" rebase upstream/main >nul 2>&1
if errorlevel 1 goto :FAIL_REBASE
echo:>"%REPO_ROOT%\helper.rebase.%GOOD_DATE%"
echo Rebase complete: fork rebased onto upstream/main.
exit /b 0

:ALREADY
echo Rebase already ran today: helper.rebase.%GOOD_DATE%
exit /b 0

:FAIL_BLANK
echo Refused: SKILLS_MATTPOCOCK is blank in helper_custom.cmd.
exit /b 1

:FAIL_MISSING
echo Refused: SKILLS_MATTPOCOCK not found: "%SKILLS_MATTPOCOCK%"
exit /b 1

:FAIL_CHECKOUT
echo Rebase failed at checkout step.
exit /b 1

:FAIL_FETCH
echo Rebase failed at fetch step.
exit /b 1

:FAIL_REBASE
echo Rebase failed at rebase step.
exit /b 1
