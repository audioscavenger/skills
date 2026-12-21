@echo off
setlocal EnableDelayedExpansion
REM yt-transcript preset: detects browser profiles, asks for the profile folder,
REM asks how to point at Faster-Whisper-XXL, then writes the user config only.
REM The machine file helper_custom.cmd is never touched.

REM Per-run values, cleared before any prompt so a previous run cannot leak.
set "FOUND_COUNT=0"
set "DEFAULT_BROWSER="
set "DEFAULT_PROFILE="
set "PROFILE_PATH="
set "BROWSER_NAME="
set "WHISPER_CHOICE="
set "WHISPER_PATH="
set "WHISPER_DEST="
set "SEVENZIP="
set "CURL="
set "WHISPER_URL=https://github.com/Purfview/whisper-standalone-win/releases/download/Faster-Whisper-XXL/Faster-Whisper-XXL_r245.4_windows.7z"
set "YT_BROWSER_NAME="
set "YT_BROWSER_PROFILE="
set "YT_WHISPER_SET="
set "YT_WHISPER_BIN="
set "YT_FFMPEG_SET="
set "YT_FFMPEG_BIN="

REM 1. Browser profiles from the well-known locations, first found is default.
echo ========================================================
echo   Configure yt-transcript
echo ========================================================
echo.
echo Browser profiles found:
call :SCAN_FIREFOX firefox "%APPDATA%\Mozilla\Firefox\Profiles"
call :SCAN_CHROMIUM chrome "%LOCALAPPDATA%\Google\Chrome\User Data"
call :SCAN_CHROMIUM chromium "%LOCALAPPDATA%\Chromium\User Data"
call :SCAN_CHROMIUM edge "%LOCALAPPDATA%\Microsoft\Edge\User Data"
if "!FOUND_COUNT!"=="0" echo   none found
echo.
echo yt-dlp needs the signed-in YouTube cookies stored in the browser profile, and YouTube refuses caption requests without them.
if defined DEFAULT_PROFILE echo Default profile: "!DEFAULT_PROFILE!"
if defined DEFAULT_BROWSER echo Default browser: !DEFAULT_BROWSER!
echo.
set "PROFILE_PATH="
set /p "PROFILE_PATH=Profile folder path [Enter for default]: "
if not defined PROFILE_PATH set "PROFILE_PATH=!DEFAULT_PROFILE!"
if not defined PROFILE_PATH (
    echo Error: no browser profile path given. Nothing written.
    goto :ABORT
)
REM Pick the browser whose data folder holds the pasted path.
set "PATH_LEFT=!PROFILE_PATH!"
set "PATH_TEST=!PATH_LEFT:Mozilla\Firefox=!"
if not "!PATH_TEST!"=="!PATH_LEFT!" set "BROWSER_NAME=firefox"
set "PATH_TEST=!PATH_LEFT:Google\Chrome=!"
if not "!PATH_TEST!"=="!PATH_LEFT!" set "BROWSER_NAME=chrome"
set "PATH_TEST=!PATH_LEFT:Chromium=!"
if not "!PATH_TEST!"=="!PATH_LEFT!" set "BROWSER_NAME=chromium"
set "PATH_TEST=!PATH_LEFT:Microsoft\Edge=!"
if not "!PATH_TEST!"=="!PATH_LEFT!" set "BROWSER_NAME=edge"
if not defined BROWSER_NAME set "BROWSER_NAME=!DEFAULT_BROWSER!"
if not defined BROWSER_NAME set "BROWSER_NAME=firefox"
set "YT_BROWSER_NAME=!BROWSER_NAME!"
set "YT_BROWSER_PROFILE=!PROFILE_PATH!"

REM 2. Whisper setup: existing executable, download, or skip.
:WHISPER_MENU
echo.
echo Whisper setup (Faster-Whisper-XXL):
echo   1. Existing executable path
echo   2. Download pinned Faster-Whisper-XXL archive (about 9 GB unpacked)
echo   3. Skip
echo.
set "WHISPER_CHOICE="
set /p "WHISPER_CHOICE=Enter choice [1-3]: "
if not defined WHISPER_CHOICE (
    echo No whisper choice given. Nothing written.
    goto :ABORT
)
if "!WHISPER_CHOICE!"=="1" goto :WHISPER_EXISTING
if "!WHISPER_CHOICE!"=="2" goto :WHISPER_DOWNLOAD
if "!WHISPER_CHOICE!"=="3" goto :WRITE_CONFIG
echo Invalid choice: "!WHISPER_CHOICE!".
goto :WHISPER_MENU

:WHISPER_EXISTING
set "WHISPER_PATH="
set /p "WHISPER_PATH=Full path to faster-whisper-xxl.exe: "
if not defined WHISPER_PATH (
    echo Error: no executable path given. Nothing written.
    goto :ABORT
)
if not exist "!WHISPER_PATH!" (
    echo Error: "!WHISPER_PATH!" does not exist. Nothing written.
    goto :ABORT
)
if exist "!WHISPER_PATH!\" (
    echo Error: "!WHISPER_PATH!" is a folder, expected faster-whisper-xxl.exe. Nothing written.
    goto :ABORT
)
set "YT_WHISPER_SET=1"
set "YT_WHISPER_BIN=!WHISPER_PATH!"
goto :WRITE_CONFIG

:WHISPER_DOWNLOAD
REM 7-Zip is required before any download starts: PATH first, then Program Files.
for /f "delims=" %%Z in ('where 7z.exe 2^>nul') do if not defined SEVENZIP set "SEVENZIP=%%~fZ"
if not defined SEVENZIP if exist "%ProgramFiles%\7-Zip\7z.exe" set "SEVENZIP=%ProgramFiles%\7-Zip\7z.exe"
if not defined SEVENZIP if exist "%ProgramFiles(x86)%\7-Zip\7z.exe" set "SEVENZIP=%ProgramFiles(x86)%\7-Zip\7z.exe"
if not defined SEVENZIP (
    echo 7-Zip was not found on PATH or in Program Files.
    set /p "SEVENZIP=Full path to 7z.exe: "
)
if not defined SEVENZIP (
    echo Error: 7-Zip is required; download was not started. Nothing written.
    goto :ABORT
)
if not exist "!SEVENZIP!" (
    echo Error: "!SEVENZIP!" does not exist; download was not started. Nothing written.
    goto :ABORT
)
for /f "delims=" %%C in ('where curl.exe 2^>nul') do if not defined CURL set "CURL=%%~fC"
if not defined CURL (
    echo Error: curl.exe was not found on PATH; download was not started. Nothing written.
    goto :ABORT
)
set "WHISPER_DEST="
echo Faster-Whisper-XXL with models needs about 9 GB unpacked.
set /p "WHISPER_DEST=Destination folder (required): "
if not defined WHISPER_DEST (
    echo Error: a destination folder is required; download was not started. Nothing written.
    goto :ABORT
)
if not exist "!WHISPER_DEST!\" mkdir "!WHISPER_DEST!" >nul 2>&1
if not exist "!WHISPER_DEST!\" (
    echo Error: could not create "!WHISPER_DEST!". Nothing written.
    goto :ABORT
)
set "WHISPER_ARCHIVE=!WHISPER_DEST!\Faster-Whisper-XXL_r245.4_windows.7z"
echo Downloading pinned Faster-Whisper-XXL archive...
"!CURL!" -L --fail --output "!WHISPER_ARCHIVE!" "!WHISPER_URL!"
if errorlevel 1 (
    if exist "!WHISPER_ARCHIVE!" del /f /q "!WHISPER_ARCHIVE!" >nul 2>&1
    echo Error: download failed. Nothing written.
    goto :ABORT
)
if not exist "!WHISPER_ARCHIVE!" (
    echo Error: archive missing after download. Nothing written.
    goto :ABORT
)
echo Extracting archive into "!WHISPER_DEST!"...
"!SEVENZIP!" x "!WHISPER_ARCHIVE!" -o"!WHISPER_DEST!" -y
if errorlevel 1 (
    echo Error: extraction failed. Archive kept at "!WHISPER_ARCHIVE!".
    goto :ABORT
)
set "EXTRACTED_WHISPER="
for /f "delims=" %%F in ('dir /b /s "!WHISPER_DEST!\faster-whisper-xxl.exe" 2^>nul') do if not defined EXTRACTED_WHISPER set "EXTRACTED_WHISPER=%%~fF"
if not defined EXTRACTED_WHISPER (
    echo Error: extracted folder has no faster-whisper-xxl.exe. Archive kept at "!WHISPER_ARCHIVE!".
    goto :ABORT
)
del /f /q "!WHISPER_ARCHIVE!" >nul 2>&1
for %%F in ("!EXTRACTED_WHISPER!") do set "EXTRACTED_FFMPEG=%%~dpFffmpeg.exe"
if not exist "!EXTRACTED_FFMPEG!" echo Warning: "!EXTRACTED_FFMPEG!" was not found in the extracted archive.
set "YT_WHISPER_SET=1"
set "YT_WHISPER_BIN=!EXTRACTED_WHISPER!"
set "YT_FFMPEG_SET=1"
set "YT_FFMPEG_BIN=!EXTRACTED_FFMPEG!"
goto :WRITE_CONFIG

:WRITE_CONFIG
REM Merge into existing config.json so unknown keys survive, write temp then move.
powershell -NoProfile -Command ^
    "$ErrorActionPreference = 'Stop';" ^
    "function Set-Prop($o, $n, $v) { $p = $o.PSObject.Properties[$n]; if ($null -ne $p) { $p.Value = $v } else { $o | Add-Member -NotePropertyName $n -NotePropertyValue $v } };" ^
    "$dir = Join-Path $env:USERPROFILE '.config\yt-transcript';" ^
    "if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null };" ^
    "$file = Join-Path $dir 'config.json';" ^
    "$cfg = $null;" ^
    "if (Test-Path -LiteralPath $file) { try { $raw = Get-Content -Raw -Encoding UTF8 -LiteralPath $file; if ($raw -and $raw.Trim().Length -gt 0) { $parsed = $raw | ConvertFrom-Json; if ($parsed -is [System.Management.Automation.PSCustomObject]) { $cfg = $parsed } } } catch { $cfg = $null } };" ^
    "if ($null -eq $cfg) { $cfg = [PSCustomObject]@{} };" ^
    "if ($env:YT_BROWSER_NAME) { Set-Prop $cfg 'defaultBrowser' $env:YT_BROWSER_NAME; $merged = @(); $hit = $false; $bp = $cfg.PSObject.Properties['browsers']; if ($null -ne $bp -and $null -ne $bp.Value) { foreach ($b in @($bp.Value)) { if ($null -eq $b) { continue }; if ($b.PSObject.Properties['name'] -and $b.name -eq $env:YT_BROWSER_NAME) { Set-Prop $b 'profile' $env:YT_BROWSER_PROFILE; $merged += $b; $hit = $true } else { $merged += $b } } }; if (-not $hit) { $merged += [PSCustomObject]@{ name = $env:YT_BROWSER_NAME; profile = $env:YT_BROWSER_PROFILE } }; Set-Prop $cfg 'browsers' $merged };" ^
    "if ($env:YT_WHISPER_SET -eq '1' -or $env:YT_FFMPEG_SET -eq '1') { $tp = $cfg.PSObject.Properties['transcriber']; $tc = $null; if ($null -ne $tp -and $tp.Value -is [System.Management.Automation.PSCustomObject]) { $tc = $tp.Value }; if ($null -eq $tc) { $tc = [PSCustomObject]@{}; Set-Prop $cfg 'transcriber' $tc }; if ($env:YT_WHISPER_SET -eq '1') { Set-Prop $tc 'whisperBin' $env:YT_WHISPER_BIN }; if ($env:YT_FFMPEG_SET -eq '1') { Set-Prop $tc 'ffmpegBin' $env:YT_FFMPEG_BIN } };" ^
    "$json = ($cfg | ConvertTo-Json -Depth 10);" ^
    "$tmp = $file + '.tmp';" ^
    "[System.IO.File]::WriteAllText($tmp, $json + [string][char]10, (New-Object System.Text.UTF8Encoding($false)));" ^
    "Move-Item -Force -LiteralPath $tmp -Destination $file"
if errorlevel 1 (
    echo Error: could not write "%USERPROFILE%\.config\yt-transcript\config.json".
    goto :ABORT
)
echo.
echo Wrote "%USERPROFILE%\.config\yt-transcript\config.json".
goto :DONE

:SCAN_FIREFOX
REM %1 = browser name, %2 = Firefox profiles folder.
if not exist "%~2\" exit /b 0
for /d %%D in ("%~2\*") do call :RECORD %1 "%%~fD"
exit /b 0

:SCAN_CHROMIUM
REM %1 = browser name, %2 = Chromium user data folder.
if not exist "%~2\" exit /b 0
for /d %%D in ("%~2\*") do call :CHROMIUM_CANDIDATE %1 "%%~fD" "%%~nxD"
exit /b 0

:CHROMIUM_CANDIDATE
REM %1 = browser name, %2 = profile path, %3 = profile folder name.
set "CANDIDATE_NAME=%~3"
if /i "!CANDIDATE_NAME!"=="Default" call :RECORD %1 "%~2"
if /i "!CANDIDATE_NAME:~0,8!"=="Profile " call :RECORD %1 "%~2"
exit /b 0

:RECORD
REM %1 = browser name, %2 = profile path. Prints row and keeps first as default.
set /a FOUND_COUNT+=1
echo   !FOUND_COUNT!. %~1: "%~2"
if not defined DEFAULT_BROWSER set "DEFAULT_BROWSER=%~1"
if not defined DEFAULT_PROFILE set "DEFAULT_PROFILE=%~2"
exit /b 0

:ABORT
echo.
echo yt-transcript preset aborted. No config written.
exit /b 1

:DONE
echo.
echo yt-transcript preset finished.
exit /b 0
