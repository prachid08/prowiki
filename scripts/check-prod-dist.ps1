<#
.SYNOPSIS
  Reads nginx static root path(s) from nginx.conf and verifies dist on disk.
  Warns loudly if any root points under %USERPROFILE% (a profile/IDE clone),
  which is a common cause of "prod looks like old dev" after a user account
  is deleted or its workspace moves.

.PARAMETER NginxConf
  Path to nginx.conf. Defaults to repo nginx.conf next to this script's parent.

.PARAMETER ExpectedRoot
  Optional. The canonical SPA root (e.g. C:\ProAI-prod\dist). If supplied, the
  script exits non-zero when no root matches it.
#>
param(
  [string]$NginxConf = (Join-Path (Split-Path $PSScriptRoot -Parent) "nginx.conf"),
  [string]$ExpectedRoot = "C:\ProAI-prod\dist"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $NginxConf)) {
  Write-Error "nginx config not found: $NginxConf"
}

$content = Get-Content -LiteralPath $NginxConf -Raw
$roots = [regex]::Matches($content, 'root\s+([^;\r\n]+?)\s*;') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique

Write-Host "Config file: $NginxConf"
if ($ExpectedRoot) { Write-Host "Expected root: $ExpectedRoot" }
Write-Host ""

if ($roots.Count -eq 0) {
  Write-Warning "No 'root ...;' directives found."
  exit 1
}

$userProfile = $env:USERPROFILE
$badProfileRoots = @()
$matchedExpected = $false

foreach ($r in $roots) {
  Write-Host "root: $r"
  $winPath = $r -replace '/', '\'

  # Detect profile / IDE clone roots (a common cause of stale prod UI).
  if ($userProfile -and $winPath -like "$userProfile*") {
    Write-Host "  WARNING: root is under %USERPROFILE% ($userProfile)." -ForegroundColor Red
    Write-Host "           Production should not be served from a user profile tree." -ForegroundColor Red
    $badProfileRoots += $winPath
  }
  if ($winPath -match '\\\.vscode\\' -or $winPath -match '\\\.cursor\\' -or $winPath -match '\\AppData\\') {
    Write-Host "  WARNING: root looks like an IDE / AppData clone." -ForegroundColor Red
    $badProfileRoots += $winPath
  }

  if ($ExpectedRoot -and ($winPath.TrimEnd('\') -ieq $ExpectedRoot.TrimEnd('\'))) {
    $matchedExpected = $true
  }

  if (-not (Test-Path -LiteralPath $winPath)) {
    Write-Host "  STATUS: MISSING (folder does not exist)" -ForegroundColor Red
    continue
  }
  $index = Join-Path $winPath "index.html"
  if (Test-Path -LiteralPath $index) {
    $i = Get-Item -LiteralPath $index
    Write-Host "  STATUS: OK" -ForegroundColor Green
    Write-Host "  index.html last write: $($i.LastWriteTimeUtc.ToString('o')) (UTC)"
  } else {
    Write-Host "  STATUS: folder exists but index.html missing" -ForegroundColor Yellow
  }

  $gitDir = Join-Path $winPath "..\.git"
  if (Test-Path -LiteralPath $gitDir) {
    Push-Location (Join-Path $winPath "..")
    try {
      $branch = git branch --show-current 2>$null
      $sha = git rev-parse --short HEAD 2>$null
      if ($branch) { Write-Host "  git branch: $branch" }
      if ($sha) { Write-Host "  git HEAD: $sha" }
    } finally {
      Pop-Location
    }
  }
  Write-Host ""
}

$exit = 0
if ($badProfileRoots.Count -gt 0) {
  Write-Host "FAIL: nginx is serving SPA from a profile / IDE tree:" -ForegroundColor Red
  $badProfileRoots | Sort-Object -Unique | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
  Write-Host "Fix: edit $NginxConf so every 'location /' root is '$ExpectedRoot', then 'nginx -t' and 'nginx -s reload'." -ForegroundColor Yellow
  $exit = 2
}
if ($ExpectedRoot -and -not $matchedExpected) {
  Write-Host "FAIL: no root matched expected '$ExpectedRoot'." -ForegroundColor Red
  $exit = [Math]::Max($exit, 3)
}
if ($exit -eq 0) {
  Write-Host "OK: nginx roots look healthy." -ForegroundColor Green
}
exit $exit
