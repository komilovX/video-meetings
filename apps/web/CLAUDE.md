@AGENTS.md

# apps/web

Next.js frontend for the video-meetings monorepo.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript
- Tailwind CSS 4
- ESLint (`eslint-config-next`) + Prettier (`eslint-config-prettier` disables stylistic conflicts)

## Commands

Run from this directory, or from the repo root with `--workspace=web`.

- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run lint` — ESLint
- `npm run format` / `npm run format:check` — Prettier write/check

## Structure

- `src/app/` — App Router routes, layouts, global styles
- `public/` — static assets

## Development Workflow

- UI'da har qanday o'zgarish qilinganda, o'zgarish qanday ishlayotganini vizual ravishda albatta test qilib ko'rish (dev serverda ochib, natijani ko'rish) va barchasini `ui-ux-pro-max` skillidan tekshirish kerak. Shundagina topshiriq yakunlangan deb hisoblanadi.

## Notes

- No state management, API client, or auth wired up yet — this is the initial scaffold only.
- Part of an npm workspaces monorepo; dependencies are installed from the repo root (`npm install` at `/`), not from within this directory.
