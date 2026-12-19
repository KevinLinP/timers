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
cp .env.example .env   # then fill in the Firebase web config
npm run dev
```

## Checks

```bash
npm test        # Vitest: unit + component tests (jsdom, no real browser)
npm run check   # svelte-check / TypeScript
npm run lint    # Prettier + ESLint
```

## Deploy

```bash
npx firebase-tools login   # once per machine
npm run deploy             # builds, then deploys hosting + Firestore rules
```

Set the Firebase project ID in `.firebaserc` first.
