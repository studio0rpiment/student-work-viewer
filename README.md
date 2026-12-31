# Student Work Viewer

Minimal gallery of paired websites (e.g. a student's "slop" build vs. their "mcp+skill" build), rendered live in outlined cards, with a fullscreen carousel. Data lives in Neon Postgres, reached only through this site's own server (`server/`); the app runs read-only from `src/data/students.json` when no database is configured.

## Run

```
npm install
npm run dev
```

## Set up the database (once)

The database, the buckets and the reasons for this design are in `NEON-MIGRATION.md`.

1. Copy `neon/.env.example` to `neon/.env` and fill it in.
2. `npm run neon:schema -- --passwords` creates the tables, rules and roles, and saves each app's connection string in `neon/.env`.
3. Copy `.env.example` to `.env.local` and fill it in. Add the same settings in Vercel.
4. `npm run set-code` sets the sign-in code.

None of these settings may start with `VITE_`: that would publish them.

## Routes

| path            | what                                                    |
| --------------- | ------------------------------------------------------- |
| `/`             | front page: course title (`src/site.ts`) + showcases in due-date order, earliest first |
| `/:slug`        | a specific showcase                                     |
| `/edit`         | admin index — **not linked from anywhere**; sign in required |
| `/edit/new`     | create a showcase                                       |
| `/edit/:slug`   | edit a showcase                                         |

`vercel.json` rewrites everything except `/sites/*` to the app so these deep links work on Vercel.

## Editing

Open `/edit`, type the admin code and press **sign in**, then pick a showcase. The account is fixed to `ADMIN_EMAIL` in `server/session.ts`; set or change the code with `npm run set-code`, which also signs every browser out.

Backup: **or email me a sign-in link** sends that address a link that works once, for 30 minutes (Resend; `RESEND_API_KEY` and `MAIL_FROM`). Only the live site sends it; in development the link appears in the terminal. Every field saves when you leave it (blur) or press Enter; Escape reverts. Rows have ↑ ↓ to reorder and × to remove; **+ add** appends a blank row. The header lists other showcases and **+ new showcase**. At the bottom, **delete this showcase** removes it and all its rows after an inline confirmation (uploaded images stay in the bucket). Only emails in the `admins` table can write — add a row there to let a TA in.

## Reusing for another assignment

`/edit/new` → title, slug, **one site** or **a pair** per student, the caption(s) shown under each card (for a pair: e.g. "slop" / "mcp+skill"), due date, term. All of it is editable later at `/edit/<slug>`.

### Images instead of sites

Any entry URL that ends in `.png`, `.jpg`, `.gif`, `.webp`, `.avif`, or `.svg` renders as an image rather than an iframe — cropped to the top in the card, shown whole in the carousel. In the editor, **+ add from images** takes a whole folder's worth of files at once — select them all, and each becomes a row named after its file (`Abigail.jpg` → Abigail) with the image uploaded. Each URL field also has an **upload** button that puts the file in the `uploads` bucket on Neon (public read, admin write) and fills the URL in. You can also paste any public image URL, or use `public/images/<file>.png` for images committed to the repo.

When every entry in a one-site showcase is an image, the gallery switches to a **flow** layout: tiles are packed 5px apart with a skyline algorithm (`src/lib/skyline.ts`) — each one drops into the lowest spot it fits, left to right, so there's no vertical slack between rows unless the shapes don't line up — with their longest side equal, names overlaid. Hover a tile for a **rotate** button — the tile's footprint turns with the image and its neighbours reflow around it (animated with the View Transitions API where supported). Anyone can rotate for their session; when you're signed in as admin the rotation is saved to the entry (`rot_a` / `rot_b`). The **+ / −** under the theme icon resize all tiles together (2rem steps, 8–48rem) under the same rules — the admin's setting is saved on the showcase (`tile`).

### claude.ai artifact links

`claude.ai/artifact/…` pages refuse to load inside an iframe. Save the artifact's HTML into `public/sites/<name>.html` and use `/sites/<name>.html` as the URL. Vite and Vercel serve `public/` as-is.

## Themes

`src/themes.ts` holds the palette. Default is **dark** (`#111613` bg / `#FFF7E6` line); **light** flips them. Add another entry to the `themes` object and it's available; the toolbar icon (moon/sun) flips between the dark and light modes. Always starts dark — nothing is persisted.

## Use

- Click a card → that site opens near-fullscreen, live and fully navigable, as one slide of a carousel through every site in order (entry by entry, a then b).
- Move by clicking the outer 5% of the screen on either side, with ←/→ keys, or a two-finger horizontal swipe over the margins (and over locally hosted sites in `public/sites/` — a swipe over a cross-origin site belongs to that site). It wraps.
- Click anywhere outside the site (or Esc) to return to the gallery.
- Each caption has an **open ↗** link in case a site refuses to render in an iframe (sites that send `X-Frame-Options` / a restrictive CSP show blank — that's the host's policy, not the app).
