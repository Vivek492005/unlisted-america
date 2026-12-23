# Unlisted America — static site

Plain HTML/CSS/JS. No build step. Drop the whole folder on Netlify or Render as-is.

Structure mirrors the earlier Awwwards-style clone slot-for-slot (hero → stats → showcase (20 categories, 89 reference cards) →
featured standards → collections (20) → standard → founders → quiz → before/after → direct contact →
how it works → process → FAQ → contact → final CTA + form → footer), with all content re-mapped to
Unlisted America and honest copy only: no invented awards, scores, courses, products, jobs,
pricing, or people. Showcase designs are references, credited to their studios.

## Files

- `index.html` — the landing page (all sections)
- `styles.css` — design system (cream/ink/red, Fraunces + Inter)
- `app.js` — showcase render/filter/lightbox, quiz, before/after, form, prefill
- `data/showcase.js` — **showcase data** (categories + reference cards). Edit this to add cards.
- `privacy.html`, `terms.html`, `404.html`, `favicon.svg`, `robots.txt`
- `render.yaml` — Render static-site blueprint
- `netlify.toml` — Netlify publish config

## Deploy — Netlify (drag & drop, fastest)

1. Go to https://app.netlify.com/drop
2. Drag this entire `unlisted-america-site` folder onto the page.
3. Netlify gives you a live `*.netlify.app` URL in seconds. Open it and check the page.
4. To update later: drag the folder again (or connect the folder to a Git repo for auto-deploys).
   To replace the existing site, open that site in Netlify → Deploys → drag the folder there.

## Deploy — Render (static site)

Option A (blueprint): push this folder to a Git repo, then Render dashboard →
New → Blueprint → pick the repo. `render.yaml` does the rest.

Option B (manual): Render dashboard → New → Static Site → connect repo →
Build command: *(leave empty)* · Publish directory: `.` → Create.
You get a free `*.onrender.com` URL that doesn't sleep.

Either host works; the site is identical on both. Custom domain can be attached later
in the host's dashboard (Domain settings) — not wired up yet.

## Add a showcase card

Open `data/showcase.js` and add an object to `window.SHOWCASE`:

```js
{
  name: "Business Name",
  category: "Food Trucks",            // must match a name in window.CATEGORIES
  credit: "Studio Name",              // real studio/designer credit — never guess
  url: "https://example.com",         // live site URL
  awwwards: "https://www.awwwards.com/sites/...", // or null
  styles: ["Bold", "Photo-heavy"],    // Bold / Minimal / Photo-heavy / Playful / Classic
  teardown: ["Why it works…", "Another reason…"],
  featured: false                     // true = also eligible for hero/featured row
}
```

Rules: real sites only, real credits only, REFERENCE chip is automatic. Card visuals are
intentional typographic panels (no hotlinked screenshots), so a new card needs no image.

## Form submissions (Netlify Forms — already wired)

The free-preview form uses **Netlify Forms** (`data-netlify="true"` in
`index.html`, URL-encoded AJAX POST in `app.js`). No Formspree/Web3Forms
account needed. The success message shows only after Netlify accepts the
submission; on failure the visitor sees an error with the WhatsApp fallback.

One-time setup after deploying on Netlify:

1. Netlify dashboard → the site → **Forms** → if prompted, **Enable form
   detection**, then redeploy once (detection happens at deploy time).
2. **Forms → Settings → Form notifications → Add notification → Email
   notification** → send to vivekbartwal.tech@gmail.com.
3. Send one test submission from the live site and confirm it appears under
   **Forms → free-preview** and the email arrives.

Limits: on Netlify's credit-based plans form submissions are free/unlimited
(legacy plans: 100/site/month). **Warning:** this only works on Netlify —
if the site is hosted on Render instead, the form cannot deliver and a
third-party endpoint (Formspree/Web3Forms) must be wired before launch.

## Add the Instagram handle

Once the Unlisted America Instagram account exists, add DM buttons linking to
`https://ig.me/m/<HANDLE>` in the header, final CTA, and footer of `index.html`
(search for `TODO: Instagram handle`). Until then there are deliberately no
Instagram links — no dead links.

## Still TODO (founders)

- Founder photos + confirmed bios (placeholders in the Founders section)
- Netlify form notification email (one-time dashboard step, above)
- Instagram handle (above)
- Analytics snippet (TODO comment in `index.html` head)
- Pricing: intentionally absent until founders confirm it
