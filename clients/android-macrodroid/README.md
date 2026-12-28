# Android — Option 1: MacroDroid automation (no coding, no app to build)

**Important honesty note:** MacroDroid's importable template files (`.mdr`) are created by the app itself and I cannot generate or test one here. So instead of a file you may fail to import, this is an exact **recipe** — 8 taps of setup, about 5 minutes. MacroDroid's menu names change slightly between versions; the wording below is what I expect to see but I have **not run it on a phone**.

## You need
* **MacroDroid** (free version is enough for this macro) from Google Play.
* Your screen size in pixels, e.g. `1080 × 2400`. Find it: Settings → About phone (some brands list "Resolution"), or search the web for "*your phone model* screen resolution". Common ones: 1080×2400, 1080×2340, 1440×3120, 1344×2992. If unsure use your phone's aspect ratio (a wrong size only changes sharpness slightly, a wrong *shape* changes cropping).

## Your picture address
Replace the numbers (and `light` with `dark` if you like):

```
https://life-in-bloom-2027.vercel.app/api/wallpaper?platform=android&width=1080&height=2400&theme=light&format=jpg
```
Open it in your phone's browser first — you must see your wallpaper.

## Build the macro
1. Open MacroDroid → **Add Macro** → name it `Life in Bloom`.
2. **Triggers (＋)** — add three:
   * **Date/Time → Day/Time** → time **00:10**, all days of the week. (Midnight India time is 00:00; this is a few minutes after.)
   * **Date/Time → Day/Time** → time **06:00**, all days. (Safety net if the phone was off at 00:10.)
   * **Device Events → Device Boot**. (Catches up after a restart.)
3. **Actions (＋)** — add in this order:
   1. **Connectivity → HTTP Request** → *Request type* **GET** → *URL* = your picture address → tick **Save response to file** → choose a folder and file name, e.g. `Pictures/LifeInBloom/today.jpg` → tick **Block next actions until complete**.
   2. **Device Settings → Set Wallpaper** → choose **Image from file** (pick the same `today.jpg`) → choose **Home screen**, **Lock screen** or both (names/options depend on your Android version).
4. **Constraints (optional)**: *Connectivity → Wi-Fi State/Internet* so it only runs online.
5. Save. Tap the macro once → **Test Actions** → your wallpaper should change. Allow any permission MacroDroid asks for (storage / modify wallpaper).

## Keep MacroDroid alive (the #1 reason it "stops working")
Settings → Apps → MacroDroid → Battery → **Unrestricted**, and allow Autostart on Xiaomi/OPPO/vivo/Huawei. Brand-by-brand steps: https://dontkillmyapp.com . MacroDroid itself has a **Home → Troubleshooting** screen that checks this for you.

## Limits of this option
* It always downloads when triggered (about 3 times a day, each a ~2 second job for the server). The native app (Option 2) first asks a tiny "which day is it" question and downloads only when needed.
* No theme picker inside MacroDroid: change `theme=light` to `theme=dark` in the address.
* Screen size is typed in by you, not detected.
