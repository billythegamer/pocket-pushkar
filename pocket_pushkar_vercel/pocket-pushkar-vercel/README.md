# Pocket Pushkar — Vercel Deployment Guide

This folder gives you a **shareable live web app link** where your **Gemini API key stays completely hidden** on the server (never exposed in the browser).

## 3-Minute Setup (No Coding Required)

### 1. Get your Gemini API key
1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in.
2. Click **Create API key** and copy it somewhere safe.
3. Optional: enable pay-as-you-go billing on Google AI Studio to avoid free-tier daily/per-minute caps (note: provider rate limits and your billing cap still apply).

### 2. Upload this folder to GitHub
1. Create a new **private** repository on [GitHub](https://github.com/new) (e.g. `pocket-pushkar`).
2. Upload **all files inside this folder** (`api/`, `public/`, `persona_prompt.md`, `memories.md`, `vercel.json`, `package.json`, `README.md`).

### 3. Deploy on Vercel
1. Go to [Vercel](https://vercel.com/new) and sign in with GitHub.
2. Import your `pocket-pushkar` repository.
3. Before clicking Deploy, expand **Environment Variables** and add:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** *(paste your Gemini API key)*
   - *(Optional)* **Name:** `GEMINI_MODEL` → **Value:** `gemini-2.5-flash`
4. Click **Deploy**.
5. In ~30 seconds, you'll get a live shareable URL like `https://pocket-pushkar.vercel.app`.

## Updating Personality or Memories Anytime
- Edit **`persona_prompt.md`** or **`memories.md`** directly on GitHub (or locally and push).
- Vercel automatically redeploys in a few seconds with the updated personality and jokes.
- Note: Any edits made in the browser's **Setup** tab only apply inside that person's own browser until you update the files in GitHub.

## Privacy & Design Notes
- **`api/chat.js` is stateless**: it does **not** log, store, or forward Somi's messages anywhere except to Google's Gemini API to generate a reply.
- Chat history stays locally in Somi's browser (`localStorage`). There is no hidden admin viewer or draft tracking.
- The app keeps its transparent **AI** label (`Pocket Pushkar` + subtle `AI` badge + `Private` info modal).
