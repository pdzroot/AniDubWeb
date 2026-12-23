# AniDubWeb

A fast, secure **React + Vite** anime discovery website designed to be hosted on **Cloudflare Pages** (`.pages.dev`) with a **server-side Railway API proxy** so your backend URL is never leaked in frontend code.

## Features
- Dark, modern responsive UI built with React + Vite
- Trending / Top Anime feed & live Search
- Anime detail modal (poster, rating, episodes, status, synopsis, safe YouTube trailer embed)
- Personal Watchlist saved locally in browser (`localStorage`)
- **Zero-leak architecture:**
  - `functions/api/[[path]].js` reads `RAILWAY_API_URL` from Cloudflare Pages Environment Variables
  - `public/_headers` enforces strict CSP, `X-Frame-Options: DENY`, `nosniff`, and HSTS
  - `sourcemap: false` in production build
  - Safe URL validation (only `https://` URLs allowed for images and trailers)
  - Graceful fallback to public Jikan API (`api.jikan.moe`) if `RAILWAY_API_URL` is not yet configured

## Cloudflare Pages Setup (`.pages.dev`)
1. Push this repo (`AniDubWeb`) to GitHub.
2. Go to [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select `AniDubWeb`.
4. Build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Go to **Settings** → **Environment variables** and add:
   - **Variable name:** `RAILWAY_API_URL`
   - **Value:** `https://your-app-name.up.railway.app` *(HTTPS required, no trailing slash)*
6. Click **Save and Deploy** (or **Redeploy**).

## Local Development
```bash
npm install
npm run dev
```

## Security Notes
- **Never** commit `.env` or `.dev.vars` files (already excluded in `.gitignore`).
- **Never** add a `VITE_` prefix to private keys or URLs you want to keep hidden.
