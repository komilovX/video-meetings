# apps/api

Nest.js backend for the video-meetings monorepo.

## Stack

- Nest.js 11, Express platform, TypeScript
- Jest (unit + e2e)
- ESLint (typescript-eslint) + Prettier (`eslint-config-prettier` / `eslint-plugin-prettier`)

## Commands

Run from this directory, or from the repo root with `--workspace=api`.

- `npm run start:dev` — start with watch mode
- `npm run build` — compile to `dist/`
- `npm run start:prod` — run compiled build
- `npm run lint` — ESLint (`--fix`)
- `npm run format` — Prettier write
- `npm run test` / `test:watch` / `test:cov` / `test:e2e`

## Structure

- `src/` — app module, controller, service, entrypoint (`main.ts`)
- `test/` — e2e tests (Jest config in `test/jest-e2e.json`)

## Notes

- No modules, database, or auth wired up yet — this is the initial scaffold only.
- Part of an npm workspaces monorepo; dependencies are installed from the repo root (`npm install` at `/`), not from within this directory.
