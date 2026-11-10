
# Checks Studio

A browser app for designing **check textiles** (tartans, ginghams, glen checks, tweeds). Write a
thread formula like `2E 3F 12A 4B`, pick colours and a weave, and the app renders the cloth the way
a loom would weave it.

A public landing page at `/`, sign-up and sign-in at `/register` and `/login`, and the designer at `/app`
for signed-in users. Accounts run on Convex (or a browser-only dev backend until Convex is connected) — see
[docs/ACCOUNTS.md](docs/ACCOUNTS.md). The optional AI assistant runs on a small local server so your API key
never reaches the browser.

## Features

- Thread formula with mirror or repeat setts, separate warp and weft
- 20 ground weaves (plain, twills, herringbone, satins, and more)
- Save designs locally, share by link, import/export as JSON
- Exports: seamless repeat PNG, large swatch PNG, thread count TXT
- **AI design assistant** — describe a cloth ("an Italian suiting check in grey flannel with a sky-blue
  windowpane") and it writes the palette, formula and weave for you, or refines what's on screen

## Run locally

```bash
pnpm install
cp .env.example .env   # then put your GEMINI_API_KEY in it
pnpm dev               # app on http://localhost:5173, AI server on :8787
pnpm build             # static site in dist/
pnpm start             # AI server that also serves dist/ (production)
pnpm test              # all tests (no API key needed)
```

Requires Node 20.12+. Without an API key the app works as before and the assistant says it is unavailable.
Press <kbd>/</kbd> to jump to the assistant.

## Tech

React 18 · TypeScript · Vite · React Router · Convex + Convex Auth · Express · LangGraph.js + LangChain (Gemini)

## AI assistant

```
browser (AiDock)  ──POST /api/design──▶  server/index.ts  ──▶  LangGraph agent
       ▲                                                      START → compose → check → END
       └──────── server-sent events: progress + result ───────          ▲         │
                                                                         └─ repair ┘
```

- `compose` sends the current design, the conversation and the request to Gemini, which answers with a
  complete design as structured output (`server/agent/schema.ts`).
- `check` runs that design through the app's own formula parser and palette rules
  (`server/agent/validate.ts`). If it would not render — unknown colour letter, bad hex, empty formula — the
  exact errors go back to the model, up to 3 attempts.
- The scope switch (Everything / Colours / Pattern) is enforced on the server, not just asked for in the prompt.
- The system prompt (`server/agent/knowledge.ts`) is built from the app's weave catalogue and presets, plus a
  style guide for Italian, tartan, glen, houndstooth, madras, tweed and other check families.
- An AI result is applied as one undo step. Earlier results in the conversation can be restored.

Settings in `.env`: `GEMINI_API_KEY` (required, from https://aistudio.google.com/apikey), `LLM_MODEL`
(default `gemini-3.8-flash`), `PORT`.
