# Deploying Checks Studio on Vercel

The website is served as static files; the AI assistant runs as two Vercel functions
(`/api/health`, `/api/design`) built from the same code as the local server
(`server/handlers.ts`). `pnpm build:vercel` packages both into `.vercel/output/`.

## 1. Convex production (once)

1. Convex dashboard → project **checks-studio** → *Settings* → **Generate Production Deploy Key**. Copy it.
2. Give production its sign-in keys (in a terminal, in the project folder):
   ```
   npx @convex-dev/auth --prod
   ```
   Site URL: your live address, e.g. `https://checksstudio.com` (or the `*.vercel.app` URL for now).

## 2. Vercel project

1. vercel.com → sign in with GitHub → **Add New… → Project** → import **checksstudio**.
2. **Build and Output Settings**
   - Framework Preset: **Other**
   - Build Command: `pnpm vercel-build` (runs `convex deploy --cmd "pnpm build:vercel"` from package.json)
   - Output Directory / Install Command: leave as default
3. **Environment Variables**
   | Name | Value | Environments |
   |---|---|---|
   | `CONVEX_DEPLOY_KEY` | the key from step 1 | Production |
   | `GEMINI_API_KEY` | your Gemini key | Production (and Preview if you use previews) |
   | `LLM_MODEL` | optional, defaults to `gemini-3.8-flash` | |
4. **Deploy.** Open the `*.vercel.app` link and test: home page, sign up, save a design, the AI assistant.
5. *Settings → General → Node.js Version*: **22.x**. *Settings → Functions*: keep **Fluid compute** on
   (lets an AI request run up to 5 minutes).
6. *Settings → Functions → Function Region*: **Dublin, Ireland (dub1)**. The Convex database is in
   `eu-west-1` (Ireland); running the AI function next to it makes the daily-limit check fast.
   Vercel's default region is Washington, USA. Redeploy after changing it.

`convex deploy` pushes the backend to production and builds the site against it; the AI functions get
the production Convex URL baked in, so no `CONVEX_URL` setting is needed. Every push to `main` redeploys.

## 3. Analytics

Project → **Analytics** tab → **Enable**, then redeploy. Page views appear after the next visits.
The `<Analytics />` component is already in `src/Root.tsx`; it sets no cookies.

## 4. Your domain

Project → *Settings* → **Domains** → add `yourdomain.com` (and `www.yourdomain.com`).
Vercel shows the DNS records to create at your registrar — usually an **A** record for `@` and a
**CNAME** for `www`. Use exactly the values Vercel displays. HTTPS is automatic.
(Buying the domain inside Vercel skips the DNS step.)

Then point sign-in at the domain:
```
npx convex env set SITE_URL https://yourdomain.com --prod
```
and update `SITE.url` in `src/config/site.ts`.

## Notes

- Vercel's free **Hobby** plan is for non-commercial use. If you start charging, move to Pro.
- Preview deployments (from branches/PRs) have no `CONVEX_DEPLOY_KEY` and will fail to build — that's
  fine if you deploy only from `main`; otherwise add a Convex *preview* deploy key for Preview.
- The Express server (`pnpm start`) still works for any Node host (Render, Railway…).
