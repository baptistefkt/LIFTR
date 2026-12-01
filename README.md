# LIFTR

Personal offline-first workout tracker for iOS and Android.

- **Client:** Expo (React Native) + Expo Router
- **Backend:** Convex
- **Auth:** Convex Auth 2.0 email/password (`@convex-dev/auth`)
- **Local DB:** SQLite (`expo-sqlite`)
- **UI:** StyleSheet + strict `src/theme` tokens + `@expo/ui` where native controls fit

## Quick start

```bash
npm install
npx convex dev          # terminal 1 — syncs backend + env
npm start               # terminal 2 — Expo
```

Auth is username/password for now (no email verification). When you add Resend later, remount `authEmail` + `@convex-dev/resend` in `convex/convex.config.ts` and set:

```bash
npx convex env set RESEND_API_KEY <your_key>
npx convex env set SENDER_EMAIL <verified_sender>
npx convex env set SITE_URL liftr://
```

## Product docs

- [Project brief](docs/project-brief.md)
- [PRD](docs/prd.md)

## Architecture snapshot

1. Sign in required (no guest mode).
2. Training data is written to SQLite first.
3. A sync queue uploads idempotent operations to Convex when online.
4. Progression Engine runs on-device after a completed session and creates pending recommendations.
5. Recommendations surface on Home, Progress inbox, and pre-start — never auto-applied.
