#!/bin/bash
# Life in Bloom 2027 - macOS installer (Intel and Apple Silicon). No administrator password needed.
# Usage:  bash install.sh [website-address] [auto|light|dark]
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
BASE_URL="${1:-https://life-in-bloom-2027.vercel.app}"
THEME="${2:-auto}"
LABEL="com.lifeinbloom.wallpaper"
APP_DIR="${LIB_ROOT:-$HOME/Library/Application Support/LifeInBloom}"
AGENTS="${LIB_AGENTS_DIR:-$HOME/Library/LaunchAgents}"
PLIST="$AGENTS/$LABEL.plist"

say() { printf '%s\n' "$*"; }
if [ "$(uname -s)" != "Darwin" ] && [ -z "${LIB_SKIP_OS_CHECK:-}" ]; then say "This installer is for macOS only."; exit 1; fi
case "$THEME" in auto|light|dark) ;; *) say "Theme must be auto, light or dark."; exit 1;; esac

say ""
say "  Life in Bloom 2027 - installing for $(whoami) on $(uname -m) ($(uname -m | sed 's/arm64/Apple Silicon/; s/x86_64/Intel/'))"
say ""
say "  [1/5] Checking the wallpaper website..."
if ! curl --silent --fail --max-time 30 "${BASE_URL%/}/api/status" > /dev/null; then
  say "  Cannot reach ${BASE_URL%/}. Check your internet connection, then run the installer again."; exit 1
fi

say "  [2/5] Copying files to $APP_DIR ..."
mkdir -p "$APP_DIR" "$AGENTS"
cp "$HERE/lifeinbloom-update.sh" "$APP_DIR/lifeinbloom-update.sh"
cp "$HERE/uninstall.sh" "$APP_DIR/uninstall.sh"
chmod +x "$APP_DIR/lifeinbloom-update.sh" "$APP_DIR/uninstall.sh"
printf 'BASE_URL=%s\nTHEME=%s\n' "${BASE_URL%/}" "$THEME" > "$APP_DIR/config"

# remember the current wallpaper so uninstall can put it back
if [ ! -f "$APP_DIR/previous-wallpaper" ] && [ -z "${LIB_NO_APPLY:-}" ]; then
  /usr/bin/osascript -e 'tell application "System Events" to get POSIX path of (picture of current desktop as alias)' > "$APP_DIR/previous-wallpaper" 2>/dev/null || rm -f "$APP_DIR/previous-wallpaper"
fi

say "  [3/5] Creating the background task (LaunchAgent)..."
cat > "$PLIST" <<PLISTEOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>$APP_DIR/lifeinbloom-update.sh</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>StartInterval</key><integer>3600</integer>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>0</integer><key>Minute</key><integer>5</integer></dict>
  <key>StandardOutPath</key><string>$APP_DIR/launchd.log</string>
  <key>StandardErrorPath</key><string>$APP_DIR/launchd.log</string>
</dict>
</plist>
PLISTEOF
if command -v plutil > /dev/null 2>&1; then plutil -lint "$PLIST" > /dev/null || { say "  The task file looks wrong."; exit 1; }; fi

if [ -z "${LIB_NO_LAUNCHCTL:-}" ]; then
  UIDN="$(id -u)"
  launchctl bootout "gui/$UIDN/$LABEL" > /dev/null 2>&1
  if ! launchctl bootstrap "gui/$UIDN" "$PLIST" > /dev/null 2>&1; then launchctl load -w "$PLIST" > /dev/null 2>&1; fi
fi

say "  [4/5] Setting today's wallpaper now..."
say "        If a box asks whether Terminal (or bash) may control \"System Events\", click OK."
LIB_VERBOSE=1 bash "$APP_DIR/lifeinbloom-update.sh" --force
RC=$?
if [ "$RC" -eq 2 ]; then
  say ""; say "  macOS blocked the change. Open System Settings > Privacy & Security > Automation,"
  say "  switch on \"System Events\" for Terminal, then run this installer again."
elif [ "$RC" -ne 0 ]; then say "  The first update did not work. Details: $APP_DIR/update.log"; fi
if [ -z "${LIB_NO_LAUNCHCTL:-}" ]; then launchctl kickstart "gui/$(id -u)/$LABEL" > /dev/null 2>&1; fi   # lets the background task ask for its permission now, while you are watching

say "  [5/5] Done."
say ""
say "  The wallpaper now updates itself every day just after midnight, every hour when needed,"
say "  at login, and after your Mac wakes up. Log file: $APP_DIR/update.log"
say "  To remove everything later, run uninstall.sh (or Uninstall.command)."
exit 0
