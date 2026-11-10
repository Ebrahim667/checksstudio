# Accounts, landing page & Convex

## What's where

```
src/
  Root.tsx                 route map (/, /login, /register, /app, 404)
  config/
    routes.ts              every path in one place
    site.ts                brand name, domain, nav, support email ← edit when you buy the domain
    env.ts                 picks the auth backend from VITE_* variables
  auth/
    types.ts               AuthUser / AuthContextValue — the only auth shape pages see
    AuthContext.ts         useAuth()
    AuthProvider.tsx       chooses Convex or the local dev backend
    backends/
      ConvexAuthProvider   production: Convex + Convex Auth (email & password)
      LocalAuthProvider    development: accounts in this browser's localStorage
    guards.tsx             <RequireAuth>, <RedirectIfAuthed>
    validation.ts          form rules (shared limits with convex/auth.ts)
    AccountMenu.tsx        avatar menu in the studio's top bar
  site/
    pages/                 Landing, Login, Register, Studio (wraps App), NotFound
    sections/              landing sections: Hero, PatternBook, HowItWorks, AiShowcase, Features, FinalCta
    components/            header, footer, WovenCanvas, form fields, auth layout
    site.css               all landing / auth styles (reuses the studio's colour tokens)
convex/
  schema.ts                database (auth tables now; add your own beside them)
  auth.ts                  Password provider, sign-up profile, password rule
  auth.config.ts, http.ts  Convex Auth wiring
  users.ts                 `viewer` query: the signed-in user's profile
```

The studio (`App.tsx`, `lib/`, `ai/`, `server/agent`) is untouched apart from an optional
`accountSlot` prop that puts the account menu in the top bar.

## Running without a backend (now)

`pnpm dev` works as before. With no `VITE_CONVEX_URL`, sign-up / sign-in use the **dev backend**:
accounts are kept in the browser only, and the auth pages say "Dev mode". Good for building UI;
not for real users.

## Connecting Convex

1. `npx convex dev`
   Log in, create a project. It writes `CONVEX_DEPLOYMENT` and `VITE_CONVEX_URL` to `.env.local`,
   generates `convex/_generated/`, and pushes the functions in `convex/`. Leave it running while you develop.
2. In another terminal: `npx @convex-dev/auth`
   Sets `SITE_URL`, `JWT_PRIVATE_KEY` and `JWKS` on your Convex deployment.
3. Restart `pnpm dev`. The "Dev mode" note disappears — accounts are now real and stored in Convex.
   You can see users in the Convex dashboard → Data → `users`.

Optional: once `convex/_generated/api` exists, replace `anyApi` with `api` in
`src/auth/backends/ConvexAuthProvider.tsx` for fully typed function calls.

## Going live on your domain

1. `npx convex deploy` → production deployment. Set its env vars in the Convex dashboard
   (or rerun `npx @convex-dev/auth --prod`), with `SITE_URL=https://your-domain`.
2. Build the site with the production URL: `VITE_CONVEX_URL=https://<prod>.convex.cloud pnpm build`.
3. Host it: `pnpm start` serves `dist/` and the AI API from one Node process (it falls back to
   `index.html` for `/login`, `/app`, … so deep links work). Behind any static host instead,
   add an SPA rewrite of all paths to `/index.html` and run `server/` separately for `/api`.
4. Update `SITE.url` and `SITE.supportEmail` in `src/config/site.ts`, and the meta tags in `index.html`.

## Extending

- **New page:** add the component to `src/site/pages`, the path to `config/routes.ts`, and a `<Route>` in
  `Root.tsx` (wrap in `<RequireAuth>` for members only).
- **New landing section:** a component in `src/site/sections`, then drop it into `Landing.tsx`;
  add an entry to `LANDING_NAV` to link it from the header.
- **Google / GitHub sign-in:** add the provider in `convex/auth.ts`; call
  `signIn('google')` via a new method on `AuthContextValue`.
- **Cloud-saved designs:** add a `designs` table (sketched in `convex/schema.ts`), queries/mutations
  that check `getAuthUserId`, and use the exported `convex` client from `ConvexAuthProvider.tsx`.
- **Another auth vendor:** write a provider that fills `AuthContext` and select it in `AuthProvider.tsx`.
  No page changes.
- **Password reset / email verification:** Convex Auth's Password provider supports both with an
  email sender (e.g. Resend); add a `/forgot` page against the same context.
