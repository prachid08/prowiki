

## Fix the watchdog's `PM2_CMD` resolution

Two compounding bugs caused `'"C:\ProAI-prod\pm2"' is not recognized`:

1. **Stray zero-byte files** in repo root: `pm2`, `npm`, `query` (no extension) — these shadow the real CLIs.
2. **`pm2-env.bat` line 58** uses `where pm2`, which on Windows searches CWD first → picks up the bogus `C:\ProAI-prod\pm2` file → cmd can't execute it.

Under SYSTEM (the watchdog account), `npm config get prefix` returns nothing because SYSTEM has no npm user config, so the broken `where pm2` fallback is the only path that runs. That's why it failed for the watchdog but works fine when you run scripts as `bryand`.

## Changes

### 1. Delete the stray files (repo)

Remove three zero-byte files committed to repo root:
- `pm2`
- `npm`
- `query`

These appear to be accidental commits (likely from `pm2 > pm2` style typos that redirected output to a file). Nothing references them.

### 2. Harden `pm2-env.bat` PM2 resolution

Replace lines 51–64 so detection:
- Hardcodes the canonical install path **first** (`C:\Program Files\nodejs\pm2.cmd` and `C:\Users\<svc>\AppData\Roaming\npm\pm2.cmd`)
- When falling back to `where`, **strips CWD matches** and only accepts results ending in `.cmd` or `.exe`
- Still honors `PROAI_PM2_CMD` env override if set

New logic (pseudocode):
```bat
set "PM2_CMD="
REM 1. Explicit override
if defined PROAI_PM2_CMD if exist "%PROAI_PM2_CMD%" set "PM2_CMD=%PROAI_PM2_CMD%"

REM 2. NPM prefix (works for normal users)
if not defined PM2_CMD if defined NPM_PREFIX if exist "%NPM_PREFIX%\pm2.cmd" set "PM2_CMD=%NPM_PREFIX%\pm2.cmd"

REM 3. Common install locations (works for SYSTEM too)
if not defined PM2_CMD if exist "%ProgramFiles%\nodejs\pm2.cmd" set "PM2_CMD=%ProgramFiles%\nodejs\pm2.cmd"
if not defined PM2_CMD if exist "%AppData%\npm\pm2.cmd" set "PM2_CMD=%AppData%\npm\pm2.cmd"
if not defined PM2_CMD if exist "C:\Users\bryand.PROCHEMICALS\AppData\Roaming\npm\pm2.cmd" set "PM2_CMD=C:\Users\bryand.PROCHEMICALS\AppData\Roaming\npm\pm2.cmd"

REM 4. Last resort: where pm2.cmd (extension forces real CLI, skips bogus file)
if not defined PM2_CMD for /f "usebackq delims=" %%a in (`where pm2.cmd 2^>nul`) do if not defined PM2_CMD set "PM2_CMD=%%a"
```

Key change: `where pm2.cmd` (not `where pm2`) — the explicit extension prevents matching the empty `pm2` file even if someone re-creates one.

### 3. Add same hardening to `npm` resolution? — No

`npm` is only used inside `npm config get prefix` which runs through PATH (not `where`), so the empty `npm` file doesn't break it. Deleting it is enough.

## After deploying

On the server:
```powershell
cd C:\ProAI-prod
git pull
# Confirm the strays are gone:
dir pm2 npm query 2>$null   # all should say "File Not Found"

# Re-run the watchdog manually:
Start-ScheduledTask -TaskName "ProAI PM2 Watchdog"
Start-Sleep 10
Get-Content C:\ProAI-prod\pm2-watchdog.log -Tail 15
```

Expected: clean `--- watchdog tick ---` block with no `'"C:\ProAI-prod\pm2"' is not recognized` lines, and either "PM2 daemon responsive" (silent success path) or actual `pm2 list` output if apps need restart.

If the log still complains, run `pm2-env.bat shared` interactively as SYSTEM via PsExec to dump what `PM2_CMD` resolves to:
```powershell
PsExec -s -i cmd  # opens a SYSTEM-context cmd window
cd C:\ProAI-prod
call pm2-env.bat shared
echo PM2_CMD=%PM2_CMD%
```

## Out of scope

- Rebinding the PM2 service to SYSTEM (still pending — we paused that)
- Changing watchdog interval or app list
- Refactoring the dev-mode branch of `pm2-env.bat`

## Files touched

- `pm2` — deleted
- `npm` — deleted
- `query` — deleted
- `pm2-env.bat` — rewrite lines 51–64 (PM2_CMD resolution)

