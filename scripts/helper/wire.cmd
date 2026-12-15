@echo off
setlocal EnableDelayedExpansion

if "%REPO_ROOTS%"=="" (
    echo Refused: REPO_ROOTS is blank in helper_custom.cmd.
    exit /b 1
)
if "%SKILLS_DEST%"=="" (
    echo Refused: SKILLS_DEST is blank in helper_custom.cmd.
    exit /b 1
)
if "%CURSOR_PLUGINS%"=="" (
    echo Refused: CURSOR_PLUGINS is blank in helper_custom.cmd.
    exit /b 1
)

echo ==================================================
echo  Wire a repository
echo ==================================================
set /a COUNT=0

REM Split the comma-separated roots into quoted items, so a root with a space stays one item.
set "ROOTS_LIST=%REPO_ROOTS:,=" "%"
for %%R in ("%ROOTS_LIST%") do (
    if exist "%%~R" (
        for /d %%D in ("%%~R\*") do (
            set "FOLDER_NAME=%%~nxD"
            set "SKIP=0"
            for %%S in (%SKIP_REPOS%) do (
                if /i "!FOLDER_NAME!"=="%%S" set "SKIP=1"
            )
            if "!SKIP!"=="0" (
                if exist "%%~fD\.git" (
                    set /a COUNT+=1
                    set "REPO_PATH[!COUNT!]=%%~fD"
                    set "REPO_LABEL[!COUNT!]=%%~nxD"
                    echo   !COUNT!. %%~nxD
                )
            )
        )
    )
)

if %COUNT%==0 (
    echo [ERROR] No repositories with .git found in REPO_ROOTS - skipping [%SKIP_REPOS%].
    exit /b 0
)

echo   0. Back to menu
echo.
set "CHOICE="
set /p "CHOICE=Enter repo number (0-%COUNT%): "
if not defined CHOICE exit /b 0

if "%CHOICE%"=="0" exit /b 0
if not defined REPO_PATH[%CHOICE%] (
    echo [ERROR] Invalid selection.
    exit /b 1
)

set "TARGET_REPO=!REPO_PATH[%CHOICE%]!"
set "TARGET_SKILLS=!TARGET_REPO!\.agents\skills"
set "TARGET_AGENTS=!TARGET_REPO!\.agents\agents"
set "IS_GIT_REPO=0"
set "SKILLS_IGNORED="
set "AGENTS_IGNORED="
set "DEFAULT_BRANCH="
set "CUR_BRANCH="

if exist "!TARGET_REPO!\.git" (
    set "IS_GIT_REPO=1"
    set "DEFAULT_BRANCH="
    for /f "delims=" %%B in ('git -C "!TARGET_REPO!" symbolic-ref --short refs/remotes/origin/HEAD 2^>nul') do set "DEFAULT_BRANCH=%%B"
    if defined DEFAULT_BRANCH set "DEFAULT_BRANCH=!DEFAULT_BRANCH:origin/=!"
    if not defined DEFAULT_BRANCH (
        git -C "!TARGET_REPO!" rev-parse --verify --quiet main >nul 2>&1 && set "DEFAULT_BRANCH=main"
    )
    if not defined DEFAULT_BRANCH (
        git -C "!TARGET_REPO!" rev-parse --verify --quiet master >nul 2>&1 && set "DEFAULT_BRANCH=master"
    )
    if not defined DEFAULT_BRANCH (
        echo   [ERROR] No default branch found: no origin/HEAD, no local main or master.
        exit /b 1
    )

    for /f "delims=" %%B in ('git -C "!TARGET_REPO!" rev-parse --abbrev-ref HEAD 2^>nul') do set "CUR_BRANCH=%%B"
    if /i not "!CUR_BRANCH!"=="!DEFAULT_BRANCH!" (
        echo Refused: Repository '!TARGET_REPO!' is on branch '!CUR_BRANCH!', expected default branch '!DEFAULT_BRANCH!'. Change nothing.
        exit /b 1
    )
)

git -C "!TARGET_REPO!" check-ignore -q ".agents" 2>nul && set "SKILLS_IGNORED=1"
git -C "!TARGET_REPO!" check-ignore -q "AGENTS.md" 2>nul && set "AGENTS_IGNORED=1"

set "SOURCE_AGENT=lib\agent-section.md"
set "TARGET_AGENT=!TARGET_REPO!\AGENTS.md"
set "MP_MARKER=## Engineering Principles"
set "DEST_DOC=!SKILLS_DEST:\=/!"

REM The section carries the same destination token as the principles document.
powershell -NoProfile -Command ^
    "$target = '!TARGET_AGENT!';" ^
    "$source = '%SOURCE_AGENT%';" ^
    "$marker = [regex]::Escape('%MP_MARKER%');" ^
    "$addition = (Get-Content -Raw -Encoding UTF8 $source).Trim();" ^
    "$addition = $addition -replace '@SKILLS_DEST@', '!DEST_DOC!';" ^
    "$base = '';" ^
    "if (Test-Path -LiteralPath $target) {" ^
    "  $content = Get-Content -Raw -Encoding UTF8 $target;" ^
    "  if ($content -match ('(?ms)\r?\n?' + $marker + '.*$')) {" ^
    "    $base = ($content -replace ('(?ms)\r?\n?' + $marker + '.*$'), '').TrimEnd();" ^
    "  } else {" ^
    "    $base = $content.TrimEnd();" ^
    "  }" ^
    "}" ^
    "$newContent = if ($base.Length -gt 0) { $base + \"`r`n`r`n\" + $addition + \"`r`n\" } else { $addition + \"`r`n\" };" ^
    "[System.IO.File]::WriteAllText($target, $newContent, (New-Object System.Text.UTF8Encoding($false)))"

if not exist "!TARGET_REPO!\docs" mkdir "!TARGET_REPO!\docs"
powershell -NoProfile -Command ^
    "$doc = Get-Content -Raw -Encoding UTF8 'lib/engineering-principles.md';" ^
    "$doc = $doc -replace '@SKILLS_DEST@', '!DEST_DOC!';" ^
    "[System.IO.File]::WriteAllText('!TARGET_REPO!\docs\engineering-principles.md', $doc, (New-Object System.Text.UTF8Encoding($false)))"

if not exist "!TARGET_AGENTS!" mkdir "!TARGET_AGENTS!"
if "%CURSOR_PLUGINS%"=="" (
    echo [WARN] CURSOR_PLUGINS is blank; skipping agent copy.
) else if exist "%CURSOR_PLUGINS%\pstack\agents" (
    for %%F in ("%CURSOR_PLUGINS%\pstack\agents\*") do (
        copy /y "%%F" "!TARGET_AGENTS!\" >nul
    )
)

if not exist "!TARGET_SKILLS!" mkdir "!TARGET_SKILLS!"

:: 1. For each skill name linked in SKILLS_DEST (an entry there that fsutil reparsepoint query accepts), delete <repo>\.agents\skills\<name> when it exists
if exist "%SKILLS_DEST%\" (
    for /d %%D in ("%SKILLS_DEST%\*") do (
        fsutil reparsepoint query "%%~fD" >nul 2>&1
        if not errorlevel 1 (
            set "SKILL_NAME=%%~nxD"
            if exist "!TARGET_SKILLS!\!SKILL_NAME!\" (
                rd /s /q "!TARGET_SKILLS!\!SKILL_NAME!"
                echo   Removed destination-linked skill copy: !SKILL_NAME!
            ) else if exist "!TARGET_SKILLS!\!SKILL_NAME!" (
                del /f /q "!TARGET_SKILLS!\!SKILL_NAME!"
                echo   Removed destination-linked skill file: !SKILL_NAME!
            )
        )
    )
)

:: 2. Remove a legacy in-repo clone at <repo>\.agents\skills\cursor-plugins (plain directory)
if exist "!TARGET_SKILLS!\cursor-plugins\" (
    rd /s /q "!TARGET_SKILLS!\cursor-plugins"
    echo   Removed legacy in-repo clone: cursor-plugins
)

:: 3. Remove legacy pstack submodule
set "PSTACK_SUBPATH=.agents/skills/cursor-plugins"
set "SUBMODE="
if "!IS_GIT_REPO!"=="1" (
    git -C "!TARGET_REPO!" ls-files -s -- "%PSTACK_SUBPATH%" 2>nul | findstr /B /C:"160000" >nul 2>&1 && set "SUBMODE=gitlink"
    if not defined SUBMODE (
        if exist "!TARGET_REPO!\.gitmodules" (
            findstr /C:"%PSTACK_SUBPATH%" "!TARGET_REPO!\.gitmodules" >nul 2>&1 && set "SUBMODE=stale"
        )
    )
    if not defined SUBMODE (
        if exist "!TARGET_REPO!\%PSTACK_SUBPATH%\" set "SUBMODE=plain"
    )
)
if "!SUBMODE!"=="gitlink" (
    git -C "!TARGET_REPO!" submodule deinit -f -- "%PSTACK_SUBPATH%" 2>nul
    git -C "!TARGET_REPO!" rm -f -- "%PSTACK_SUBPATH%" 2>nul
    if exist "!TARGET_REPO!\%PSTACK_SUBPATH%\" rd /s /q "!TARGET_REPO!\%PSTACK_SUBPATH%"
    if exist "!TARGET_REPO!\.git\modules\%PSTACK_SUBPATH%" rd /s /q "!TARGET_REPO!\.git\modules\%PSTACK_SUBPATH%"
    if exist "!TARGET_REPO!\.gitmodules" (
        findstr /C:"%PSTACK_SUBPATH%" "!TARGET_REPO!\.gitmodules" >nul 2>&1 && git -C "!TARGET_REPO!" config -f "!TARGET_REPO!\.gitmodules" --remove-section "submodule.%PSTACK_SUBPATH%" 2>nul
    )
    echo   Removed legacy pstack submodule: %PSTACK_SUBPATH%
) else if "!SUBMODE!"=="stale" (
    git -C "!TARGET_REPO!" config -f "!TARGET_REPO!\.gitmodules" --remove-section "submodule.%PSTACK_SUBPATH%" 2>nul
    if exist "!TARGET_REPO!\%PSTACK_SUBPATH%\" rd /s /q "!TARGET_REPO!\%PSTACK_SUBPATH%"
    echo   Removed stale submodule entry: %PSTACK_SUBPATH%
) else if "!SUBMODE!"=="plain" (
    if exist "!TARGET_REPO!\%PSTACK_SUBPATH%\" rd /s /q "!TARGET_REPO!\%PSTACK_SUBPATH%"
    echo   Removed plain legacy path: %PSTACK_SUBPATH%
)
if exist "!TARGET_REPO!\.gitmodules" (
    for %%F in ("!TARGET_REPO!\.gitmodules") do if %%~zF==0 del /f /q "!TARGET_REPO!\.gitmodules"
)

:: 4. Remove retired shortlist skill folders
for %%S in (principle-subtract-before-you-add principle-outcome-oriented-execution principle-model-the-domain principle-make-operations-idempotent principle-type-system-discipline principle-boundary-discipline principle-foundational-thinking principle-minimize-reader-load principle-fix-root-causes principle-separate-before-serializing-shared-state no-comments) do (
    if exist "!TARGET_SKILLS!\%%S\" (
        rd /s /q "!TARGET_SKILLS!\%%S"
        echo   Removed retired shortlist folder: %%S
    )
)

set "COMMITTED=0"
if "!IS_GIT_REPO!"=="1" (
    if defined SKILLS_IGNORED (
        echo [WARN] .agents is gitignored here; skills stay untracked.
    ) else (
        git -C "!TARGET_REPO!" add -- ".agents"
    )
    REM A tracked .gitmodules that cleanup modified or deleted must be staged too,
    REM or the tree stays dirty after a commit that reported success.
    git -C "!TARGET_REPO!" ls-files --error-unmatch ".gitmodules" >nul 2>&1
    if not errorlevel 1 git -C "!TARGET_REPO!" add -- ".gitmodules"
    if defined AGENTS_IGNORED (
        echo [WARN] AGENTS.md is gitignored here; pointer stays untracked.
    ) else (
        git -C "!TARGET_REPO!" add -- "AGENTS.md"
        git -C "!TARGET_REPO!" check-ignore -q "docs/engineering-principles.md" 2>nul
        if errorlevel 1 (
            git -C "!TARGET_REPO!" add -- "docs/engineering-principles.md"
        ) else (
            git -C "!TARGET_REPO!" add -f -- "docs/engineering-principles.md"
        )
    )
    git -C "!TARGET_REPO!" diff --cached --quiet
    if errorlevel 1 (
        git -C "!TARGET_REPO!" commit --no-verify -m "Engineering Principles, Coder Routing & Stack Craft UPDATED"
        set "COMMITTED=1"
    ) else (
        echo Nothing stageable - no changes to commit.
    )
)

echo Repo wired: !TARGET_REPO!
echo What changed: AGENTS.md updated, engineering-principles.md written, agent files synced.
if "!COMMITTED!"=="1" (
    echo Commit: Committed successfully.
) else (
    echo Commit: Skipped / nothing to commit.
)
exit /b 0
