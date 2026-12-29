# macOS (Intel and Apple Silicon) — installation guide

**What it does:** a LaunchAgent (a per-user background job — no administrator password) runs a small shell script. The script finds your main display's real pixel size, asks the website which day it is, and if your desktop picture is not today's it downloads a matching picture and sets it.
It uses only tools that come with macOS (bash, curl, awk, osascript, system_profiler), so the **same package works on Intel and Apple Silicon** — no Rosetta, no installer binaries.

## Install
1. Download **LifeInBloom-macOS.zip** and double-click it to unzip.
2. Open **Terminal** (Spotlight → "Terminal"), type `bash ` (with a space), drag the file **install.sh** from the folder into the Terminal window, press **Return**.
   *Alternative:* double-click **Install.command**. If macOS says it "cannot be opened because it is from an unidentified developer", **right-click → Open → Open**. (Running it with `bash install.sh` avoids that warning.)
3. A box appears: **"Terminal" would like to control "System Events"** → click **OK**. (Explained below.) A second similar box for *bash* or *Life in Bloom* may follow after the background task starts → **OK** as well.
4. The window prints 5 steps and "Done". Your desktop shows today's wallpaper.

## The one permission macOS asks for
| Permission | Why | Where to change it |
|---|---|---|
| **Automation → System Events** | The only supported scripted way to set the desktop picture is to ask *System Events* to do it. macOS asks you once. | System Settings → Privacy & Security → **Automation** → *Terminal* / *bash* → switch **System Events** on |

Nothing else: **no** Full Disk Access, **no** Accessibility, **no** Screen Recording, **no** administrator password. Network access is just to the wallpaper website.
If you clicked "Don't Allow" by mistake: turn it on in the setting above (or run `tccutil reset AppleEvents` in Terminal and install again).

## How it stays up to date
Agent `com.lifeinbloom.wallpaper` (file `~/Library/LaunchAgents/com.lifeinbloom.wallpaper.plist`):
* at login (RunAtLoad), * every day at 00:05 (a missed time while the Mac sleeps runs when it wakes up), * and every hour — so after a shutdown or a long sleep it catches up within an hour. Each check is a tiny request and does nothing if the wallpaper is already today's.
Files: `~/Library/Application Support/LifeInBloom/` (config, state, 3 newest pictures, `update.log`).

## Change settings
The only setting is your own website address: edit `~/Library/Application Support/LifeInBloom/config` (plain text) and change `BASE_URL=`. The wallpaper is always the light design, whatever your Mac's Dark Mode setting is.

**Upgrading from an earlier test version:** just run `install.sh` again. An old `THEME=` line in the config file is ignored.

## Uninstall
Run **uninstall.sh** (or double-click **Uninstall.command**) the same way. It removes the agent and the folder and puts your previous wallpaper back (if it can be found).

## Things to know
* **Spaces / extra displays:** the script sets the picture on every display of the *current* Space. Other Spaces may keep their old wallpaper until you switch to them and the job runs again.
* **Resolution:** uses the main display's *native* pixel resolution (e.g. 3024 × 1964 on a 14" MacBook Pro), capped at 3840 px wide by the server (scaled to fit).
* **Sonoma / Sequoia:** wallpapers set this way appear in *System Settings → Wallpaper* as a custom picture. If you use *Dynamic*/*Aerial* wallpapers, they are replaced.
* Menu bar and Dock: ~64 and ~110 design pixels at 1080p scale are kept free; icons on the right edge stay uncovered.

## Troubleshooting
| Problem | Fix |
|---|---|
| "macOS did not allow changing the wallpaper" in `update.log` | Grant Automation → System Events (above), then run `bash ~/Library/Application\ Support/LifeInBloom/lifeinbloom-update.sh --force` |
| Nothing at login | `launchctl print gui/$(id -u)/com.lifeinbloom.wallpaper` should list the job; run install again if not |
| Wrong shape / blurry | Delete `state` in the folder above and run the script with `--force` |
