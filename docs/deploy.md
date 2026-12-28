# Putting the website online (GitHub + Vercel)

## A. You already deployed the iPhone version — update it (5 minutes)
1. Unzip `life-in-bloom-2027-v2.zip`.
2. Open your repository on **github.com** → **Add file → Upload files**.
3. Select **everything inside** the unzipped `life-in-bloom` folder (all folders and files) and drag it into the page. Files with the same name are replaced; new folders (`assets/sprites`, `clients`, `docs`, …) are added. Wait until all uploads finish.
4. Click **Commit changes**.
5. Vercel notices and redeploys by itself (about a minute). Check **Vercel → your project → Deployments** shows **Ready**.
6. Test: `https://life-in-bloom-2027.vercel.app/api/wallpaper` (your old iPhone picture, unchanged) and `https://life-in-bloom-2027.vercel.app/api/wallpaper?platform=windows&width=1920&height=1080&theme=dark` (a new landscape dark wallpaper), `…/api/status` (small JSON) and the preview page `https://life-in-bloom-2027.vercel.app/`.
Hidden files (names starting with a dot such as `.vercelignore`) may be skipped by drag-and-drop. If so: **Add file → Create new file** → name `.vercelignore` → paste the 5 lines `clients`, `docs`, `samples`, `test`, `scripts` (one per line) → Commit. (Without it everything still works; the deployment is just bigger.)

## B. First-time deployment (new GitHub + Vercel accounts)
1. **github.com** → sign up (free) → **+ → New repository** → name `life-in-bloom-2027` → Public → **Create repository** → **uploading an existing file**.
2. Drag **everything inside** the unzipped `life-in-bloom` folder into the page (if GitHub limits the number of files, upload in two batches: first `api`, `assets`, `lib`, `public`; then the rest) → **Commit changes**.
3. **vercel.com** → sign up with GitHub (Hobby/free plan) → **Add New… → Project** → **Import** `life-in-bloom-2027` → leave every setting (Framework: *Other*, no environment variables) → **Deploy**.
4. Open `https://YOUR-ADDRESS.vercel.app/api/wallpaper` — you should see the garden.
5. If a Vercel login page appears instead: Project → **Settings → Deployment Protection** → turn **Vercel Authentication** off.

Everything the website needs (fonts, paper textures, foliage, flowers) is inside the project. No keys, no database, no paid service.

## Free-plan notes
* One picture takes about 1–3 seconds to draw (a 4K desktop one ~3–6 s). The status check used by the Windows/macOS/Android updaters is a ~10 ms call.
* Each device downloads at most once per day, so normal personal use stays far inside Vercel's free limits. If you share the address with very many people, check Vercel's current fair-use limits.
* Responses are limited by Vercel to about 4.5 MB; the server keeps every picture below ~4.3 MB automatically.
