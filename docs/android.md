# Android — installation guide

Two options. Pick **one**.

| | Option 1: MacroDroid | Option 2: Native app |
|---|---|---|
| Effort | ~5 minutes in the MacroDroid app | Build once in Android Studio (~15 min), or ask a friend to build the APK |
| Screen size | you type it | detected automatically |
| Home vs lock choice | choose it in the Set Wallpaper action | buttons inside the app |
| Downloads | ~3 times a day | only when the day changed |
| Extra app needed | MacroDroid (free) | no |

* **Option 1 →** read `clients/android-macrodroid/README.md`
* **Option 2 →** read `clients/android-app/README.md` (Android Studio project in `clients/android-app/`)

## Background updates — please read
Android (especially Xiaomi, OPPO, vivo, Huawei, Samsung and OnePlus) may stop background apps. For either option set the app's battery use to **Unrestricted** and allow **Autostart**. Brand instructions: https://dontkillmyapp.com . The native app shows the right instructions for your phone and warns you if nothing worked for 36 hours.

## Status of testing
Neither option was run on a real phone. The Android app source was **not compiled** (no Android SDK in my build environment), so no APK is included.
