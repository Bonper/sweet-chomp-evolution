# EvoBites

*Eat. Grow. Evolve.*

An original, mobile-first casual arcade game built with **Phaser 3**, **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **PWA support**, and **Capacitor Android packaging**.

## Features

- **Playable Phaser 3 Arcade Engine**: Move smoothly with one-finger touch drag, optional floating virtual joystick, WASD, Arrow Keys, or mouse. Gobble treats, build combos, chomp smaller rivals, dodge spiky hazards, grab power-ups (Magnet, Speed, Shield, 2x Score), and evolve mid-run.
- **18 Original Monster Designs**: 5 full 3-stage evolution families (*Mochi Puffs*, *Cocoa Cubs*, *Gummy Sprouts*, *Fizz Fins*, *Prism Sprites*) plus 3 rare/epic special variants rendered procedurally with glossy 3D-inspired cartoon shading.
- **5 Worlds & 20 Data-Driven Levels**: *Candy Garden*, *Chocolate Valley*, *Jelly Forest*, *Sweet Ocean*, and *Rainbow Kingdom* — each with unique generated diorama world art, treats, hazards, music moods, and increasing difficulty.
- **Offline Progression (No Account Required)**: IndexedDB primary persistence with safe `localStorage` fallback saving coins, XP, player level, unlocked monsters, stars, daily login streak, daily missions, achievements, statistics, reward history, and settings (including **EN / VN** language selection).
- **Synthesized Web Audio Engine**: Original procedural munching pops, combo chimes, growth swells, evolution fanfares, button clicks, and looping melodies per world mood with master mute and independent Music/SFX volume sliders.
- **4 Platform-Specific Experiences**:
  - **iPhone / iPad Safari & Home Screen PWA**: Full playable game with Safari **Add to Home Screen** guide (never shows Android APK download UI).
  - **Android browser & Android PWA**: Minimal **EvoBites** landing page with the official logo and direct **Download APK** button pointing to `/downloads/evobites.apk`.
  - **Installed Android Capacitor APK**: Launches the full game directly without download or PWA install prompts.
  - **Desktop browser**: Full playable game.
- **Privacy-Conscious Advertising Architecture**: Separate Web Ad and Capacitor AdMob adapters with test/production ID separation, consent gating, interstitial cooldown caps, and zero fake ads or simulated rewards. Monetization remains disabled by default until real credentials are configured.

## Local Development & Verification

```bash
npm install --legacy-peer-deps
npm run dev      # Local dev server (port 3000)
npm test         # Run automated Vitest suite
npm run lint     # TypeScript type-check
npm run build    # Production build + PWA manifest & service worker
```

> Note: `--legacy-peer-deps` avoids the optional `esbuild` peer-version warning from Vite 8 when installing with npm.

## Web Deployment

Deploy the static `dist/` directory to any static host (Cloudflare Pages, Netlify, Vercel, GitHub Pages, or Cloud Run) with no backend server or VPS required:

```bash
npm run build
```

Configure optional variables from `.env.example` in your hosting platform's environment settings.

## GitHub Deployment (Desktop & Mobile)

### Option 1: Direct GitHub Connect / Export (Fastest on Mobile or Desktop)
1. Use the **GitHub** button in your workspace to push the complete repository directly to a new or existing GitHub repo.
2. Confirm that `node_modules/`, `dist/`, `.env`, and signing keys are excluded (handled automatically by `.gitignore`).

### Option 2: Phone Browser / Mobile Upload (Using the Exported Archive)
1. Download the exported ZIP archive and extract it into a folder on your phone (Files app on iPhone/iPad or Files by Google on Android).
2. In your mobile browser, go to [github.com/new](https://github.com/new) and create a new repository (for example, `sweet-chomp-evolution`).
3. Tap **uploading an existing file** on the new repository page.
4. Select all extracted project files **except** `node_modules/` and `dist/` (keep hidden files like `.gitignore`, `.env.example`, and `.github/workflows/android-apk.yml`).
5. Tap **Commit changes**.

### Option 3: Command Line (Desktop / Termux)
```bash
git init
git add .
git commit -m "Upgrade branding to EvoBites"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## Generating Android APK (Debug & Signed Release)

The repository includes `capacitor.config.ts`, a minimal privacy-respecting `android/app/src/main/AndroidManifest.xml`, `android/app/build.gradle`, and `.github/workflows/android-apk.yml`.

### Option A: Automated via GitHub Actions
1. Push this repository to GitHub.
2. Open the **Actions** tab → select **Build Android APK** → click **Run workflow**.
3. Choose `debug` (no signing required) or `release` (requires signing secrets below).
4. Download the generated `.apk` artifact from the completed workflow run.

### Required Secrets for Signed Release APKs
Generate an upload keystore locally:
```bash
keytool -genkey -v -keystore release.keystore -alias sweetchomp -keyalg RSA -keysize 2048 -validity 10000
base64 -w 0 release.keystore
```
Add these repository secrets under **Settings → Secrets and variables → Actions**:
- `ANDROID_KEYSTORE_BASE64`: Base64-encoded contents of `release.keystore`
- `ANDROID_KEYSTORE_PASSWORD`: Keystore password
- `ANDROID_KEY_ALIAS`: Key alias (e.g., `sweetchomp`)
- `ANDROID_KEY_PASSWORD`: Key password

### Hosting the Direct Android APK Download
The Android browser landing page links directly to `/downloads/evobites.apk`. Place your built/signed APK file at:
```
public/downloads/evobites.apk
```
before deploying so the **Download APK** button serves the real file directly (the service worker intentionally ignores `downloads/**` and `**/*.apk`).

## Enabling Real Advertising (Optional)

Advertising is intentionally disabled (`VITE_AD_PROVIDER="disabled"`) until valid credentials are provided:

1. Copy `.env.example` to `.env` (or configure secrets in CI/hosting).
2. Set `VITE_AD_PROVIDER="web"` or `VITE_AD_PROVIDER="admob"`.
3. Keep `VITE_AD_TEST_MODE="true"` during QA using official test IDs.
4. For Android AdMob, install `@capacitor-community/admob`, supply your real `ADMOB_APP_ID` in `AndroidManifest.xml`, and configure production ad unit IDs before switching `VITE_AD_TEST_MODE="false"`.
5. Never commit real secrets or private signing files.
