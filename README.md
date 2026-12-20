# WonderPals — Safe AI Learning Pals for Kids

A full-stack, voice-first AI learning companion for children **ages 5–15** (inspired by apps like Askie), with a lovable on-screen mascot, maths/English/science/logic puzzles, and a full parent dashboard.

## Features

- **On-screen avatar mascot** — Buster (default), Nova, Pip & Ember. The character floats, listens, thinks and talks with animated states.
- **Full voice AI** — browser speech recognition + spoken answers (speech synthesis), with a microphone-recording transcription fallback. Optional cloud AI keys upgrade the tutor; a built-in offline tutor always works.
- **Multi-provider AI** — **OpenAI, Mistral AI, NVIDIA NIM, Groq and Google Gemini** are all supported. In the parent dashboard (🤖 AI provider & models), pick a provider, paste its API key, and a **live dropdown of that provider's available models** appears — choose any model and set it via env var.
- **Character choice** — kids can switch pals (parent can lock this).
- **Filters** — subject (Maths, English, Science, Logic, Curiosity), stage of years (ages 5–7 → 12–15), and difficulty.
- **Puzzles & XP** — seeded library + “Surprise me” generator, instant explanations, stored attempts, levels and badges.
- **Parent sign-in & dashboard** — hashed passwords, httpOnly sessions, **10 permission on/off switches** (AI chat, microphone, spoken answers, puzzles, each subject, character switching, strict safe mode), stage/year selection, daily-minute budget, and full stored conversation transcripts.
- **CRUD pages** — create / edit / delete child profiles, puzzles and characters (dedicated pages, ownership-checked APIs).
- **Stored data** — PostgreSQL via Drizzle ORM: accounts, sessions, profiles, characters, puzzles, chat messages, attempts.

## Demo

Click **“🚀 Start the demo”** on the home page (or **“Open demo instantly”** on the sign-in page) — it signs you in as the demo parent and opens the kid zone. No typing needed.

Manual demo credentials:

```
Email:    parent@wonderpals.ai
Password: wonder123
```

## Run locally

```bash
npm install
# set DATABASE_URL in .env (PostgreSQL)
npx drizzle-kit push
npm run dev
```

Optional AI keys (server-side only):

```
OPENAI_API_KEY=...        # or GEMINI_API_KEY=...
```

## Push to GitHub

```bash
git init
git add .
git commit -m "WonderPals: safe AI learning pals for kids"
git branch -M main
git remote add origin https://github.com/roryhotson-oss/wonderpals.git
git push -u origin main
```

> `.env` is git-ignored — never commit secrets. Set `DATABASE_URL` (and AI keys) in your host’s environment variables.

## Can this become an APK?

Yes — three practical routes:

1. **PWA (already included)** — `public/manifest.webmanifest` makes it installable on Android/Chrome (“Add to Home screen”) with no store needed.
2. **Trusted Web Activity / Bubblewrap** — wrap the deployed URL into a signed Play Store APK/AAB.
3. **Capacitor** — `capacitor.config.ts` is included. Deploy the app first, set `server.url` to your deployment, then:

```bash
npm i -D @capacitor/cli @capacitor/core @capacitor/android
npx cap add android
npx cap sync
npx cap open android   # build the signed APK/AAB in Android Studio
```

Because WonderPals is full-stack (Next.js server + PostgreSQL), the APK points at your hosted backend rather than bundling the database on-device.
