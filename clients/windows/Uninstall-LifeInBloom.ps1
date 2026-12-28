<#
  Life in Bloom 2027 - uninstaller for Windows. Removes the scheduled task and the files,
  and puts your previous wallpaper back. No administrator rights needed.
#>
$ErrorActionPreference = 'Continue'
$TaskName = 'LifeInBloomWallpaper'
$Root = Join-Path $env:LOCALAPPDATA 'LifeInBloom'

# If this script is running from inside the folder we are about to delete, run a copy from TEMP instead.
$self = $MyInvocation.MyCommand.Path
if ($self -and $self.StartsWith($Root, [StringComparison]::OrdinalIgnoreCase)) {
  $copy = Join-Path $env:TEMP 'LifeInBloom-Uninstall.ps1'
  Copy-Item -Path $self -Destination $copy -Force
  & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $copy
  exit $LASTEXITCODE
}

Write-Host ''
Write-Host '  Life in Bloom 2027 - removing...' -ForegroundColor DarkGreen
try { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction Stop; Write-Host '  Removed the scheduled task.' } catch { Write-Host '  (No scheduled task found.)' }
$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'Life in Bloom.lnk'
if (Test-Path $lnk) { Remove-Item $lnk -Force; Write-Host '  Removed the Startup shortcut.' }

# put the previous wallpaper back
$restore = Join-Path $Root 'restore.json'
if (Test-Path $restore) {
  try {
    $r = Get-Content $restore -Raw | ConvertFrom-Json
    Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class LibRestore { [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int SystemParametersInfo(int a, int b, string c, int d); }' -ErrorAction SilentlyContinue
    if ($r.style) { Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name WallpaperStyle -Value $r.style }
    if ($r.tile)  { Set-ItemProperty -Path 'HKCU:\Control Panel\Desktop' -Name TileWallpaper  -Value $r.tile }
    $old = [string]$r.wallpaper
    if ($old -and (Test-Path $old)) { [void][LibRestore]::SystemParametersInfo(0x14, 0, $old, 3); Write-Host '  Restored your previous wallpaper.' }
    else { Write-Host '  Your previous wallpaper file was not found. Choose a new one in Settings > Personalization > Background.' }
  } catch { Write-Host "  Could not restore the previous wallpaper: $($_.Exception.Message)" }
}
if (Test-Path $Root) { Remove-Item -Path $Root -Recurse -Force -ErrorAction SilentlyContinue; Write-Host '  Deleted the Life in Bloom folder.' }
Write-Host '  All done.'
