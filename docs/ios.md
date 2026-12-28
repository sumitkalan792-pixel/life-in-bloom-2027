# iPhone / iPad (iOS Shortcuts)

**If you already installed the original shortcut, you do not have to change anything.** Its address `…/api/wallpaper` still returns exactly the same picture.

## New: other iPhones, dark theme
The original address makes a picture for iPhone 15 / 16 (1179 × 2556). For another model, add its screen size, for example:

| iPhone | Add to the address |
|---|---|
| iPhone 15, 15 Pro, 16 | *(nothing — default)* |
| iPhone 16 Pro | `?platform=ios&width=1206&height=2622` |
| iPhone 16 Pro Max | `?platform=ios&width=1320&height=2868` |
| iPhone 14 Pro Max, 15 Plus / Pro Max, 16 Plus | `?platform=ios&width=1290&height=2796` |
| iPhone 12 / 13 / 14 | `?platform=ios&width=1170&height=2532` |
| iPhone SE (3rd gen) | `?platform=ios&width=750&height=1334` |

(Sizes are from Apple's published specifications as I know them; check your model's "Resolution" under Apple's Tech Specs if unsure.) For a dark wallpaper add `&theme=dark`. Pictures above ~3.3 megapixels arrive as JPEG automatically — Shortcuts handles that fine.

## Install (first time)
1. Open **Shortcuts** → **+** → rename it `Life in Bloom`.
2. **Add Action → Get Contents of URL** → URL: `https://life-in-bloom-2027.vercel.app/api/wallpaper` (plus any extra from the table). Method **GET**.
3. **+ → Set Wallpaper Photo** (on some iOS versions **Set Wallpaper**) → choose **Contents of URL** and **Lock Screen**.
4. Expand the action (**›**) and turn **off** *Crop to Subject* and *Show Preview*.
5. Run it once by hand and tap **Allow** when asked.
6. **Automation tab → + → Personal Automation → Time of Day** → 12:05 AM, Daily → **Run Shortcut** → `Life in Bloom` → **Run Immediately**.

Full deployment steps (GitHub + Vercel) are in `docs/deploy.md`.
