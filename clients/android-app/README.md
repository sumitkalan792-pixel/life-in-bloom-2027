# Life in Bloom — Android app (source code)

A very small native app (Kotlin, no Compose, no ads, no analytics). Features:
* Detects your screen size automatically and downloads the matching wallpaper.
* **Refresh now** button and **apply to** home / lock / both. The wallpaper is always the light (ivory paper) design — no theme detection or theme setting.
* Updates itself daily: Android **WorkManager** runs a job just after midnight India time (re-armed after every run) plus a safety-net job every ~6 hours. Each run first asks `/api/status` (tiny) and only downloads when the day, size or settings changed.
* Opening the app also catches up if an update was missed (older than 20 h).
* **Battery help:** shows brand-specific advice (Samsung, Xiaomi/Redmi/POCO, OnePlus/OPPO/realme, Huawei/Honor, vivo, Pixel), a button to Android's battery-optimisation settings, a link to dontkillmyapp.com, and a red warning if nothing worked for more than 36 h.
* **Two permissions only:** `INTERNET` and `SET_WALLPAPER` (both granted automatically at install; no storage, location, notification or background-location permissions).

## Build the APK (Android Studio, ~15 minutes the first time)
1. Install **Android Studio** (free): https://developer.android.com/studio
2. **File → Open…** and choose this folder (`android-app`, the one containing `settings.gradle.kts`). Wait for "Gradle sync" to finish (it downloads what it needs; first time takes a few minutes). If Studio offers *"Update Gradle / AGP"* you can accept.
3. Menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**. When the notification appears click **locate**: the file is `app/build/outputs/apk/debug/app-debug.apk`.
4. Copy it to your phone (USB, Drive, email). Open it. Android asks to allow **Install unknown apps** for your file manager/browser → allow once. Google Play Protect may say the app is unrecognised (it is a home-built debug app) → **Install anyway**.
5. Open **Life in Bloom**. It shows your screen size and downloads the wallpaper. Tap **Open battery settings** and follow the advice for your brand.

Command line instead: `./gradlew assembleDebug` (Android Studio creates the wrapper files on first sync; or run `gradle wrapper` once if you have Gradle installed).

### Signed release APK (optional)
Build → **Generate Signed App Bundle / APK** → APK → create a key store (keep the file and passwords safe) → **release**.

## Honest status
* **Not compiled or run here.** The build environment for this project has no Android SDK, so I could not produce an APK or test the app. The code uses only standard Android APIs and two small libraries (`androidx.core`, `androidx.work`), but a first build on your machine may need small fixes (for example a newer Android Gradle Plugin version that Android Studio suggests).
* Some phones apply one wallpaper to both screens, or ignore the home/lock choice. Samsung "Good Lock", live wallpapers or manufacturer theme stores can override it.
* Android scrolling home-screen wallpapers on some launchers crop a little at the sides; the picture is made for the exact screen shape.

## Files
`app/src/main/java/app/lifeinbloom/wallpaper/`: `MainActivity.kt` (screen) · `WallpaperUpdater.kt` (download + apply) · `Scheduler.kt` (background timing) · `UpdateWorker.kt` · `Prefs.kt` (settings).
