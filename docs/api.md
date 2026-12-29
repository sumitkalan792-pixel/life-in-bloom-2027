# Wallpaper address (API) reference

Base address: `https://life-in-bloom-2027.vercel.app` (use your own Vercel address if you deployed your own copy).

## `GET /api/wallpaper`
Returns a real picture (PNG or JPEG), never a web page.

| Parameter | Values | Default | Meaning |
|---|---|---|---|
| `platform` | `ios`, `android`, `windows`, `macos` (also `mac`, `win`, `iphone`) | none | Gives a sensible default size and, for Windows/macOS, keeps room for the taskbar / dock / menu bar |
| `width`, `height` | whole pixels, 320 – 7680 each | platform default | Your screen. Give **both** or neither |
| `theme` | `light` | `light` | This release has the light (ivory paper) design only. Leave it out, or use `theme=light`. Any other value is refused with a 400 message |
| `format` | `auto`, `png`, `jpg` | `auto` | `auto` = PNG up to ~3.3 megapixels (phones), JPEG above that |
| `date` | `YYYY-MM-DD` | today (India time) | For testing any day. Before 2027 = unbloomed garden, after 2027 = complete garden |

Platform defaults: ios 1179×2556 · android 1080×2400 · windows 1920×1080 · macos 2560×1600.

**The old iPhone Shortcuts address still works exactly as before:** `/api/wallpaper` (with no `platform`, `width`, `height`, `theme` or `format`) returns the original 1179 × 2556 PNG, byte for byte.

### Layouts
* Screen shape narrower than 0.78 (width ÷ height) → **portrait layout**: empty space at the top for the clock, garden below, flowers in corners.
* Otherwise → **landscape layout**: centred garden with wide free margins on both sides for desktop icons, room at the bottom for the taskbar / dock.
* The number of columns is chosen per screen so the plants are as large as possible. There are always exactly 365 plants, and plant *n* is always in the same place for a given screen size.

### Limits (to protect the free server)
* Accepted shapes: width ÷ height between 0.40 and 3.6.
* Pictures are drawn at most 3840 px on the long edge and 9.2 megapixels. A bigger screen (for example 5K) is accepted and drawn at the capped size with exactly the same shape (header `X-Size-Note` says so); your system scales it to fit.
* `format=png` above ~3.3 megapixels is refused (it would exceed Vercel's 4.5 MB response limit). Use `jpg`.
* Pictures are never cached (`Cache-Control: no-store`).

### Answers
`200` picture · `400` plain-text explanation (bad date, size, platform …) · `405` wrong method · `500` unexpected error.
Useful headers: `X-Days-Bloomed`, `X-Days-Left`, `X-Percent-Left`, `X-Calendar-Date`, `X-Layout-Size`, `X-Theme`.
`HEAD` requests return those headers instantly without drawing anything.

## `GET /api/status`
Tiny JSON used by the Windows, macOS and Android updaters to skip downloads when nothing changed:
`{"date":"2027-04-01","phase":"during","bloomed":91,"remaining":274,"percentRemaining":75,"timezone":"Asia/Kolkata"}`. Optional `?date=`.

## Examples
* Windows 1080p: `/api/wallpaper?platform=windows&width=1920&height=1080&format=jpg`
* MacBook Air 13" (2560×1664): `/api/wallpaper?platform=macos&width=2560&height=1664&format=jpg`
* Samsung S24 on 1 July 2027: `/api/wallpaper?platform=android&width=1080&height=2340&date=2027-07-01`
