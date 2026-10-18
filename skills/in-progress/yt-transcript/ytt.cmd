@echo OFF
REM ytt.cmd - fetch YouTube transcript (VTT + plain text) only.
REM Wraps yt-dlp (must be on PATH); needs node, busybox, and browser cookies.
setlocal enabledelayedexpansion

:init
:defaults
set VERBOSE=
set QUIET=--quiet

set VIDEO_ID=
set playlist_urls=%TEMP%\%~n0.playlist.txt
set SUBS_FILENAME=%TMP%\subs
set SKIP_FLUFF=--no-write-comments --ignore-no-formats-error --no-playlist --no-write-thumbnail

set USAGE=
set DUMP=

set BROWSER=firefox
set BROWSER_PROFILE_PATH=
set NODE_PATH=

:prechecks
where busybox >NUL 2>&1 || (echo error: busybox not found & exit /b 1)

del /f /q "%playlist_urls%" >NUL 2>&1

call :detect_node
call :detect_browser_profile

:: argument parser
IF "%~1"=="" set USAGE=true

:arg_loop
IF "%~1"=="" goto :arg_done

IF /I "%~1"=="-h"       set USAGE=true
IF /I "%~1"=="--help"   set USAGE=true
IF /I "%~1"=="-V"       set VERSOSE=true
IF /I "%~1"=="--verbose" set VERSOSE=true
IF /I "%~1"=="--dump"   set "DUMP=true"
IF /I "%~1"=="--browser" (
  IF "%~2"=="" (
    set USAGE=true
  ) ELSE (
    set "browser=%~2"
    shift /1
  )
)
IF /I "%~1"=="--profile" (
  IF "%~2"=="" (
    set USAGE=true
  ) ELSE (
    set BROWSER_PROFILE_PATH="%~2"
    shift /1
  )
)
IF /I "%~1"=="--node" (
  IF "%~2"=="" (
    set USAGE=true
  ) ELSE (
    set NODE_PATH="%~2"
    shift /1
  )
)

:: main argument is a file:
call :parse_file "%~1"

:: main argument is a playlist url
echo %~1 | busybox cut -c1-4 | findstr "http" >NUL && echo %~1 | findstr "playlist" >NUL && (
  IF "%~2"=="" (call :extract_url_from_playlist %1 "%playlist_urls%") ELSE call :extract_url_from_playlist %1=%2 "%playlist_urls%"
)
echo %~1 | busybox cut -c1-4 | findstr "http" >NUL && echo %~1 | findstr /V "playlist" >NUL && (
  IF "%~2"=="" (echo %1 >>"%playlist_urls%") ELSE echo %1=%2 >>"%playlist_urls%"
)

shift /1
goto :arg_loop

:arg_done

IF DEFINED USAGE call :USAGE & goto :end

:main
IF DEFINED VERSOSE set QUIET=

busybox sed -i s/"""//g "%playlist_urls%"

call :subs_dl "%playlist_urls%" "%SUBS_FILENAME%"

goto :end

:detect_node
if defined NODE_PATH goto :EOF
set "FOUND_PATH="
for /f "delims=" %%p in ('where node 2^>nul') do if not defined FOUND_PATH set "FOUND_PATH=%%~dpp"
if not defined FOUND_PATH (
  endlocal
  goto :detect_node_fallback
)
if "!FOUND_PATH:~-1!"=="\" set FOUND_PATH=!FOUND_PATH:~0,-1!
set NODE_PATH=!FOUND_PATH!
for /f "delims=" %%v in ("!NODE_PATH!") do endlocal & set NODE_PATH=%%v
goto :EOF

:detect_node_fallback
for %%d in (
  "%LOCALAPPDATA%\nvm\.nodejs"
  "%LOCALAPPDATA%\Author Software\nvm\.nodejs"
  "C:\Program Files\nodejs"
) do if not defined NODE_PATH if exist "%%~d\node.exe" set NODE_PATH="%%~d"
goto :EOF

:detect_browser_profile
set "FF_DIR=%APPDATA%\Mozilla\Firefox"
set "REL_PATH="
set "CUR_PATH="
set "CUR_DEFAULT=0"
set "IN_INSTALL=0"
if not exist "%FF_DIR%\profiles.ini" goto :dp_done
for /f "usebackq delims=" %%L in ("%FF_DIR%\profiles.ini") do (
  set "line=%%L"
  if "!line:~0,1!"=="[" (
    if "!IN_INSTALL!"=="1" if not defined REL_PATH if defined CUR_PATH set "REL_PATH=!CUR_PATH!"
    set "CUR_PATH="
    set "CUR_DEFAULT=0"
    if /I "!line:~0,8!"=="[Install" (set "IN_INSTALL=1") else (set "IN_INSTALL=0")
  ) else (
    for /f "tokens=1,* delims==" %%a in ("!line!") do (
      if /I "%%a"=="Path" set "CUR_PATH=%%b"
      if /I "%%a"=="Default" (
        if "%%b"=="1" set "CUR_DEFAULT=1"
        set "val=%%b"
        if not "!val:/=!"=="!val!" set "REL_PATH=%%b"
      )
    )
    if "!IN_INSTALL!"=="0" if "!CUR_DEFAULT!"=="1" if not defined REL_PATH if defined CUR_PATH (
      set "REL_PATH=!CUR_PATH!"
      set "CUR_DEFAULT=0"
    )
  )
)
if "!IN_INSTALL!"=="1" if not defined REL_PATH if defined CUR_PATH set "REL_PATH=!CUR_PATH!"
if not defined REL_PATH if defined CUR_PATH if "!CUR_DEFAULT!"=="1" set "REL_PATH=!CUR_PATH!"
:dp_done
if defined REL_PATH (
  if exist "%FF_DIR%\!REL_PATH!" (
    endlocal & set BROWSER_PROFILE_PATH=%FF_DIR%\%REL_PATH%
  ) else if exist "!REL_PATH!" (
    endlocal & set BROWSER_PROFILE_PATH=!REL_PATH!
  ) else (
    endlocal
  )
) else (
  endlocal
)
goto :EOF

:USAGE
echo %~n0%~x0 [options] ^<"URL" ^| url_list.txt ^| shortcut.url^>
echo          --subs            download transcript (english) [default]
echo            --dump          also dump transcript to stdout
echo          --browser ^<name^>  use browser's cookies; *firefox
echo            --profile ^<path^>  browser profile path if not default
echo          --node    ^<path^>  use node at path for yt-dlp js runtime
echo          -V ^| --verbose    disable quiet mode
echo          --help            show this help
exit /b 99
goto :EOF

:parse_file file
IF NOT EXIST %1 exit /b 99
IF /I "%~x1"==".url" call :parse_shortcut "%~1" "%playlist_urls%"
IF /I "%~x1"==".txt" findstr /I /B "http" "%~1" >>"%playlist_urls%"
goto :EOF

:parse_shortcut shortcut playlist_urls
IF NOT EXIST "%~1" echo NOT FOUND: %1 & exit /b 1
pushd "%~sdp1"
for /f "usebackq tokens=1,* delims==" %%a in (`type "%~1"`) DO (
  IF "%%~a"=="URL" echo "%%~b">>"%~2"
)
popd
goto :EOF

:extract_url_from_playlist url playlist_urls
IF DEFINED VERSOSE echo yt-dlp %QUIET% -x --flat-playlist --print webpage_url --js-runtimes "node:%NODE_PATH%" --cookies-from-browser "%BROWSER%:%BROWSER_PROFILE_PATH%" %1
yt-dlp %QUIET% -x --flat-playlist --print webpage_url --js-runtimes "node:%NODE_PATH%" --cookies-from-browser "%BROWSER%:%BROWSER_PROFILE_PATH%" %1 >"%~2"
goto :EOF

:vtt2transcript SUBS_FILE_RAW TRANSCRIPT
busybox sed -E "/^[0-9]{2}:[0-9]{2}/d; /^WEBVTT/d; /^Kind:/d; /^Language:/d; s/<[^>]*>//g; s/^[[:space:]]*//; s/[[:space:]]*$//; /^[[:space:]]*$/d" %1 | busybox uniq -i | busybox awk "{gsub(/[[:space:]]+/, \" \"); printf \"%%s \", $0; if ($0 ~ /[.!?][ \t]*$/) print \"\"}" | busybox awk "NF" | busybox uniq -i >%2
goto :EOF

:subs_dl playlist SUBS_FILENAME
set playlist=%~1
set SUBS_FILENAME=%~2.

REM download vtt (manual subs preferred, CC auto-subs fallback) in the video's own language
IF DEFINED VERSOSE echo yt-dlp %QUIET% %SKIP_FLUFF% --skip-download --write-subs --write-auto-subs --extractor-args "youtube:skip=translated_subs" -o "%SUBS_FILENAME%%%(id)s" --js-runtimes "node:%NODE_PATH%" --cookies-from-browser "%BROWSER%:%BROWSER_PROFILE_PATH%" --batch-file "%playlist%"
yt-dlp %QUIET% %SKIP_FLUFF% --skip-download --write-subs --write-auto-subs --extractor-args "youtube:skip=translated_subs" -o "%SUBS_FILENAME%%%(id)s" --js-runtimes "node:%NODE_PATH%" --cookies-from-browser "%BROWSER%:%BROWSER_PROFILE_PATH%" --batch-file "%playlist%"

for /f %%v in ('busybox cut -d^= -f2 %playlist%') DO (
  set VIDEO_ID=%%~v
  set SUBS_FILE_RAW=
  set TRANSCRIPT=
  REM find any vtt for this video id (original language; manual or auto CC)
  for /f %%f in ('busybox ls "%~2.!VIDEO_ID!.*.vtt" 2^>nul') DO set SUBS_FILE_RAW=%%~f
  IF DEFINED VERSOSE echo SUBS_FILE_RAW= "!SUBS_FILE_RAW!"
  REM transcript filename mirrors the vtt (language taken from the video)
  if defined SUBS_FILE_RAW set TRANSCRIPT=!SUBS_FILE_RAW:.vtt=.txt!
  IF DEFINED VERSOSE echo TRANSCRIPT= "!TRANSCRIPT!"
  IF EXIST "!SUBS_FILE_RAW!" call :vtt2transcript "!SUBS_FILE_RAW!" "!TRANSCRIPT!"
  IF DEFINED DUMP IF EXIST "!TRANSCRIPT!" type "!TRANSCRIPT!"
)
endlocal
goto :EOF

:end