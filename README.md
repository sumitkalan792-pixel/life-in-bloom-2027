# Life in Bloom — 2027 🌸

A wallpaper for your iPhone that **grows a new flower every day of 2027**.
Day 1 = one flower. Day 365 = a full garden. Everything is calculated on a small free server, in India time (Asia/Kolkata).

Preview pictures are in the `samples` folder: 1 Jan, 1 Apr, 1 Jul, 1 Oct and 31 Dec.

**You do not need to write or understand any code.** You only need to click through the steps below.
It takes about 20–30 minutes the first time. You need: a free GitHub account, a free Vercel account, and your iPhone.

---

## What every part does (in plain words)

| Piece | What it is |
|---|---|
| **GitHub** | A website that stores your project files (like Google Drive for code). |
| **Vercel** | A free service that reads those files and puts the wallpaper maker online at a web address. |
| **iOS Shortcuts** | An app already on your iPhone. Every night it opens your web address, downloads the new picture, and sets it as your Lock Screen. |

Your wallpaper address will look like `https://life-in-bloom-2027.vercel.app/api/wallpaper`.
Opening it in any browser shows today's wallpaper as a normal image.

---

## STEP 1 — Unzip the project

1. Download `life-in-bloom-2027.zip` and **unzip** it (double-click it on Windows/Mac; on iPhone, tap it in Files).
2. You get a folder named `life-in-bloom`. Inside you can see folders called `api`, `assets`, `lib`, `public`, `samples`, `scripts`, `test` and some files such as `package.json`, `vercel.json`, `README.md`.
3. Do your GitHub upload from a **computer** (a laptop is much easier than a phone for this step).

## STEP 2 — Put the files on GitHub

1. Go to **github.com** and sign in (or click **Sign up** — it is free).
2. Click the **+** at the top right → **New repository**.
3. **Repository name:** type `life-in-bloom-2027`.
4. Choose **Public** (Private also works, but Public is simplest).
5. Leave everything else untouched (do **not** tick "Add a README"). Click **Create repository**.
6. On the next page click the small link **“uploading an existing file”**.
7. Open your unzipped `life-in-bloom` folder. Press **Ctrl+A** (Windows) or **Cmd+A** (Mac) to select **everything inside it** (all the folders and files), and **drag them all into the GitHub page**.
   * Drag the **contents** of the folder, not the folder itself — `package.json` must end up at the top level of the repository, not inside another folder.
8. Wait until every file shows as uploaded (the images are a few MB, so this can take a minute or two).
9. Scroll down and click the green **Commit changes** button.
10. Check: the repository front page should now list `api`, `assets`, `lib`, `public`, … and `package.json`, `vercel.json`.

> If GitHub complains about the number of files, upload in two batches (first the folders `api`, `assets`, `lib`, `public`; then everything else). Commit after each batch.

## STEP 3 — Put it online with Vercel

1. Go to **vercel.com** → **Sign Up** → choose **Continue with GitHub** (this links the two, no password needed). Choose the **Hobby** (free) plan if asked.
2. On your Vercel dashboard click **Add New… → Project**.
3. Find `life-in-bloom-2027` in the list and click **Import**. (If it isn't shown, click “Adjust GitHub App Permissions” and allow access to that repository.)
4. On the settings page **change nothing**. Framework Preset should say **Other**. Do not add Environment Variables. (There is nothing to fill in — no keys, no database.)
5. Click **Deploy**. Wait about one minute until you see confetti / “Congratulations”.
6. Click **Continue to Dashboard**. Under **Domains** you will see your address, for example `life-in-bloom-2027.vercel.app`.
7. **Test it:** open `https://YOUR-ADDRESS.vercel.app/api/wallpaper` in your browser. You should see a tall picture of the garden. 🎉
   * Also try the friendly preview page: `https://YOUR-ADDRESS.vercel.app/` (pick any date).
   * The very first picture after a quiet period can take a few seconds to appear. That is normal.

**If you see a Vercel login page instead of the picture:** in Vercel open your project → **Settings → Deployment Protection** → switch **Vercel Authentication** **off** → Save. Then try again. (Shortcuts cannot log in, so the address must be open.)

**Test any day of 2027** by adding `?date=YYYY-MM-DD` to the address:

* `/api/wallpaper?date=2027-01-01` — one flower
* `/api/wallpaper?date=2027-06-15` — mid-June, roses blooming
* `/api/wallpaper?date=2027-12-31` — complete garden
* `/api/wallpaper?date=2026-12-01` — before the year starts: all seedlings
* `/api/wallpaper?date=2028-02-01` — after the year ends: the finished garden stays

## STEP 4 — Install it on your iPhone with Shortcuts

Use iOS 17 or newer. Wording of buttons can differ slightly between iOS versions.

### 4A. Create the shortcut

1. Open the **Shortcuts** app → tap **+** (top right) to make a new shortcut.
2. Tap the name at the top → **Rename** → `Life in Bloom`.
3. Tap **Add Action**, search **Get Contents of URL**, tap it.
4. Tap the blue **URL** word and type your address: `https://YOUR-ADDRESS.vercel.app/api/wallpaper`
   (Tap the little arrow **›** on the action: Method must be **GET**.)
5. Tap **+** under it, search **Set Wallpaper Photo** (on some iOS versions it is called **Set Wallpaper**) and tap it.
6. In that action make sure it says: **Contents of URL** ➜ **Lock Screen** (tap the blue word to choose Lock Screen).
7. Tap the small arrow **›** to expand the action's options and turn **OFF**:
   * **Crop to Subject** (if shown)
   * **Show Preview**  ← very important, otherwise iOS asks you to confirm every time.
8. Tap **Done**.
9. **Run it once by hand:** tap the shortcut. iPhone will ask permission to *allow downloading from your address* and to *change the wallpaper* — tap **Allow** both times. Your Lock Screen should now show Life in Bloom.

### 4B. Make it update itself every night

1. In Shortcuts tap the **Automation** tab (bottom) → **+** (top right) → **Create Personal Automation** (or **New Automation**) → **Time of Day**.
2. Set the time to **12:05 AM**, **Repeat: Daily**. Tap **Next**.
3. Tap **Add Action**, search **Run Shortcut**, tap it, tap the blue **Shortcut** word and choose **Life in Bloom**. Tap **Next**.
4. Choose **Run Immediately** (not “Ask Before Running”). Turn **Notify When Run** off if you like. Tap **Done**.

Make sure your iPhone's time zone is set to India (Settings → General → Date & Time → Set Automatically ON). The server itself always uses India time, so a flower always blooms at midnight India time.

> Tip: Shortcuts automations run best when the phone has internet at that moment. If one night is missed, run the `Life in Bloom` shortcut by hand — the picture always shows the correct day.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Picture does not show at the web address | Wait 1–2 minutes after deploying. Open Vercel → your project → **Deployments**; the top one must say **Ready**. |
| Vercel login page appears | Turn off **Vercel Authentication** (see Step 3). |
| Shortcut asks for confirmation every time | Turn off **Show Preview** in the Set Wallpaper action. |
| Wallpaper looks zoomed | Turn off **Crop to Subject**; make sure only **Lock Screen** is chosen. The image is exactly the iPhone 16 size (1179 × 2556). |
| Wallpaper did not change overnight | Open Shortcuts → Automation: make sure it says **Run Immediately** and is switched on. Run the shortcut by hand once. |
| “Invalid date” message in browser | Use the format `?date=2027-04-01` (year-month-day with dashes). |
| Wrong flower count | Make sure the address has no `?date=` in the Shortcut. |

If you change any file in GitHub, Vercel redeploys automatically.

---

## Design choices and numbers

* **Size:** 1179 × 2556 px (iPhone 16). The top ~800 px is kept clear for the iOS clock and widgets. There is no fake clock, date, battery or phone frame.
* **Grid:** 365 plants — 20 rows of 18 plus a last row of 5, centred. Every plant stays in the same spot all year, and every flower keeps the same look once bloomed.
* **Monthly flowers:** Jan Carnation · Feb Violet · Mar Daffodil · Apr Daisy · May Lily of the Valley · Jun Rose · Jul Delphinium · Aug Poppy · Sep Aster · Oct Marigold · Nov Chrysanthemum · Dec Narcissus. Each has 3 muted colour variants.
* **“Today” glow:** today's flower has a very soft golden glow behind it so you can find it.
* **Percentage:** `days left ÷ 365`, rounded to a whole number. It never shows 100% unless it is before 1 January, and never shows 0% until all 365 days have bloomed (e.g. 1 day left shows 1%).
* **Quotes:** one for each month (Jan “A new year, a tender beginning.” … Dec “Still time to grow.”). Before the year it shows January's, after the year December's.
* **No caching:** the server tells browsers, Vercel's network and Shortcuts never to keep an old copy.
* **Free tier:** each picture takes roughly 1–3 seconds to draw and is about 3.3–3.7 MB (Vercel's limit is 4.5 MB). One request per day is nothing for the free plan.

## Licences (all free to use)

* **Code:** MIT (see `LICENSE`).
* **Fonts:** Cormorant Garamond, SIL Open Font License 1.1 (`assets/fonts/OFL-CormorantGaramond.txt`). Bundled in the project; nothing is downloaded at run time.
* **Flowers, leaves, paper texture, shadows:** drawn by the code in this project (original vector artwork, no stock images, no AI image service, no paid API).

## For the curious (optional — skip if you like)

Only needed if you ever want to run things on a computer with Node.js 22:

```
npm install        # installs the one dependency (the image drawing library)
npm test           # runs the 32 automated checks
npm run samples    # re-creates the pictures in /samples
npm run build:background   # re-creates assets/background.png (the paper + corner foliage)
```

Project map: `api/wallpaper.js` (the web address) · `lib/dates.js` (India-time calendar maths) · `lib/layout.js` (where each plant sits) · `lib/flowers.js` (botanical drawings) · `lib/render.js` (puts it all together and makes the PNG) · `assets/` (fonts + paper background) · `test/` (automated checks).
