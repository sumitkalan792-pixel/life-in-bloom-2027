#!/bin/bash
# Life in Bloom 2027 - macOS uninstaller. Removes the background task and files, restores your old wallpaper.
LABEL="com.lifeinbloom.wallpaper"
APP_DIR="${LIB_ROOT:-$HOME/Library/Application Support/LifeInBloom}"
AGENTS="${LIB_AGENTS_DIR:-$HOME/Library/LaunchAgents}"
PLIST="$AGENTS/$LABEL.plist"
say() { printf '%s\n' "$*"; }
say ""; say "  Life in Bloom 2027 - removing..."
if [ -z "${LIB_NO_LAUNCHCTL:-}" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" > /dev/null 2>&1 || launchctl unload "$PLIST" > /dev/null 2>&1
fi
if [ -f "$PLIST" ]; then rm -f "$PLIST"; say "  Removed the background task."; else say "  (No background task found.)"; fi
PREV=""
[ -f "$APP_DIR/previous-wallpaper" ] && PREV="$(head -n 1 "$APP_DIR/previous-wallpaper")"
if [ -n "$PREV" ] && [ -f "$PREV" ] && [ -z "${LIB_NO_APPLY:-}" ]; then
  /usr/bin/osascript - "$PREV" > /dev/null 2>&1 <<'APPLESCRIPT' && say "  Restored your previous wallpaper." || say "  Could not restore the previous wallpaper; choose one in System Settings > Wallpaper."
on run argv
  tell application "System Events"
    tell every desktop
      set picture to (POSIX file (item 1 of argv))
    end tell
  end tell
end run
APPLESCRIPT
else
  say "  Your previous wallpaper could not be found. Choose a new one in System Settings > Wallpaper."
fi
if [ -d "$APP_DIR" ]; then rm -rf "$APP_DIR"; say "  Deleted the Life in Bloom folder."; fi
say "  All done."
