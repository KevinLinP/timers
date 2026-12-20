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

## Deploy

Live at https://timers.klptos.org, served by Cloudflare Workers static assets (`wrangler.jsonc`). Firestore and Auth stay on Firebase; `timers.klptos.org` is listed in Firebase Auth's authorized domains. Cache headers live in `static/_headers`.

Pushing to `main` deploys automatically (`.github/workflows/deploy.yml`): lint, check, test, build, then `wrangler deploy`. It needs a `CLOUDFLARE_API_TOKEN` repo secret (a Cloudflare API token from the "Edit Cloudflare Workers" template, scoped to this account and the `klptos.org` zone).

Firestore rules aren't deployed by the workflow. By hand:

```bash
npx wrangler login               # once per machine
npm run deploy                   # builds, then deploys the site to Cloudflare
npx firebase-tools login         # once per machine
npm run deploy:rules             # Firestore rules + indexes
```

Firebase project: `timers-d2570` (see `.firebaserc`; web config in `src/lib/firebase/config.ts`).
