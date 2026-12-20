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

Live at https://timers.klptos.org (also https://timers-d2570.web.app). The custom domain is a DNS-only (not proxied) Cloudflare CNAME to `timers-d2570.web.app`, and it's listed in Firebase Auth's authorized domains.

Pushing to `main` deploys hosting automatically (`.github/workflows/deploy.yml`): lint, check, test, build, then deploy to the live site. It needs the `FIREBASE_SERVICE_ACCOUNT_TIMERS_D2570` repo secret, which `npx firebase-tools init hosting:github` creates.

Firestore rules aren't deployed by the workflow. Deploy them, or deploy everything by hand:

```bash
npx firebase-tools login   # once per machine
npm run deploy             # builds, then deploys hosting + Firestore rules
npx firebase-tools deploy --only firestore:rules   # rules only
```

Firebase project: `timers-d2570` (see `.firebaserc`; web config in `src/lib/firebase/config.ts`).
