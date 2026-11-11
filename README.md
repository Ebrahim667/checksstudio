# Checks Studio

**Design woven check fabrics (tartans, ginghams, glen checks, tweeds) right in your browser.**

You write a short "recipe" for the cloth, pick your colours and a weave, and Checks Studio draws the
fabric thread by thread, the way a real loom would weave it. When you like it, you export a seamless
pattern image and the exact thread count a mill needs to produce it.

![Checks Studio — the design studio in dark mode](docs/screenshots/studio-dark.jpg)

## How it works

A check pattern is just counting: *how many threads of each colour, in what order*.
In Checks Studio you write that down as a formula:

```
4A 24B 24A 24C 4A
```

`4A` means "4 threads of colour A". The app mirrors or repeats that sequence in both directions and
weaves it with the ground weave you choose — plain, twill, herringbone, satin and more. Change a number
or a colour and the cloth updates instantly.

- **20 weaves** and **12 colour slots**, with ready-made classics to start from
- **Exports:** a seamless repeat (PNG), a large swatch, and the thread count for the mill
- **Share links:** a whole design fits in a link you can send to anyone
- **Light and dark mode**, unlimited undo, keyboard shortcuts

Anyone can open the studio and start designing right away — no sign-up needed. A free account adds
saving designs to your account (available on any device) and the AI assistant.

## The AI design assistant

Describe what you want in plain words — *"an Italian suiting check in grey flannel with a sky-blue
windowpane"* — and the assistant designs it for you: the colours, the formula and the weave.

Behind the scenes it doesn't just guess. It's a small AI agent (built with LangGraph and Google Gemini) that:

1. **Designs** — writes a complete design from your request and what's currently on screen
2. **Checks** — runs it through the app's own rules, exactly as the studio would draw it
3. **Repairs** — if anything wouldn't work (a missing colour, a broken formula), it gets the exact
   problem back and fixes it, before you ever see it

You can keep refining ("make it warmer", "thinner over-check"), limit it to only the colours or only
the pattern, and undo any answer in one step. Free accounts get **10 AI messages a day**.

![The Checks Studio home page in dark mode](docs/screenshots/landing-dark.jpg)

## Built with

React · TypeScript · Vite · Convex (accounts and saved designs) · Express · LangGraph + Google Gemini

---

## For developers

```bash
pnpm install
cp .env.example .env    # add your GEMINI_API_KEY
npx convex dev          # links a Convex project and writes .env.local (keep it running)
npx @convex-dev/auth    # one-time: sign-in keys for that project
pnpm dev                # app on http://localhost:5173, AI server on :8787
pnpm test               # tests (no API key needed)
```

Requires Node 22.9+. Accounts, hosting and how the pieces fit together are explained in
[docs/ACCOUNTS.md](docs/ACCOUNTS.md).

Contact: [ebrahimaldubai667@gmail.com](mailto:ebrahimaldubai667@gmail.com)
