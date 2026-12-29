<#
  Life in Bloom 2027 - installer for Windows 10 / 11.  No administrator rights needed.
  Double-click Install.bat (it runs this file).
#>
param(
  [string]$BaseUrl = 'https://life-in-bloom-2027.vercel.app'
)
$ErrorActionPreference = 'Stop'
$TaskName = 'LifeInBloomWallpaper'
$Root = Join-Path $env:LOCALAPPDATA 'LifeInBloom'
$Here = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ''
Write-Host '  Life in Bloom 2027 - installing...' -ForegroundColor DarkGreen
Write-Host ''
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $base = $BaseUrl.TrimEnd('/')

  # 1. is the website reachable?
  Write-Host '  [1/5] Checking the wallpaper website...'
  try { $null = Invoke-WebRequest -Uri "$base/api/status" -UseBasicParsing -TimeoutSec 30 }
  catch { throw "Cannot reach $base . Please check your internet connection and the address, then run Install.bat again." }

  # 2. copy files
  Write-Host '  [2/5] Copying files to your user folder...'
  New-Item -ItemType Directory -Force -Path $Root | Out-Null
  Copy-Item -Path (Join-Path $Here 'LifeInBloom-Update.ps1') -Destination $Root -Force
  Copy-Item -Path (Join-Path $Here 'Uninstall-LifeInBloom.ps1') -Destination $Root -Force
  @{ baseUrl = $base } | ConvertTo-Json | Set-Content -Path (Join-Path $Root 'config.json') -Encoding UTF8

  # remember the current wallpaper so Uninstall can put it back
  $restorePath = Join-Path $Root 'restore.json'
  if (-not (Test-Path $restorePath)) {
    $d = Get-ItemProperty -Path 'HKCU:\Control Panel\Desktop'
    @{ wallpaper = [string]$d.WallPaper; style = [string]$d.WallpaperStyle; tile = [string]$d.TileWallpaper } | ConvertTo-Json | Set-Content -Path $restorePath -Encoding UTF8
  }

  # 3. scheduled task (current user only)
  Write-Host '  [3/5] Creating the daily task in Windows Task Scheduler...'
  $updater = Join-Path $Root 'LifeInBloom-Update.ps1'
  $taskArgs = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$updater`""
  $user = "$env:USERDOMAIN\$env:USERNAME"
  $taskOk = $true
  try {
    $action   = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $taskArgs
    # Six explicit daily triggers avoid repetition-property compatibility issues.
    $daily = @(0, 4, 8, 12, 16, 20 | ForEach-Object {
      New-ScheduledTaskTrigger -Daily -At ([datetime]::Today.AddHours($_).AddMinutes(5))
    })
    $logon = New-ScheduledTaskTrigger -AtLogOn -User $user
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -Hidden -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
    $principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
    $task = New-ScheduledTask -Action $action -Trigger ($daily + @($logon)) -Settings $settings -Principal $principal -Description 'Life in Bloom 2027: updates the desktop wallpaper every day.'
    Register-ScheduledTask -TaskName $TaskName -InputObject $task -Force | Out-Null
    $registered = Get-ScheduledTask -TaskName $TaskName
    if (@($registered.Triggers).Count -ne 7) { throw 'Expected seven registered triggers.' }
    Write-Host '        Verified: six daily triggers and one sign-in trigger.' -ForegroundColor Green
  } catch {
    $taskOk = $false
    Write-Host "        Task Scheduler could not be used ($($_.Exception.Message))." -ForegroundColor Yellow
    Write-Host '        Using the Startup folder instead (updates every time you sign in).' -ForegroundColor Yellow
    $startup = [Environment]::GetFolderPath('Startup')
    $lnk = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $startup 'Life in Bloom.lnk'))
    $lnk.TargetPath = 'powershell.exe'; $lnk.Arguments = $taskArgs; $lnk.WindowStyle = 7; $lnk.Save()
  }

  # 4. first update right now
  Write-Host '  [4/5] Downloading and applying today''s wallpaper...'
  & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $updater -Force -Interactive
  if ($LASTEXITCODE -ne 0) { Write-Host "        The first download did not work. See: $Root\update.log" -ForegroundColor Yellow }

  Write-Host '  [5/5] Done.' -ForegroundColor DarkGreen
  Write-Host ''
  if ($taskOk) { Write-Host '  Your wallpaper now updates itself every four hours, starting at 00:05, and when you sign in.' }
  Write-Host "  Log file: $Root\update.log"
  Write-Host '  To remove everything later: double-click Uninstall.bat'
} catch {
  Write-Host ''
  Write-Host "  Sorry, the installation stopped: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
