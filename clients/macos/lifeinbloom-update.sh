#!/bin/bash
# Life in Bloom 2027 - daily wallpaper updater for macOS (Intel and Apple Silicon).
# Started by the LaunchAgent that install.sh creates. Safe to run by hand at any time.
#  1. finds your main display's real pixel size
#  2. asks the website which day it is (tiny request)
#  3. stops if today's wallpaper is already set
#  4. otherwise downloads the right picture and sets it as your desktop picture
# Needs only tools that ship with macOS: bash, curl, awk, sed, osascript, system_profiler.
# Settings the user can change are in:  ~/Library/Application Support/LifeInBloom/config
# (LIB_* environment variables exist only for the automated tests.)

APP_DIR="${LIB_ROOT:-$HOME/Library/Application Support/LifeInBloom}"
CONFIG="$APP_DIR/config"
STATE="$APP_DIR/state"
LOG="$APP_DIR/update.log"
PICS="$APP_DIR/wallpapers"
LOCK="$APP_DIR/lock.d"
mkdir -p "$APP_DIR" "$PICS"

log() {
  printf '%s  %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$LOG"
  if [ "${LIB_VERBOSE:-0}" = "1" ]; then printf '%s\n' "$*"; fi
}
# keep the log small
if [ -f "$LOG" ] && [ "$(wc -c < "$LOG")" -gt 200000 ]; then : > "$LOG"; fi

# ---- settings ----
BASE_URL="https://life-in-bloom-2027.vercel.app"
THEME="auto"
if [ -f "$CONFIG" ]; then
  v=$(sed -n 's/^BASE_URL=//p' "$CONFIG" | head -n 1); [ -n "$v" ] && BASE_URL="$v"
  v=$(sed -n 's/^THEME=//p' "$CONFIG" | head -n 1);    [ -n "$v" ] && THEME="$v"
fi
BASE_URL="${BASE_URL%/}"

# ---- only one copy at a time (a lock folder; stale after 15 minutes) ----
if ! mkdir "$LOCK" 2>/dev/null; then
  if [ -n "$(find "$LOCK" -maxdepth 0 -mmin +15 2>/dev/null)" ]; then rmdir "$LOCK" 2>/dev/null; mkdir "$LOCK" 2>/dev/null || exit 0
  else log "Another update is already running."; exit 0; fi
fi
cleanup() { rmdir "$LOCK" 2>/dev/null; rm -f "$PICS/download.tmp" "$APP_DIR/headers.tmp"; }
trap cleanup EXIT

# ---- screen size: the main display's real pixels (not the "looks like" size) ----
detect_size() {
  if [ -n "${LIB_WIDTH:-}" ] && [ -n "${LIB_HEIGHT:-}" ]; then echo "$LIB_WIDTH $LIB_HEIGHT"; return; fi
  local out size sp=/usr/sbin/system_profiler
  [ -x "$sp" ] || sp=$(command -v system_profiler || true)
  out=""
  [ -n "$sp" ] && out=$("$sp" SPDisplaysDataType 2>/dev/null)
  size=$(printf '%s\n' "$out" | awk '
    /Resolution:/ { if (match($0, /[0-9]+ x [0-9]+/)) { cur = substr($0, RSTART, RLENGTH); if (first == "") first = cur } }
    /Main Display: Yes/ { if (cur != "") { main = cur } }
    END { if (main != "") print main; else print first }')
  size=$(printf '%s' "$size" | sed 's/ x / /')
  if [ -z "$size" ]; then log "Could not detect the display size; using 2560x1600."; size="2560 1600"; fi
  echo "$size"
}

theme_name() {
  case "$THEME" in light|dark) echo "$THEME"; return;; esac
  if [ "$(defaults read -g AppleInterfaceStyle 2>/dev/null)" = "Dark" ]; then echo dark; else echo light; fi
}

CURL="curl --silent --show-error --fail --connect-timeout 20 --max-time 120 --retry 4 --retry-delay 15 --retry-connrefused"
if [ -n "${LIB_FAST:-}" ]; then CURL="curl --silent --show-error --fail --connect-timeout 5 --max-time 60 --retry 2 --retry-delay 1"; fi

read -r WIDTH HEIGHT <<EOF2
$(detect_size)
EOF2
THEME_USED=$(theme_name)

STATUS=$($CURL "$BASE_URL/api/status" 2>&1) || { log "ERROR: could not reach $BASE_URL ($STATUS)"; exit 1; }
TODAY=$(printf '%s' "$STATUS" | sed -n 's/.*"date":"\([0-9-]*\)".*/\1/p')
if [ -z "$TODAY" ]; then log "ERROR: unexpected answer from the website."; exit 1; fi

if [ "${1:-}" != "--force" ] && [ -f "$STATE" ]; then
  s_date=$(sed -n 's/^date=//p' "$STATE"); s_w=$(sed -n 's/^width=//p' "$STATE"); s_h=$(sed -n 's/^height=//p' "$STATE")
  s_t=$(sed -n 's/^theme=//p' "$STATE"); s_f=$(sed -n 's/^file=//p' "$STATE")
  if [ "$s_date" = "$TODAY" ] && [ "$s_w" = "$WIDTH" ] && [ "$s_h" = "$HEIGHT" ] && [ "$s_t" = "$THEME_USED" ] && [ -f "$s_f" ]; then
    log "Already up to date for $TODAY (${WIDTH}x${HEIGHT}, $THEME_USED). Nothing to do."
    exit 0
  fi
fi

URL="$BASE_URL/api/wallpaper?platform=macos&width=$WIDTH&height=$HEIGHT&theme=$THEME_USED&format=jpg"
TMP="$PICS/download.tmp"
if ! ERR=$($CURL -D "$APP_DIR/headers.tmp" -o "$TMP" "$URL" 2>&1); then log "ERROR: download failed ($ERR)"; exit 1; fi
CAL=$(tr -d '\r' < "$APP_DIR/headers.tmp" | sed -n 's/^[Xx]-[Cc]alendar-[Dd]ate: *//p' | tail -n 1)
[ -z "$CAL" ] && CAL="$TODAY"
MAGIC=$(od -An -tx1 -N2 "$TMP" | tr -d ' \n')
if [ "$MAGIC" != "ffd8" ] || [ "$(wc -c < "$TMP")" -lt 20000 ]; then log "ERROR: the download was not a valid picture. Keeping the current wallpaper."; exit 1; fi
FINAL="$PICS/life-in-bloom-$CAL-${WIDTH}x${HEIGHT}-$THEME_USED.jpg"
mv -f "$TMP" "$FINAL"

if [ -z "${LIB_NO_APPLY:-}" ]; then
  # Needs the one-time "control System Events" permission (see the macOS guide).
  if ! ERR=$(/usr/bin/osascript - "$FINAL" 2>&1 <<'APPLESCRIPT'
on run argv
  set p to item 1 of argv
  tell application "System Events"
    tell every desktop
      set picture to (POSIX file p)
    end tell
  end tell
end run
APPLESCRIPT
  ); then
    log "ERROR: macOS did not allow changing the wallpaper: $ERR"
    log "Fix: System Settings > Privacy & Security > Automation: allow it to control System Events. See the guide."
    exit 2
  fi
fi

{ echo "date=$TODAY"; echo "width=$WIDTH"; echo "height=$HEIGHT"; echo "theme=$THEME_USED"; echo "file=$FINAL"; } > "$STATE"
log "Wallpaper set for $CAL (${WIDTH}x${HEIGHT}, $THEME_USED): $FINAL"
# keep only the three newest pictures
ls -t "$PICS"/life-in-bloom-*.jpg 2>/dev/null | tail -n +4 | while IFS= read -r old; do rm -f "$old"; done
exit 0
