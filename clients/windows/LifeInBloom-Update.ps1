<#
  Life in Bloom 2027 - daily wallpaper updater for Windows 10 / 11.
  Installed by Install-LifeInBloom.ps1 and started by Windows Task Scheduler.
  What it does, in order:
    1. Works out your screen size (real pixels, even with display scaling).
    2. Asks the website which calendar day it is (a tiny request).
    3. If today's wallpaper is already on your desktop, it stops (nothing is downloaded).
    4. Otherwise it downloads the correct wallpaper and sets it for the current user.
  It only touches your own user settings. It never needs administrator rights and never changes security settings.
#>
param(
  [switch]$Force,        # download and apply even if today's wallpaper is already set
  [switch]$Interactive   # print progress on screen (used by the installer)
)
$ErrorActionPreference = 'Stop'

# ---- locations (LIB_* variables are only used by the automated tests) ----
$Root = $env:LIB_ROOT
if (-not $Root) { $Root = Join-Path $env:LOCALAPPDATA 'LifeInBloom' }
$ConfigPath = Join-Path $Root 'config.json'
$StatePath  = Join-Path $Root 'state.json'
$LogPath    = Join-Path $Root 'update.log'
$PicDir     = Join-Path $Root 'wallpapers'
New-Item -ItemType Directory -Force -Path $Root, $PicDir | Out-Null

function Write-Log([string]$Message) {
  try {
    if ((Test-Path $LogPath) -and ((Get-Item $LogPath).Length -gt 200KB)) { Remove-Item $LogPath -Force }
    Add-Content -Path $LogPath -Value ('{0:yyyy-MM-dd HH:mm:ss}  {1}' -f (Get-Date), $Message)
  } catch { }
  if ($Interactive) { Write-Host $Message }
}

# ---- only one copy at a time ----
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Local\LifeInBloomUpdater', [ref]$createdNew)
if (-not $createdNew) { Write-Log 'Another update is already running. Stopping.'; exit 0 }

try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
} catch { }

# ---- settings ----
$cfg = @{ baseUrl = 'https://life-in-bloom-2027.vercel.app'; theme = 'auto' }
if (Test-Path $ConfigPath) {
  try {
    $j = Get-Content $ConfigPath -Raw | ConvertFrom-Json
    if ($j.baseUrl) { $cfg.baseUrl = [string]$j.baseUrl }
    if ($j.theme)   { $cfg.theme   = [string]$j.theme }
  } catch { Write-Log "Could not read config.json, using defaults. $($_.Exception.Message)" }
}
$base = $cfg.baseUrl.TrimEnd('/')

# ---- native helpers (Windows only) ----
$noApply = [bool]$env:LIB_NO_APPLY
if (-not $noApply) {
  if (-not ('LibNative' -as [type])) {
    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class LibNative {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int index);
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  public static extern int SystemParametersInfo(int action, int param, string value, int flags);
}
"@
  }
}

function Get-ScreenSize {
  if ($env:LIB_WIDTH -and $env:LIB_HEIGHT) { return @([int]$env:LIB_WIDTH, [int]$env:LIB_HEIGHT) }
  $w = 0; $h = 0
  try {
    [void][LibNative]::SetProcessDPIAware()     # ask for real pixels, not scaled ones
    $w = [LibNative]::GetSystemMetrics(0)       # primary screen width
    $h = [LibNative]::GetSystemMetrics(1)       # primary screen height
  } catch { }
  if ($w -lt 320 -or $h -lt 320) { $w = 1920; $h = 1080; Write-Log 'Could not detect the screen size; using 1920x1080.' }
  return @($w, $h)
}

function Get-ThemeName {
  if ($cfg.theme -eq 'light' -or $cfg.theme -eq 'dark') { return $cfg.theme }
  try {
    $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
    $v = (Get-ItemProperty -Path $key -ErrorAction Stop).SystemUsesLightTheme
    if ($null -eq $v) { $v = (Get-ItemProperty -Path $key -ErrorAction Stop).AppsUseLightTheme }
    if ($v -eq 0) { return 'dark' }
  } catch { }
  return 'light'
}

function Invoke-WithRetry([scriptblock]$Action, [string]$What) {
  # Right after login or wake-up the network may need a little time.
  $attempts = 6
  for ($i = 1; $i -le $attempts; $i++) {
    try { return & $Action } catch {
      Write-Log "$What failed (attempt $i of $attempts): $($_.Exception.Message)"
      if ($i -eq $attempts) { throw }
      Start-Sleep -Seconds $(if ($env:LIB_ROOT) { 1 } else { 20 })
    }
  }
}

try {
  $size  = Get-ScreenSize
  $width = $size[0]; $height = $size[1]
  $theme = Get-ThemeName

  $statusJson = Invoke-WithRetry { (Invoke-WebRequest -Uri "$base/api/status" -UseBasicParsing -TimeoutSec 30).Content } 'Checking the date'
  $status = $statusJson | ConvertFrom-Json
  $today  = [string]$status.date

  $state = $null
  if (Test-Path $StatePath) { try { $state = Get-Content $StatePath -Raw | ConvertFrom-Json } catch { } }
  if (-not $Force -and $state -and $state.date -eq $today -and $state.width -eq $width -and $state.height -eq $height -and $state.theme -eq $theme -and $state.file -and (Test-Path $state.file)) {
    Write-Log "Already up to date for $today ($width x $height, $theme). Nothing to do."
    exit 0
  }

  $url = "$base/api/wallpaper?platform=windows&width=$width&height=$height&theme=$theme&format=jpg"
  $tmp = Join-Path $PicDir 'download.tmp'
  $resp = Invoke-WithRetry { Invoke-WebRequest -Uri $url -OutFile $tmp -PassThru -UseBasicParsing -TimeoutSec 120 } 'Downloading the wallpaper'
  $calDate = $null
  try { $calDate = [string]$resp.Headers['X-Calendar-Date'] } catch { }
  if (-not $calDate) { $calDate = $today }

  # make sure we really got a picture (a JPEG starts with FF D8)
  $bytes = [System.IO.File]::ReadAllBytes($tmp)
  if ($bytes.Length -lt 20000 -or $bytes[0] -ne 0xFF -or $bytes[1] -ne 0xD8) { throw 'The download was not a valid picture. Keeping the current wallpaper.' }

  $final = Join-Path $PicDir ("life-in-bloom-{0}-{1}x{2}-{3}.jpg" -f $calDate, $width, $height, $theme)
  Move-Item -Path $tmp -Destination $final -Force

  if (-not $noApply) {
    # Fill = fit the picture to the screen without distortion. These are per-user (HKCU) settings.
    Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name WallpaperStyle -Value '10'
    Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name TileWallpaper  -Value '0'
    # 0x14 = set desktop wallpaper, 3 = save the setting and tell Windows to refresh
    $ok = [LibNative]::SystemParametersInfo(0x14, 0, $final, 3)
    if ($ok -eq 0) { throw 'Windows refused to change the wallpaper.' }
  }

  @{ date = $today; width = $width; height = $height; theme = $theme; file = $final; updated = (Get-Date).ToString('s') } | ConvertTo-Json | Set-Content -Path $StatePath -Encoding UTF8
  Write-Log "Wallpaper set for $calDate ($width x $height, $theme): $final"

  # keep only the three newest pictures
  Get-ChildItem -Path $PicDir -Filter 'life-in-bloom-*.jpg' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 3 | Remove-Item -Force -ErrorAction SilentlyContinue
  exit 0
} catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  exit 1
} finally {
  try { $mutex.ReleaseMutex() } catch { }
}
