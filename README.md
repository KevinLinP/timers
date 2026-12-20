# timers

Personal web timer app: target-time and duration timers with pause/resume, synced across devices.

- SvelteKit + Svelte 5, TypeScript, Tailwind
- Static SPA on Firebase Hosting
- Firebase Auth (Google only) + Firestore live sync

## Requirements

- Node 24 (see `.nvmrc`)

## Develop

```bash
npm install
npm run dev
```

## Checks

```bash
npm test        # Vitest: unit + component tests (jsdom, no real browser)
npm run check   # svelte-check / TypeScript
npm run lint    # Prettier + ESLint
```

## Install and offline

- The site is an installable app: `static/manifest.webmanifest` plus icons in `static/icons/` (source art: `static/icon.svg`).
- `src/service-worker/` caches the built files and the app shell, so the app opens offline. Timers come from Firestore's own offline cache.
- A new version is picked up the next time every tab of the app has been closed.

## Deploy

Live at https://timers.klptos.org, served by Cloudflare Workers static assets (`wrangler.jsonc`). Firestore and Auth stay on Firebase; `timers.klptos.org` is listed in Firebase Auth's authorized domains. Cache headers live in `static/_headers`.

Cloudflare Workers Builds watches this repo and deploys every push to `main`. Its build command is `npm run lint && npm run check && npm test && npm run build`, then `npx wrangler deploy`; those settings live in the Cloudflare dashboard (Worker `timers` → Settings → Builds), not in the repo. GitHub Actions (`.github/workflows/ci.yml`) runs the same checks on every push but doesn't deploy.

Firestore rules are deployed by hand:

```bash
npx wrangler login               # once per machine
npm run deploy                   # builds, then deploys the site to Cloudflare
npx firebase-tools login         # once per machine
npm run deploy:rules             # Firestore rules + indexes
```

Firebase project: `timers-d2570` (see `.firebaserc`; web config in `src/lib/firebase/config.ts`).
