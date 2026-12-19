# 🥊 PUNCH MY FACE

<p align="center">
  <strong>A playful, arcade-style virtual punching simulator.</strong>
  <br>
  Built with React, TypeScript, Vite, Tailwind CSS, Framer Motion and Firebase.
</p>

<p align="center">
  <a href="https://punch-my-face.vercel.app/">
    <img src="https://img.shields.io/badge/🚀_LIVE_DEMO-PLAY_NOW-ff4f70?style=for-the-badge" alt="Live Demo">
  </a>
  <a href="https://github.com/HasnaHas/punch-my-face">
    <img src="https://img.shields.io/badge/GitHub-REPOSITORY-181717?style=for-the-badge&logo=github" alt="GitHub Repository">
  </a>
</p>

---

## 🎮 Live Website Preview

<p align="center">
  <a href="https://punch-my-face.vercel.app/">
    <img src="./PunchYou.png" alt="Punch My Face Website Preview" width="100%">
  </a>
</p>

<p align="center">
  <em>Click the screenshot to explore the live website!</em>
</p>

---

> **Strictly No Music:** This app contains zero background music, zero instrumental tracks, and zero autoplay music. Only boxing punch impact sound effects, subtle comic pops, and funny spoken voice reactions are permitted.

## ✨ Features

- **Arcade Boxing Interface:** Coral red, hot pink, orange, cream, yellow, and deep purple concentric glowing ring aesthetic with custom glossy 3D vector boxing gloves and comic POW!/BAM!/K.O.! starbursts.

- **Authentication (Firebase Authentication):**
  - **Guest Login:** Firebase Anonymous Authentication for instant gameplay.
  - **Google Login:** Firebase Google Provider with automatic profile creation.
  - **Account Linking:** Links guest accounts to Google accounts while preserving user data.
  - **Logout:** Returns users to the welcome page.

- **Photo Upload & Camera:**
  - Gallery upload supporting JPEG, JPG, PNG and WEBP.
  - Image validation (maximum 8 MB and supported dimensions).
  - Live front-camera capture using `getUserMedia`.
  - Private per-user Firebase Storage vault.

- **Main Punching Game:**
  - Alternating left and right animated boxing gloves.
  - Left hook, right hook, straight punch and special finishing punch animations.
  - Touch and mouse support.
  - Five progressive non-graphic cartoon damage levels based on punch count.
  - Original uploaded photo is preserved and never overwritten.

- **Voice & SFX Audio System (Zero Music):**
  - Punch impact WAV sound effects.
  - Comic notification sound effects.
  - Prerecorded human voice reaction slots.
  - Optional browser speech fallback after user interaction.
  - Independent mute, voice toggle and volume controls.

- **Funny Popups:** Animated comic notifications based on damage levels.

- **User Profile & Saved Photo Vault:** Profile information, account type, statistics, recent matches and saved photo management.

- **Settings Page:** Audio preferences, notification preferences, profile settings, privacy information, guest account upgrade and logout.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Type safety |
| Vite | Development and build tool |
| Tailwind CSS | Styling |
| Framer Motion | Animations |
| Firebase Authentication | User authentication |
| Cloud Firestore | User data and settings |
| Firebase Storage | Photo and audio storage |
| Firebase Cloud Functions | Backend operations |
| Vercel | Website deployment |

---

## 📁 Project Structure

```text
src/
  components/
    Header
    BoxingGloves
    FaceDisplay
    PunchEffects
    PunchCounter
    FunnyPopup
    AudioControls
    ImageUploader
    ProtectedRoute
    GuestUpgradeModal
    ConfirmModal
    LogoMark

  pages/
    Home
    Login
    Game
    Profile
    Settings

  services/
    firebase
    authService
    photoService
    storageService
    gameService

  hooks/
    useAuth
    useAudio
    usePunchGame

  utils/
    punchLevels
    voiceMessages
    validators

  types/
    index.ts

public/
  assets/
    gloves/
    effects/
    audio/
      punches/
      notifications/
      reactions/

functions/
  src/index.ts

firestore.rules
storage.rules
firestore.indexes.json
firebase.json
vercel.json
.env.example
PunchYou.png
README.md
```

---

## 🚀 Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/HasnaHas/punch-my-face.git
cd punch-my-face
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase environment variables

Copy `.env.example` to `.env` and add your Firebase Web App configuration.

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Never commit your private `.env` file.

### 4. Enable Firebase services

In the Firebase Console:

- Enable Google and Anonymous Authentication.
- Add your website domains to Authorized Domains.
- Create a Cloud Firestore database.
- Enable Firebase Storage if using photo and audio cloud uploads.

### 5. Deploy security rules and indexes

```bash
firebase login
firebase use <your-project-id>
firebase deploy --only firestore:rules,firestore:indexes,storage
```

### 6. Optional: Deploy Cloud Functions

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

### 7. Run locally

```bash
npm run dev
```

### 8. Production build

```bash
npm run build
```

---

## 🔊 Custom Prerecorded Human Voice Clips

See [public/assets/audio/reactions/README.md](public/assets/audio/reactions/README.md) for the folder structure and filenames used to add custom `.wav` and `.mp3` human voice reactions.

**No background music is included or permitted.**

---

## 🌐 Deployment

### Vercel

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Configure the six `VITE_FIREBASE_*` environment variables.
4. Deploy the project.
5. Add the Vercel domain to Firebase Authentication Authorized Domains.

### Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```

---

## 🔗 Project Links

- **Live Website:** https://punch-my-face.vercel.app/
- **GitHub Repository:** https://github.com/HasnaHas/punch-my-face

---

<p align="center">
  Made with ❤️ and a little bit of virtual punching! 🥊
</p>
