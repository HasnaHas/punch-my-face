# PUNCH MY FACE

A playful, arcade-style full-stack virtual punching simulator built with **React + TypeScript + Vite + Tailwind CSS + Framer Motion** and a real **Firebase** backend (Authentication, Cloud Firestore, Firebase Storage, and Cloud Functions).

> **Strictly No Music**: This app contains **zero background music, zero instrumental tracks, and zero autoplay music**. Only short boxing punch impact sound effects, subtle comic pops, and funny spoken voice reactions are permitted.

---

## Features

- **Arcade Boxing Interface**: Coral red, hot pink, orange, cream, yellow, and deep purple concentric glowing ring aesthetic with custom glossy 3D vector boxing gloves and comic POW!/BAM!/K.O.! starbursts.
- **Authentication (Real Firebase Auth)**:
  - **Guest Login** (Firebase Anonymous Authentication) — instant play with temporary session uploads and upgrade prompt when saving permanently.
  - **Google Login** (Firebase Google Provider) — automatic profile creation, popup with mobile redirect fallback.
  - **Account Linking** — seamlessly links guest accounts to Google via `linkWithPopup` so guest data is preserved (plus Cloud Function fallback migration when needed).
  - **Logout** — returns cleanly to the welcome page.
- **Photo Upload & Camera**:
  - Gallery upload (JPEG, JPG, PNG, WEBP) with strict type, size (max 8 MB), and dimension (120×120 to 6000×6000 px) validation.
  - Live front-camera capture via `getUserMedia` with permission and device error handling.
  - Private per-user Firebase Storage vault (`users/{uid}/photos/`).
- **Main Punching Game**:
  - Alternating left & right animated boxing gloves with left hook, right hook, straight punch, and special finishing punch trajectories aimed directly at tap coordinates.
  - Touch & mouse support with input cooldown to keep animations crisp and smooth.
  - **5 Progressive Non-Graphic Cartoon Damage Levels** (`1–3`, `4–7`, `8–12`, `13–20`, `20+` punches) using purely visual SVG/CSS overlays — **the original photo is never modified or overwritten**.
- **Voice & SFX Audio System (Zero Music)**:
  - Pre-generated non-musical punch impact WAV assets in `public/assets/audio/punches/` (`jab.wav`, `hook.wav`, `thud.wav`, `uppercut.wav`, `finisher.wav`).
  - Non-musical comic UI pops in `public/assets/audio/notifications/`.
  - Local prerecorded voice reaction slots organized by category in `public/assets/audio/reactions/` (`first/`, `medium/`, `strong/`, `max/`, `restart/`, `change/`) with graceful missing-file handling and optional browser speech fallback after user interaction.
  - Independent mute toggle, voice toggle, voice volume slider, and punch SFX volume slider.
- **Funny Popups**: Non-blocking animated comic notifications scaled by damage level.
- **User Profile & Saved Photo Vault**: Avatar, editable display name, email, account type, stats, recent matches, saved photos management (select, rename, delete with confirmation modal).
- **Settings Page**: Persists audio & notification preferences in Firestore (`userSettings/{uid}`), profile settings, privacy info, guest upgrade, and logout.

---

## Project Structure

```
src/
  components/    Header, BoxingGloves, FaceDisplay, PunchEffects, PunchCounter,
                 FunnyPopup, AudioControls, ImageUploader, ProtectedRoute,
                 GuestUpgradeModal, ConfirmModal, LogoMark
  pages/         Home, Login, Game, Profile, Settings
  services/      firebase, authService, photoService, storageService, gameService
  hooks/         useAuth, useAudio, usePunchGame
  utils/         punchLevels, voiceMessages, validators
  types/         index.ts
public/
  assets/
    gloves/      left-glove.svg, right-glove.svg
    effects/     comic-burst.svg
    audio/
      punches/       jab.wav, hook.wav, thud.wav, uppercut.wav, finisher.wav
      notifications/ pop.wav, whoosh.wav
      reactions/     README.md + category folders (first, medium, strong, max, restart, change)
functions/
  src/index.ts   onSavedPhotoDeleted, migrateGuestData, deleteAccountData
firestore.rules
storage.rules
firestore.indexes.json
firebase.json
vercel.json
.env.example
```

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure Firebase environment variables**:
   Copy `.env.example` to `.env` and fill in your Firebase Web App config:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```

3. **Enable Firebase Services in the Firebase Console**:
   - **Authentication → Sign-in method**: Enable **Google** and **Anonymous**.
   - **Authentication → Settings → Authorized domains**: Add `localhost` and your production domain(s) (Vercel / Firebase Hosting).
   - **Cloud Firestore**: Create database in production mode.
   - **Firebase Storage**: Enable Storage.

4. **Deploy Security Rules & Indexes**:
   ```bash
   firebase login
   firebase use <your-project-id>
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

5. **(Optional) Build & Deploy Cloud Functions**:
   ```bash
   cd functions && npm install && npm run build && cd ..
   firebase deploy --only functions
   ```

6. **Run locally**:
   ```bash
   npm run dev
   ```

7. **Production build**:
   ```bash
   npm run build
   ```

---

## Custom Prerecorded Human Voice Clips

See [public/assets/audio/reactions/README.md](public/assets/audio/reactions/README.md) for the exact folder layout and filenames to drop your own recorded `.wav` / `.mp3` human voice reactions into. **No music allowed.**

---

## Deployment

### Option A: Vercel
1. Push this repo to GitHub.
2. Import the repository in Vercel.
3. Add all 6 `VITE_FIREBASE_*` environment variables in Vercel Project Settings.
4. Deploy — `vercel.json` handles SPA routing and asset caching automatically.
5. Add your Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains**.

### Option B: Firebase Hosting
```bash
npm run build
firebase deploy --only hosting
```
`firebase.json` is pre-configured for SPA rewrites (`** -> /index.html`) and immutable asset caching.

Demo : https://punch-my-face.vercel.app/

