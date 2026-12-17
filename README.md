# Moto Fuel

Log what each fill-up cost and how far it carried you. A rider on a motorbike
travels from your start point (Lopburi, Thailand by default) towards famous
landmarks around the world, and the background changes as your total distance
passes each one. Below that: totals and a chart of distance earned vs. cost per bill.

- **Public site** (`/`): animated journey, summary, chart. A sample version lives at `/demo`.
- **Admin** (`/admin`): add / edit / delete bills, change the start location, distance unit and currency.
- **Login**: *Sign in with Vercel* (OAuth + PKCE), restricted to an allow-list of Vercel user IDs.
- **Stack**: Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind 4 · Supabase Postgres · Vercel.

**Contents**

1. [How bills work](#how-bills-work)
2. [Run it](#run-it) · [Supabase](#1-supabase) · [Sign in with Vercel](#2-sign-in-with-vercel) · [Deploy](#deploy-to-vercel)
3. **[Developer guide](#developer-guide)** — how the code is organised and how to change it
   - [Before you edit: Next.js 16](#before-you-edit-nextjs-16)
   - [How a request flows](#how-a-request-flows)
   - [Project layout](#project-layout)
   - [Rules that keep it safe](#rules-that-keep-it-safe)
   - [Where do I change…?](#where-do-i-change)
   - [Recipes](#recipes)
   - [Database migrations](#database-migrations)
   - [Tests and checks](#tests-and-checks)
   - [Troubleshooting](#troubleshooting)
4. [Security notes](#security-notes) · [Keeping secrets out of a public repo](#keeping-secrets-out-of-a-public-repo)

---

## How bills work

| Bill | You enter |
| --- | --- |
| **0** | the cost (e.g. `140`) |
| **x** | the cost of bill *x* **and** the distance you rode on bill *x‑1*'s fuel |

So the distance typed at bill *x* belongs to the tank bought at bill *x‑1*.

- **The chart** plots each bill's cost, and the distance **entered on that bill**, in the same column. Bill 0 has no
  distance, so the distance bars start at bill 1.
- **Cost per km** divides the *previous* bill's cost by the distance entered on this bill (that is what bill *x‑1*'s fuel
  cost per km). So the newest bill, whose fuel is still in the bike, counts toward *Fuel spent* but not toward *Cost per km*.

- Distances are stored in **km**; the unit setting only changes how they are entered and shown.
- The currency is a **label** only; amounts are never converted.
- Landmark stops are ordered by **straight-line distance** from your start location (change it in Settings).

## Run it

Requires Node 20.19+ (Node 22+ recommended; Vercel's default is fine).

```bash
npm install
cp .env.example .env.local   # then fill it in (see below)
npm run db:migrate           # creates the fuel_* tables in Supabase
npm run dev                  # http://localhost:3000
```

Open `/demo` any time to see the app with sample data, before anything is configured.
To work on the **admin** pages locally you need your own Vercel OAuth app (step 2 below) with
`http://localhost:3000/api/auth/callback` as a callback URL, and your Vercel user ID in `ADMIN_USER_IDS`.

### 1. Supabase

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and
`POSTGRES_URL_NON_POOLING` (the Vercel ↔ Supabase integration creates these).
`npm run db:migrate` applies the SQL files in [`supabase/migrations/`](supabase/migrations/). They are
idempotent, only create `fuel_*` tables, and never drop or alter anything else.
(Prefer the dashboard? Paste a file into the Supabase SQL editor instead.)

Both tables have RLS enabled **with no policies** and no grants for `anon`/`authenticated`: the public
API can't read or write them. The app talks to them only from the server with the service-role key.

### 2. Sign in with Vercel

1. In Vercel: your team's **Settings → Apps → Create**. Give it a name and save.
2. **Authorization Callback URLs**: add `http://localhost:3000/api/auth/callback` and your production URL
   `https://<your-domain>/api/auth/callback`. (Preview deployments have different URLs; add one if you want to log in there.)
3. **Authentication**: choose **`client_secret_post`** (the app sends the secret in the request body).
4. **Permissions**: enable the OpenID Connect scopes **`openid`** and **`profile`**.
5. **Generate** a client secret. Optionally, in **General → Sign-In Access** choose *Members of the team*.
6. Put the values in `.env.local` (and in Vercel's environment variables):

   | Variable | Value |
   | --- | --- |
   | `AUTH_VERCEL_CLIENT_ID` | the app's client ID |
   | `AUTH_VERCEL_CLIENT_SECRET` | the generated secret |
   | `SESSION_SECRET` | 32+ random chars, e.g. `openssl rand -base64 48` |
   | `ADMIN_USER_IDS` | your Vercel user ID (comma-separate several) |
   | `AUTH_BASE_URL` | *optional*: force the public origin used for the callback, e.g. `https://fuel.example.com` |

   Don't know your user ID? Leave `ADMIN_USER_IDS` as a placeholder, click **Continue with Vercel** once, and the
   login page shows the ID of the account you signed in with. Paste it in and restart.

Login is **fail-closed**: with no `ADMIN_USER_IDS`, nobody gets in, even with a valid Vercel account.

### Deploy to Vercel

1. Push this repo to GitHub (`origin` is already `sakp/mono-fuel`) and **import** it in Vercel (framework: Next.js, no config needed).
2. Add the environment variables above (Supabase ones come from the integration).
3. Make sure the production callback URL is registered on the Vercel app (step 2 above).
4. Deploy. Use `AUTH_BASE_URL` only if the callback origin is detected wrongly.

To add or remove an admin later, edit `ADMIN_USER_IDS` in Vercel and redeploy. Removing an ID locks that person out
on their very next request.

---

# Developer guide

This section is for anyone who wants to read, change or extend the source.

## Before you edit: Next.js 16

This is **Next.js 16**, which differs from older versions you may know. Read the matching guide in
`node_modules/next/dist/docs/` before relying on memory (`AGENTS.md` says the same, for AI tools too). The
differences that matter in this repo:

- **`src/proxy.ts` replaces `middleware.ts`.** It only does an optimistic redirect for `/admin` (see [Rules](#rules-that-keep-it-safe)).
- **Cache Components is on** (`cacheComponents: true` in `next.config.ts`). Anything that reads request data
  (`cookies()`, headers, a database call) must run inside a `<Suspense>` boundary or the build fails. The pages
  show a static shell instantly and stream the data in. See `src/app/page.tsx` for the pattern.
- **A `"use server"` file may only export async functions.** Constants, types and helpers shared with client code
  go in `src/lib/` (that is why `action-state.ts` exists).
- **`LayoutProps` and friends are generated.** `npm run typecheck` runs `next typegen` first; running bare `tsc` will
  complain about missing types.
- **React 19** resets a `<form action={…}>` after it runs, which snaps controlled `<select>`s back to their first
  option. The settings and bill-edit forms therefore submit with `onSubmit` + `useTransition`. Keep that pattern for any form
  with controlled inputs.

## How a request flows

```
Browser ──▶ /                  page.tsx ─▶ getPublicData() ─▶ Supabase (service-role key, server only)
                               └▶ <Dashboard>: summarize() + toBillRows() + buildJourney() ─▶ Journey / SummaryCards / FuelChart

Browser ──▶ /admin/*           proxy.ts: no cookie? ─▶ /login          (optimistic only)
                               page.tsx: requireAdmin()                (the real check)
                               form submit ─▶ server action in admin/actions.ts
                                              requireAdmin() ─▶ parse (validation.ts) ─▶ data.ts write ─▶ revalidatePath("/")

Browser ──▶ /login ─▶ /api/auth/login ─▶ vercel.com/oauth/authorize ─▶ /api/auth/callback
                      sets a 10-minute handshake cookie (state, nonce, PKCE verifier)
                      callback checks state, exchanges the code, verifies the ID token,
                      checks ADMIN_USER_IDS, sets the 7-day `fuel_session` cookie ─▶ /admin
```

The public page is **deliberately uncached**: it reads the database on every request, so edits (even direct ones in
Supabase) show up immediately. Read the comment in `src/lib/public-data.ts` before adding `'use cache'` to it; an earlier
tagged-cache version could serve stale data after two quick admin writes.

## Project layout

```
src/
  app/
    layout.tsx, globals.css        root layout, theme tokens (light/dark) and the scene animations
    page.tsx                       public dashboard (data streamed in behind <Suspense>)
    demo/page.tsx                  same dashboard with made-up data from lib/demo.ts
    login/page.tsx                 "Continue with Vercel" + readable error messages
    api/auth/login/route.ts        starts OAuth: sets handshake cookie, redirects to Vercel
    api/auth/callback/route.ts     finishes OAuth: verifies everything, sets the session cookie
    admin/layout.tsx               admin chrome (nav, who-am-I, sign out)
    admin/page.tsx                 bills: add form + table
    admin/settings/page.tsx        start location, unit, currency
    admin/actions.ts               ALL admin mutations (server actions)
  components/
    PageShell.tsx                  header / footer shared by public pages
    journey/Journey.tsx            client: crossfade, progress, milestone strip (click a stop to preview it)
    journey/Scene.tsx              SVG backdrop (sky, hills, clouds, landmark) and the rider layer
    journey/Landmarks.tsx          one hand-drawn SVG silhouette per landmark kind
    dashboard/Dashboard.tsx        composes journey + summary + chart; also the skeleton and setup notice
    dashboard/SummaryCards.tsx     total distance / spent / cost per distance
    dashboard/FuelChart.tsx        hand-rolled SVG charts, tooltip, range pills, chart/table toggle
    admin/BillForm.tsx             add-a-bill form (hides distance for bill 0)
    admin/BillsTable.tsx           inline edit and delete
    admin/SettingsForm.tsx         settings form with presets and a live "first stops" preview
    admin/AdminNav.tsx, ui.tsx     nav and small shared form widgets
  lib/
    stats.ts                       pure bill maths: sortFills, toTanks, toBillRows, summarize   (+ stats.test.ts)
    journey.ts                     LANDMARKS, haversine, buildJourney, locate, START_PRESETS   (+ journey.test.ts)
    units.ts                       km↔mi, number/money/date formatting, CURRENCIES
    validation.ts                  server-side parsing of every admin form   (+ validation.test.ts)
    chart.ts                       axis scale and bar-path helpers   (+ chart.test.ts)
    settings.ts                    Settings type and defaults
    demo.ts                        sample data for /demo
    action-state.ts                shared ActionState type for server actions
    db.ts                          server-only Supabase client (service-role key)
    data.ts                        server-only queries; every write takes an AdminSession
    public-data.ts                 getPublicData(): never throws, classifies failures for the UI
    auth/tokens.ts                 sign/verify session and handshake JWTs, allow-list helpers
    auth/vercel.ts                 authorize URL, PKCE, code exchange, ID-token verification
    auth/env.ts                    reads auth env vars and reports which are missing
    auth/admin.ts                  getAdmin(), requireAdmin(), AdminSession   (+ auth/auth.test.ts)
  proxy.ts                         optimistic redirect for /admin
supabase/migrations/               SQL schema (see Database migrations)
scripts/migrate.mjs                applies the migrations: npm run db:migrate
```

## Rules that keep it safe

Break one of these and you can open a security hole or a hard-to-find bug.

1. **Every admin page and every server action calls `requireAdmin()` first.** A server action is a public POST
   endpoint; hiding a button or guarding a layout is not authorization. The proxy only checks that a cookie exists.
2. **Every database write takes an `AdminSession`** as its first argument (`lib/data.ts`). You can only get one from
   `requireAdmin()`, so a write can't be added without going through the check. Keep that signature on new writes.
3. **The service-role key stays on the server.** Only `lib/db.ts` reads it, and that file imports `server-only`, so
   importing it from a client component fails the build. Never expose it through a `NEXT_PUBLIC_*` variable.
4. **Don't reorder `getAdmin()`.** It reads `cookies()` *before* any early return, on purpose. If it returned early
   when auth isn't configured (as in `next build`), Next would prerender the page with the "not signed in" redirect
   baked in and send every visitor, admins included, to `/login`.
5. **Store distances in km.** Convert at the edges only: `parseDistance` (typed unit → km) on the way in,
   `formatDistance` (km → unit) on the way out. `updateBill` only writes a distance if the field was actually
   changed, so switching units never nudges stored values.
6. **Validate on the server** (`lib/validation.ts`). The browser's `required`/`min` attributes are a convenience only.
7. **Keep the login fail-closed.** An empty `ADMIN_USER_IDS` means nobody gets in.

## Where do I change…?

| I want to change… | Edit |
| --- | --- |
| How cost/km and totals are computed (`toTanks`, `summarize`), or what each chart column shows (`toBillRows`) | `lib/stats.ts` (+ its test) |
| The landmarks, their order or colours | `lib/journey.ts` and `components/journey/Landmarks.tsx` |
| The list of start-city presets | `START_PRESETS` in `lib/journey.ts` |
| The 25 km "you're basically there" cut-off, or the lap length | `MIN_STOP_KM`, `EARTH_CIRCUMFERENCE_KM` in `lib/journey.ts` |
| Currencies offered | `CURRENCIES` in `lib/units.ts` |
| Number / date formatting or locale | `LOCALE` and the `format*` helpers in `lib/units.ts` |
| Limits on cost, distance or dates | `lib/validation.ts` (and the matching `check` in the SQL) |
| Colours, dark mode, fonts | `app/globals.css` (CSS variables) |
| Scene animation speed or reduced-motion behaviour | keyframes in `app/globals.css`, markup in `journey/Scene.tsx` |
| The chart | `dashboard/FuelChart.tsx`, helpers in `lib/chart.ts` |
| Wording on the summary cards | `dashboard/SummaryCards.tsx` |
| Admin form fields | `components/admin/BillForm.tsx`, `BillsTable.tsx`, `SettingsForm.tsx` |
| What an admin action does | `app/admin/actions.ts` |
| Session length | `SESSION_MAX_AGE_SECONDS` in `lib/auth/tokens.ts` |
| OAuth scopes | `SCOPES` in `lib/auth/vercel.ts` (and enable them on the Vercel app) |
| Who may sign in | `ADMIN_USER_IDS` env var, then redeploy |

## Recipes

### Add a landmark

1. In `src/lib/journey.ts`, add the new kind to the `LandmarkKind` union, then add an entry to `LANDMARKS`:

   ```ts
   {
     id: "petra", name: "Petra", country: "Jordan", kind: "petra",
     lat: 30.3285, lng: 35.4444, blurb: "Rose-red city carved into the rock.",
     sky: ["#6aa0d8", "#f5d19b"],   // [top, horizon] gradient
     far: "#a0623f",                // silhouette colour; the art is drawn in this
     ground: "#c9a26a",             // road-side ground
     sun: "sun",                    // "sun" | "moon" (night, with stars) | "none" (overcast)
   },
   ```

   `id` must be unique. The tour order is computed from distance to the start, so the array order doesn't matter.
2. In `src/components/journey/Landmarks.tsx`, draw it as a component and register it in `SHAPES`. Each shape is
   drawn in a **240 × 170** box with its base on `y = 170`, and receives `c1` (main colour), `c2` (lighter detail),
   `cut` (horizon colour, for arches and openings) and `glow` (lit windows). `SHAPES` is typed as
   `Record<LandmarkKind, …>`, so TypeScript will not compile until the new kind has art.
3. Check it visually: run `npm run dev`, open `/demo`, and click stops in the milestone strip to preview each scene.
   Look at it on a small screen and in dark mode too.
4. Run `npm test`. Two tests encode the route from specific starts: from Lopburi, 200 km is **Wat Arun, next stop Angkor**;
   from Paris the nearest stop is **London**. A new landmark that is closer than those will (rightly) break them: update the
   expectation on purpose, not by accident.

Several landmarks may share one `kind` (and so one drawing) if you don't want to draw a new one.

### Add a start-location preset

Add `{ id, name, lat, lng }` to `START_PRESETS` in `src/lib/journey.ts`. The settings page also accepts any typed
latitude/longitude, so presets are only a shortcut.

### Add a currency

Add `{ code: "SEK", name: "Swedish krona" }` to `CURRENCIES` in `src/lib/units.ts`. The code must be a valid ISO 4217
code that `Intl.NumberFormat` understands. No migration is needed (the database only requires three capital letters).

### Add a new setting (for example "fuel type")

1. **Migration**: add `supabase/migrations/0002_<name>.sql` with `alter table public.fuel_settings add column if not exists …`
   (see [Database migrations](#database-migrations)), then `npm run db:migrate`.
2. `lib/settings.ts`: add the field to `Settings` and `DEFAULT_SETTINGS`.
3. `lib/data.ts`: add the column to the `select(...)` and the mapping in `getSettings()`, and to the `upsert` in `saveSettings()`.
4. `lib/validation.ts`: read and validate it in `parseSettings()` and add it to `SettingsInput`.
5. `components/admin/SettingsForm.tsx`: add the input. Its `name` attribute must match the key you read in `parseSettings`.
6. `lib/demo.ts`: add it to `DEMO_SETTINGS`.
7. Add cases to `lib/validation.test.ts`.

### Add a field to each bill (for example litres or station)

Same path as above, through the bills code: a migration on `fuel_fills`; the `Fill` type in `lib/stats.ts`;
`FillRow`, `toFill`, `insertFill`, `updateFill` and the `select` in `lib/data.ts`; a parser in `lib/validation.ts`;
`addBill` / `updateBill` in `app/admin/actions.ts`; `BillForm.tsx` and `BillsTable.tsx`; and `lib/demo.ts`.
If the field changes the maths, change it in `lib/stats.ts` and test it.

### Add another distance unit

This one touches more places than a currency: the `DistanceUnit` type, `DISTANCE_UNITS`, `isDistanceUnit`,
`kmToUnit`, `unitToKm` and `costPerUnit` in `lib/units.ts`; the `distance_unit` check constraint in SQL (a new
migration); and `getSettings()` in `lib/data.ts`, which currently maps anything other than `"mi"` to `"km"`.

### Add an admin page

1. Create `src/app/admin/<name>/page.tsx` and call `await requireAdmin()` at the top.
2. Add a link in `components/admin/AdminNav.tsx`.
3. `proxy.ts` already covers `/admin/:path*`. Request-time data must sit inside `<Suspense>` (the admin layout already wraps its children).

### Add an admin action (a new write)

Follow `addBill` in `app/admin/actions.ts`:

```ts
export async function doThing(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();              // 1. authorize first
  try {
    const parsed = parseThing(form);               // 2. validate (lib/validation.ts)
    if (!parsed.ok) return fail(parsed.error);
    await saveThing(admin, parsed.value);          // 3. write (lib/data.ts, takes `admin`)
    revalidatePath("/");                           // 4. refresh the public page
    return ok("Saved.");
  } catch (error) {
    return describe(error);                        // 5. friendly message, no leaked internals
  }
}
```

### Change the theme

Colours live in CSS variables at the top of `app/globals.css`, with a separate set for dark mode. The chart uses
`--series-distance` (blue) and `--series-cost` (orange), chosen so the two stay distinguishable for colour-blind
readers and readable on both surfaces. If you change them, re-check contrast and colour-blind separation. The chart
also has a **Table** view, so nothing depends on colour alone. Landmark scenes use their own colours from `LANDMARKS`.

## Database migrations

- Files live in `supabase/migrations/` and are named `0001_…`, `0002_…`.
- `npm run db:migrate` runs **every** `.sql` file, in filename order, **each time**. There is no "already applied"
  record, so **every migration must be idempotent**: `create table if not exists`, `add column if not exists`,
  `create index if not exists`, `insert … on conflict do nothing`. Each file runs in its own transaction and rolls back if it fails.
- Keep new tables prefixed `fuel_`, enable RLS with **no policies**, and `revoke all … from anon, authenticated`
  (copy the end of `0001_init.sql`). The app reaches the tables only through the server with the service-role key.
- Never edit an old migration that has already run somewhere; add a new file instead.
- The script prints the table names it finds but never prints your connection string. TLS verification is relaxed because
  Supabase's CA isn't in Node's trust store; set `SUPABASE_CA_CERT_FILE` to the CA from the Supabase dashboard to verify it properly.

## Tests and checks

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | unit tests (Vitest) |
| `npm run typecheck` | `next typegen` then `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run db:migrate` | apply `supabase/migrations/*.sql` |
| `npm run check:secrets` | scan what git would publish (and all history) for secrets; see [Keeping secrets out of a public repo](#keeping-secrets-out-of-a-public-repo) |

Before you open a pull request or push, run all five and make sure they pass:

```bash
npm test && npm run typecheck && npm run lint && npm run build && npm run check:secrets
```

- Tests sit next to the code (`src/lib/*.test.ts`) and cover the pure logic: bill maths, the route, units and
  formatting, validation, chart helpers, and the auth tokens and ID-token verification. `server-only` is aliased to an
  empty module in `vitest.config.mts` so those modules can be imported in tests.
- **Not covered by automated tests:** the React components, the server actions, the database and the real Vercel OAuth
  round trip. Check those by hand: `/demo` for the visuals, and the admin pages with your own Vercel OAuth app.
- Put new logic in `src/lib` as pure functions (no I/O, no framework imports) where you can. That is what makes it testable.
- `npm run build` is a real check, not a formality: it catches request-time data used outside `<Suspense>` and server-only imports in client code.

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Home page says the database tables are missing | Run `npm run db:migrate`. |
| Home page says Supabase isn't configured | Set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then restart. |
| Login page lists missing variables | Set the named variables in `.env.local` (and in Vercel). `SESSION_SECRET` must be 32+ characters. |
| "This account isn't allowed" after signing in | Copy the Vercel user ID shown on the login page into `ADMIN_USER_IDS`, then restart or redeploy. |
| Vercel says `invalid_scope` | Enable the `openid` and `profile` scopes on the Vercel app. |
| Vercel rejects the redirect / callback URL | Register the exact URL (`…/api/auth/callback`) on the Vercel app. Preview URLs differ per deployment. If the app builds the wrong origin behind a proxy, set `AUTH_BASE_URL`. |
| Token exchange fails | The Vercel app's authentication method must be `client_secret_post`. |
| Everyone is redirected to `/login`, even after signing in | Check `getAdmin()` still reads `cookies()` before returning early (see [Rules](#rules-that-keep-it-safe)), and that `SESSION_SECRET` is identical on every instance. |
| `tsc` can't find `LayoutProps` | Use `npm run typecheck` (it generates the types first). |
| A controlled `<select>` snaps back after saving | Submit the form with `onSubmit` + `useTransition` instead of `<form action>` (React 19 resets forms). |
| Build error about data accessed outside `<Suspense>` | Wrap the component that reads cookies or the database in `<Suspense>`. |

## Security notes

- The service-role key and all writes live server-side only (`server-only` modules). Every data mutation takes an
  `AdminSession` argument that can only come from `requireAdmin()`, and every server action calls it first.
  The proxy only does an optimistic redirect; it is not the gate.
- Sessions are HttpOnly, SameSite=Lax, `Secure` in production, signed (HS256) and valid for 7 days. The allow-list is
  re-checked on every request, so removing an ID revokes access immediately. Signing out clears the cookie but cannot
  invalidate an already-copied token before it expires; rotate `SESSION_SECRET` to revoke all sessions.
- The session cookie and the short-lived OAuth handshake cookie are signed with the same secret but carry different
  audiences, so one can't be replayed as the other.
- The OAuth callback verifies `state`, PKCE, and the ID token's signature, issuer, audience, expiry and nonce.
- The fuel tables are closed to the public Supabase API (RLS on, no policies, no grants), so the anon key can't read or
  write them.
- `next.config.ts` sends `X-Frame-Options: DENY` and `Content-Security-Policy: frame-ancestors 'none'` (the admin
  can't be framed by another site: clickjacking), plus `X-Content-Type-Options`, `Referrer-Policy` and
  `Permissions-Policy`, and removes `X-Powered-By`. A full CSP is not set because Next.js injects inline scripts;
  adding one means per-request nonces, so test it in a browser before shipping.
- `npm audit --omit=dev` reports no vulnerabilities in the production dependencies. The dev-only test runner (Vitest 3)
  has advisories that need Vitest 5, which needs Node 22; they only matter if you run tests on code you don't trust.
- `npm run db:migrate` connects with relaxed TLS verification (see [Database migrations](#database-migrations)).

## Keeping secrets out of a public repo

The code is safe to publish: it contains no keys, and everything sensitive is read from environment variables at
runtime. What keeps it that way:

- **Real values live in two places only**: your local `.env.local` (git-ignored) and Vercel's environment
  variables. [`.env.example`](.env.example) lists the variable *names* with empty values. `.gitignore` ignores every
  `.env*` file except `.env.example`, plus keys, certificates and `secrets.*` / `credentials*.json` style files.
- **Run `npm run check:secrets` before every push.** It scans everything git would publish *and* every commit already in
  history for (1) the actual values from your `.env*` files, (2) credential-shaped strings (JWTs, private keys,
  database URLs with passwords, GitHub / Vercel / Supabase tokens), and (3) `.env` files that are tracked or not
  ignored. It prints only key names and file paths, never a value, and exits non-zero if anything is found.
- **If a secret was ever committed, rotate it first.** Deleting it in a later commit, or even rewriting history, does
  not un-leak it: assume it was copied. Create a new key (Supabase, Vercel OAuth app, `SESSION_SECRET`), update
  `.env.local` and Vercel, redeploy, and only then clean up history.
- **Your commit email is public.** Every commit carries the author email from `git config user.email`. To keep your
  address private, use the `<id>+<username>@users.noreply.github.com` address from GitHub → Settings → Emails, and
  tick *Block command line pushes that expose my email*.
- **Turn on GitHub's own scanning** as a second net: repository Settings → Code security → *Secret scanning* and
  *Push protection*.
- **Keep secrets out of Vercel's Preview environment** unless you need them there. On a public repo, pull requests can
  trigger preview builds. (The service-role key and auth secrets are set for Production only.)
- The tests use obviously fake tokens (`vca_x`, `the.id.token`) so they don't trip the scanner or look like leaks.
