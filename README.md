# Cheaks Studio

A browser app for designing **check textiles** (tartans, ginghams, glen checks, tweeds). Write a
thread formula like `2E 3F 12A 4B`, pick colours and a weave, and the app renders the cloth the way
a loom would weave it.

Runs fully in the browser — no server, no sign-up, no database.

## Features

- Thread formula with mirror or repeat setts, separate warp and weft
- 20 ground weaves (plain, twills, herringbone, satins, and more)
- Save designs locally, share by link, import/export as JSON
- Exports: seamless repeat PNG, large swatch PNG, thread count TXT

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

Requires Node 18+.

## Tech

React 18 · TypeScript · Vite

## Roadmap

- **AI layer (coming later)** — an AI assistant will be added to help generate and refine designs.
