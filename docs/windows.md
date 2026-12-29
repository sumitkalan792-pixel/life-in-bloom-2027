# Windows 10 and 11 — installation guide

**What it does:** every night just after 00:05, and whenever you sign in, a small script asks the website which day it is. If your wallpaper is not yet today's, it downloads a picture made for your exact screen size and sets it as your desktop background.
**What it does not do:** no administrator rights, no installed program, no change to Windows security (it only uses a per-process "execution policy bypass" for its own script, and writes your own user settings).

## Install (about 2 minutes)
1. Download **LifeInBloom-Windows.zip** (or the folder `clients/windows`).
2. Right-click the zip → **Extract All…** → Extract.
3. Open the extracted folder and **double-click `Install.bat`**.
4. If a blue box says **"Windows protected your PC"** (SmartScreen), click **More info → Run anyway**. This appears for any script that was downloaded from the internet; only continue if you got the package from your own copy of this project.
5. A black window shows 5 steps. When it says **Done**, your desktop shows today's wallpaper. Press any key to close.

Optional: to use your own website address, run in PowerShell: `.\Install-LifeInBloom.ps1 -BaseUrl https://your-address.vercel.app`.

**Upgrading from an earlier test version:** just run `Install.bat` again. An old theme setting in `config.json` is ignored.

## How it stays up to date
Task Scheduler task **LifeInBloomWallpaper** (current user only):
* daily at 00:05 and then every 4 hours that day,
* at every sign-in,
* "run as soon as possible if a start was missed" (PC was off or asleep),
* only when the network is available; if the network is not ready yet after sign-in it retries for about two minutes.
Each run is a tiny request unless the day or your screen size changed. It runs hidden; a console window may flash for a moment.

## Check that it works
* Open **Task Scheduler** → *Task Scheduler Library* → `LifeInBloomWallpaper` → **Run**.
* Log file: `%LOCALAPPDATA%\LifeInBloom\update.log` (paste `%LOCALAPPDATA%\LifeInBloom` into File Explorer's address bar).

## Uninstall
Double-click **`Uninstall.bat`** (from the extracted folder). It removes the task, deletes the folder and restores your previous wallpaper.

## Things to know
* **Screen detection:** uses the *primary* monitor's real pixel size, also on scaled (125 %/150 %) screens. On several monitors the same picture is applied to all of them with *Fill*.
* **Always light:** the wallpaper is the light (ivory paper) design, whatever Windows' light/dark mode is.
* **Company or school PCs** may block Task Scheduler or wallpaper changes by policy. Then the installer falls back to a Startup-folder shortcut (updates at sign-in), or the change is refused.
* If *Settings → Personalization → Background* is set to *Slideshow* or *Windows spotlight*, the script switches it to a picture.
* **Taskbar:** the wallpaper keeps ~9 % free at the bottom and wide empty margins on both sides for icons.

## Troubleshooting
| Problem | Fix |
|---|---|
| "Cannot reach …" during install | Check internet; try opening `https://life-in-bloom-2027.vercel.app/api/status` in a browser |
| Nothing changes at midnight | Check `update.log`; make sure the PC was on/online; run the task by hand |
| Black window flashes at login | Expected for a moment; it closes by itself |
| Antivirus warning | Scripts are plain text — open them in Notepad to read every line. Do not disable your antivirus |
