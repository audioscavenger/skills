@echo off
setlocal EnableDelayedExpansion

REM Resolve repository root from script directory
pushd "%~dp0" || exit /b 1

REM Refresh only the packaged skill before the wizard or menu runs.
set "CHANGELOG_SOURCE=.agents\skills\update-changelog\SKILL.md"
set "CHANGELOG_ASSET=skills\setup-update-changelog\assets\skills\update-changelog\SKILL.md"
if not exist "%CHANGELOG_SOURCE%" (
  echo Warning: missing "%CHANGELOG_SOURCE%". Skipping changelog sync.
) else if exist "%CHANGELOG_SOURCE%\" (
  echo Warning: "%CHANGELOG_SOURCE%" is a directory. Skipping changelog sync.
) else if exist "%CHANGELOG_ASSET%\" (
  echo Warning: "%CHANGELOG_ASSET%" is a directory. Skipping changelog sync.
) else (
  copy /b /y "%CHANGELOG_SOURCE%" "%CHANGELOG_ASSET%" >nul
  if errorlevel 1 (
    echo Warning: could not sync "%CHANGELOG_ASSET%".
  ) else (
    echo Synced "%CHANGELOG_ASSET%".
  )
)

REM 1. Load color settings quietly.
if exist "lib\helper\setColors.cmd" call "lib\helper\setColors.cmd" >nul 2>&1

REM 2. Ensure machine configuration file helper_custom.cmd exists. If absent, run first-launch wizard.
if not exist "helper_custom.cmd" goto :FIRST_LAUNCH_WIZARD
goto :LOAD_CONFIG

:FIRST_LAUNCH_WIZARD
echo.
echo ========================================================
echo   First-Launch Wizard: helper_custom.cmd Setup
echo ========================================================
echo helper_custom.cmd does not exist. Let's set up your environment.
echo Your answers will be saved to: helper_custom.cmd
echo.

REM --- Step 1: SKILLS_DEST ---
set "DEF_SKILLS_DEST="
if exist "%USERPROFILE%\.agents\skills" (
  set "DEF_SKILLS_DEST=%USERPROFILE%\.agents\skills"
) else if exist "%USERPROFILE%\.config\opencode\skills" (
  set "DEF_SKILLS_DEST=%USERPROFILE%\.config\opencode\skills"
) else if exist "%USERPROFILE%\.claude\skills" (
  set "DEF_SKILLS_DEST=%USERPROFILE%\.claude\skills"
) else (
  set "DEF_SKILLS_DEST=%USERPROFILE%\.agents\skills"
  if not exist "%USERPROFILE%\.agents\skills" mkdir "%USERPROFILE%\.agents\skills" >nul 2>&1
)

set "PROPOSED_SKILLS_DEST=!DEF_SKILLS_DEST!"
set "INPUT_SKILLS_DEST="
echo [1/4] SKILLS_DEST - Directory where deployed agent skills are linked.
set /p "INPUT_SKILLS_DEST=Enter SKILLS_DEST [!PROPOSED_SKILLS_DEST!]: "
if "!INPUT_SKILLS_DEST!"=="" set "INPUT_SKILLS_DEST=!PROPOSED_SKILLS_DEST!"

REM --- Step 2: REPO_ROOTS ---
for %%I in ("%~dp0..") do set "PARENT_DIR=%%~fI"
set "PROPOSED_REPO_ROOTS=!PARENT_DIR!"
set "INPUT_REPO_ROOTS="
echo.
echo [2/4] REPO_ROOTS - Parent folders containing repositories (comma-separated).
set /p "INPUT_REPO_ROOTS=Enter REPO_ROOTS [!PROPOSED_REPO_ROOTS!]: "
if "!INPUT_REPO_ROOTS!"=="" set "INPUT_REPO_ROOTS=!PROPOSED_REPO_ROOTS!"

REM --- Step 3: CURSOR_PLUGINS ---
set "DEF_CURSOR_PLUGINS="
set "ROOTS_LIST=!INPUT_REPO_ROOTS:,=" "!"
REM Prefer existing collections, otherwise clone under the first repository root.
set "FIRST_ROOT="
for %%R in ("!ROOTS_LIST!") do (
  if not defined FIRST_ROOT set "FIRST_ROOT=%%~R"
  if not defined DEF_CURSOR_PLUGINS if exist "%%~R\cursor-plugins\" set "DEF_CURSOR_PLUGINS=%%~R\cursor-plugins"
)
if not defined DEF_CURSOR_PLUGINS set "DEF_CURSOR_PLUGINS=!FIRST_ROOT!\cursor-plugins"
set "INPUT_CURSOR_PLUGINS="
echo.
echo [3/4] CURSOR_PLUGINS - Path to cursor-plugins repository or folder.
set /p "INPUT_CURSOR_PLUGINS=Enter CURSOR_PLUGINS [!DEF_CURSOR_PLUGINS!]: "
if "!INPUT_CURSOR_PLUGINS!"=="" set "INPUT_CURSOR_PLUGINS=!DEF_CURSOR_PLUGINS!"

REM --- Step 4: SKILLS_MATTPOCOCK ---
set "DEF_SKILLS_MATTPOCOCK="
for %%R in ("!ROOTS_LIST!") do (
  if not defined DEF_SKILLS_MATTPOCOCK if exist "%%~R\skills-mattpocock\" set "DEF_SKILLS_MATTPOCOCK=%%~R\skills-mattpocock"
)
if not defined DEF_SKILLS_MATTPOCOCK set "DEF_SKILLS_MATTPOCOCK=!FIRST_ROOT!\skills-mattpocock"
set "INPUT_SKILLS_MATTPOCOCK="
echo.
echo [4/4] SKILLS_MATTPOCOCK - Path to skills-mattpocock repository or folder.
set /p "INPUT_SKILLS_MATTPOCOCK=Enter SKILLS_MATTPOCOCK [!DEF_SKILLS_MATTPOCOCK!]: "
if "!INPUT_SKILLS_MATTPOCOCK!"=="" set "INPUT_SKILLS_MATTPOCOCK=!DEF_SKILLS_MATTPOCOCK!"

REM SKIP_REPOS default
set "INPUT_SKIP_REPOS=cursor-plugins,skills-mattpocock"

echo.
echo Writing configuration to helper_custom.cmd ...
(
  echo @echo off
  echo REM Generated once on first launch, then owned by the user.
  echo REM Fill the keys below. Leave a key empty until you set it.
  echo REM SKIP_REPOS default is cursor-plugins,skills-mattpocock.
  echo.
  echo set "SKILLS_DEST=!INPUT_SKILLS_DEST!"
  echo set "REPO_ROOTS=!INPUT_REPO_ROOTS!"
  echo set "CURSOR_PLUGINS=!INPUT_CURSOR_PLUGINS!"
  echo set "SKILLS_MATTPOCOCK=!INPUT_SKILLS_MATTPOCOCK!"
  echo set "SKIP_REPOS=!INPUT_SKIP_REPOS!"
) > helper_custom.cmd

echo First-launch configuration successfully written to helper_custom.cmd.
echo.

:LOAD_CONFIG
if not exist "helper_custom.cmd" (
  call "lib\helper\common.cmd" :Error helper_custom.cmd is missing and wizard failed.
  popd
  exit /b 1
)

REM Load user machine configuration
call "helper_custom.cmd"

echo --------------------------------------------------------
echo Skills Helper Environment
echo --------------------------------------------------------
echo Machine config loaded from: %~dp0helper_custom.cmd
echo SKILLS_DEST    : "%SKILLS_DEST%"
echo REPO_ROOTS     : "%REPO_ROOTS%"
echo CURSOR_PLUGINS : "%CURSOR_PLUGINS%"
echo SKILLS_MATTPOCOCK: "%SKILLS_MATTPOCOCK%"
echo SKIP_REPOS     : "%SKIP_REPOS%"
echo --------------------------------------------------------

REM Refresh each configured collection once per launch, independently.
call :SYNC_COLLECTION CURSOR_PLUGINS https://github.com/cursor/plugins.git
call :SYNC_COLLECTION SKILLS_MATTPOCOCK https://github.com/mattpocock/skills.git

:MENU_LOOP
echo.
echo ========================================================
echo   Skills Helper Menu
echo ========================================================
echo   1. Link both collections to "!SKILLS_DEST!"
echo   2. INSTALL skills to       !SKILLS_DEST!
echo   3. Wire a repository
echo   4. Manage individual collection links
echo   5. Configure yt-transcript
echo   0. Exit
echo.

set "CHOICE="
echo Enter choice [0-5]:
for /f "delims=" %%K in ('call "lib\helper\common.cmd" :ReadKey') do set "CHOICE=%%K"
if not defined CHOICE goto :EXIT

if "!CHOICE!"=="0" goto :EXIT
if "!CHOICE!"=="1" goto :ACTION_DEPS
if "!CHOICE!"=="2" goto :ACTION_INSTALLER
if "!CHOICE!"=="3" goto :ACTION_WIRE
if "!CHOICE!"=="4" goto :ACTION_DEPS

if "!CHOICE!"=="5" goto :ACTION_YT_TRANSCRIPT

echo Invalid choice: "!CHOICE!". Please select 0 to 5.
goto :MENU_LOOP

:ACTION_YT_TRANSCRIPT
if exist "scripts\helper\yt-transcript.cmd" (
  call "scripts\helper\yt-transcript.cmd"
) else (
  echo scripts\helper\yt-transcript.cmd not found.
)
goto :MENU_LOOP

:ACTION_INSTALLER
if "%SKILLS_DEST%"=="" (
  echo Refused: SKILLS_DEST is blank in helper_custom.cmd. Please configure SKILLS_DEST before running Link skills to the destination.
  goto :MENU_LOOP
)
if exist "scripts\helper\installer.cmd" (
  call "scripts\helper\installer.cmd"
) else (
  echo scripts\helper\installer.cmd not found.
)
goto :MENU_LOOP

:ACTION_WIRE
if "%REPO_ROOTS%"=="" (
  echo Refused: REPO_ROOTS is blank in helper_custom.cmd. Please configure REPO_ROOTS before running Wire a repository.
  goto :MENU_LOOP
)
if exist "scripts\helper\wire.cmd" (
  call "scripts\helper\wire.cmd"
) else (
  echo scripts\helper\wire.cmd not found.
)
goto :MENU_LOOP

:ACTION_DEPS
if "%SKILLS_DEST%"=="" (
  echo Refused: SKILLS_DEST is blank in helper_custom.cmd. Please configure SKILLS_DEST before running Dependency links.
  goto :MENU_LOOP
)
if exist "scripts\helper\deps.cmd" (
  call "scripts\helper\deps.cmd" "!CHOICE!"
) else (
  echo scripts\helper\deps.cmd not found.
)
goto :MENU_LOOP

:SYNC_COLLECTION
REM Pass the key, so CALL does not expand the configured path a second time.
set "COLLECTION=!%~1!"
if not defined COLLECTION (
  echo Warning: %~1 is blank in helper_custom.cmd. Skipping collection.
  exit /b 1
)
if not exist "!COLLECTION!\" (
  git clone "%~2" "!COLLECTION!"
  if errorlevel 1 goto :SYNC_FAILED
  exit /b 0
)
REM Git would otherwise search parent directories for a repository.
if not exist "!COLLECTION!\.git" (
  echo Warning: "!COLLECTION!" is not a Git checkout. Skipping pull.
  exit /b 1
)
REM Verify HEAD so an unborn branch leaves BEFORE empty.
set "BEFORE="
set "AFTER="
set "UPDATES="
for /f "delims=" %%H in ('git -C "!COLLECTION!" rev-parse --verify HEAD 2^>nul') do set "BEFORE=%%H"
git -C "!COLLECTION!" pull --ff-only --no-rebase --no-autostash >nul 2>&1
if errorlevel 1 goto :SYNC_FAILED
for /f "delims=" %%H in ('git -C "!COLLECTION!" rev-parse --verify HEAD 2^>nul') do set "AFTER=%%H"
if not defined BEFORE (
  if not defined AFTER goto :SYNC_FAILED
  for /f "delims=" %%U in ('git -C "!COLLECTION!" rev-list --count !AFTER! 2^>nul') do set "UPDATES=%%U"
  if not defined UPDATES goto :SYNC_FAILED
  echo success: !UPDATES! updates.
) else if "!BEFORE!"=="!AFTER!" (
  echo Already up to date.
) else (
  for /f "delims=" %%U in ('git -C "!COLLECTION!" rev-list --count !BEFORE!..!AFTER! 2^>nul') do set "UPDATES=%%U"
  if not defined UPDATES goto :SYNC_FAILED
  echo success: !UPDATES! updates.
)
exit /b 0

:SYNC_FAILED
echo Warning: could not update %~1 at "!COLLECTION!".
exit /b 1

:EXIT
popd
exit /b 0
