---
name: payment-brand-kit
description: >
  Build a brand kit for FinDock payment pages, donation forms and checkout flows from the
  customer's own website — logo, colours, typography, button shape and tone of voice — so the
  page looks and sounds like the organisation instead of a generic form. Give it a website or
  brand/style-guide URL (or an uploaded logo, screenshot or a few hex codes); it reads the site
  with the agent's own tools, normalises the result for an accessible payment page, has the user
  review it in a visual preview, and writes `brand-kit.json`, `brand.css` and
  `brand-preview.html`. Used by `payment-web-builder` during its intake, and on its own.
  Trigger phrases: "brand kit for my payment page", "brand my donation page", "make the
  payment page match our website", "use our branding", "in our brand", "brand kit from our
  website", "pull our colours and logo from <url>", "restyle the donation page to our brand",
  "theme the Experience Cloud payment site in our colours".
---

# Payment brand kit

Turns a website URL into a reviewed brand kit that a FinDock payment, donation or checkout page
can use on any surface (standalone HTML, Experience Cloud, Lightning Out 2.0, Multi-Framework
React). Same idea as the "brand kit from a URL" features in MeshMesh, Canva and Google Pomelli —
URL in, agent reads the site, the user reviews, one kit used everywhere — scoped to what a
payment page needs.

**This skill ships no scripts.** Everything is done with the host agent's own tools: web fetch,
its browser tool if it has one, and its own vision on a screenshot. The only code in this skill
is the CSS and preview HTML it writes. Don't write or run scripts or in-page code for
extraction either: inspect the page with the browser tool's own features
(`references/extraction.md`). The output is two data files and a preview page, and the user
always sees the preview (step 5).

## Files

| File | Read it when |
| --- | --- |
| `references/extraction.md` | Step 2 — what to read from the site, in which order, and the fallbacks |
| `references/brand-kit-schema.md` | Steps 4–6 — the `brand-kit.json` format and the `brand.css` it produces |
| `references/contrast.md` | Step 4 — checking and fixing colour pairs for WCAG 2.2 AA |
| `references/apply-to-surfaces.md` | Applying the kit to a page (usually from `payment-web-builder` Step 3) |

## Flow

### 1. Get the source

If the request already names a URL, use it. If a `brand-kit.json` already exists in the project,
say so and ask whether to reuse it, refresh it from the site, or edit it — don't silently
overwrite it.

Otherwise ask (structured question tool if the host has one, header `Brand source`):
- **Website URL** (recommended) — the homepage works; a brand, press or style-guide page
  (`/brand`, `/press`, `/media-kit`) is better because it usually lists the official logo files,
  colours and fonts.
- **Upload logo / screenshot** — read colours and logo from the images.
- **Type the values** — hex colours, font names, logo file.
- **No brand** — skip; the page uses the neutral default in `brand-kit-schema.md`.

Ask for the campaign or donation landing page too if it differs from the main site — charities
often run campaigns in a sub-brand.

### 2. Read the site (three tiers)

Follow `references/extraction.md`. Each tier fills what the one before missed; stop once every
field in the schema has a value or a clear "not found".

1. **Static** — fetch the HTML (and linked CSS, `manifest.json`) with the host's web fetch.
   Cheap, works everywhere, finds logos, `theme-color`, CSS custom properties and Google Fonts.
2. **Rendered** — if the host has a browser tool (Claude Code's built-in browser, Claude in
   Chrome, Playwright MCP, Vibes preview…), open the page and inspect the styles of `body`,
   headings, the main buttons and inputs. Needed for sites that build the page in JavaScript.
3. **Visual check** — take a screenshot (or use the user's) and look at it: which colour is the
   brand colour, which image is the logo, light or dark site. This catches what style inspection
   ranks wrong (e.g. a cookie banner's blue).

Respect the site: honour `robots.txt` disallow rules for the paths you fetch, and if the site
blocks automated access (403, challenge page, CAPTCHA) **stop and ask the user** for the logo and
colours or a screenshot. Never try to get around bot protection.

### 3. Read the voice

From the visible copy (homepage hero, about, donate/shop pages), infer:
- formality (formal / neutral / informal) and person ("we … you", "I", third person)
- 3–5 tone adjectives (e.g. warm, urgent, hopeful, matter-of-fact)
- 2–4 real call-to-action phrases the site uses ("Give today", "Join us")
- words or framing to avoid (jargon, guilt framing, terms the site never uses)
- language(s) and locale (affects amounts, date formats, payment-method copy)

Quote short phrases only; don't copy whole paragraphs.

### 4. Normalise for a payment page

- **Fonts** — keep a family only if it can be served: Google Fonts, or self-hosted by the
  customer. For a licensed font (Proxima Nova, Circular, Gotham…) pick the closest Google Font,
  set `substitutedFor`, and keep a system fallback stack. Max two families.
- **Colours** — fill every colour role in the schema. Derive missing ones (surface from
  background, muted text from text, border from text) rather than leaving them empty.
- **Contrast** — run every pair in `references/contrast.md`. When the brand colour fails as a
  button background, adjust it (or the label colour) and record the change; the payment page must
  pass WCAG 2.2 AA even when the website doesn't.
- **Dark sites** — payment forms stay light by default: keep the brand colour, use a light
  background, and note `scheme: "dark-source"`. Offer a dark variant only if asked.
- **Error / success** — keep the semantic red and green separate from the brand colour, even if
  the brand is red (`--brand-color-error` must not equal `--brand-color-primary`).

### 5. Show the kit and review it with the user

**Always show the user what you created, visually — never only a table or a file path.** Do this
before writing the kit files, and again after every change the user asks for.

**What to show — a brand preview:**
- **The preview card**, styled only with the kit's `brand.css` values: the logo (the real file —
  never redrawn; a labelled empty box if none was found), a heading, a short paragraph in the
  kit's voice, preset amount buttons with one selected, an input with its focus ring, an error
  message and the pay button with an exact amount ("Pay €25 today"). This is what a payer will
  see, so it must look like a small piece of the real payment page.
- **Swatches** for every colour role, with hex, the role name, and `adjusted from #…` where
  contrast forced a change.
- **A type sample** — heading and body text in the kit's fonts.
- **Side-by-side options** whenever there is a real choice (e.g. brand CTA colour vs the brand
  guide's main colour for the pay button; original vs contrast-adjusted colour). Let the user
  pick instead of picking silently.

**How to show it — the first one the host supports:**
1. Its own way of rendering HTML in the conversation: an inline visual or widget, an artifact,
   a canvas.
2. Its browser or preview pane: write `brand-preview.html` (with `brand.css` and the logo next to
   it) to the project and open it there (Claude Code's built-in browser, Vibes preview, Cursor's
   browser, a local dev server).
3. Neither: still write `brand-preview.html`, and tell the user the exact path to open in their
   browser.

Next to the preview, list in text:
- every value that was guessed or derived (`confidence` below 0.7), so the user knows what to
  check;
- every contrast adjustment, and anything the source contradicted (e.g. a brand guide whose RGB
  and hex values don't match).

Ask one question: accept, or change specific values (or pick an option). Apply corrections,
re-run contrast, and show the updated preview.

### 6. Write the files

Write into the project (root, or the page's folder when the project holds several pages):
- `brand-kit.json` — the schema in `references/brand-kit-schema.md`, including `source` and
  per-field provenance.
- `brand.css` — the `--brand-*` custom properties generated from it.
- `brand-assets/` — the organisation's own logo files (SVG preferred, PNG fallback), obtained as
  described in "Logo and asset files" below. Never hotlink third-party assets, and never invent
  or redraw a logo; if none is available yet, leave `logo` empty and tell the user.
- `brand-preview.html` — the preview from step 5, linking `brand.css` and the logo in
  `brand-assets/`, so the user (and their team) can open the kit again later.

Show the final preview once more from the written files (the same way as in step 5), so the user
sees exactly what was saved, and list the files with their paths.

Then hand back: either continue in `payment-web-builder` (which applies the kit via
`references/apply-to-surfaces.md`), or, when run on its own, tell the user how to apply it to
their surface.

## Logo and asset files

The kit needs the logo as a file in the project (`brand-assets/`). Finding the URL is not
enough: hosts often ask before downloading, some can't reach the internet, and brand pages
often offer logos only as a zip pack or behind a form.

**Ask before downloading.** Name each file, where it comes from and roughly how big it is, e.g.
"Download `FinDock-Logo-Pack.zip` (logo pack, PNG + SVG) from findock.com/brand-kit into
`brand-assets/`?" Then:
- **Single image files** (`.svg`, `.png`, `.webp`) from the organisation's own site — download
  them with the host's own download or fetch tool once the user says yes.
- **Zip packs, files behind a form or sign-in, or a host without download access** — don't
  work around it. Give the user these instructions instead, and carry on with the rest of the
  kit (the preview shows a labelled empty logo box until the files are there):

> **Add your logo files**
> 1. Download your logo from <the brand page / logo pack link>. If it is a zip, unzip it.
> 2. Copy these files into the `brand-assets/` folder of this project (create it if it doesn't
>    exist), with these names:
>    - `logo.svg` (or `logo.png`) — the main logo for a light background
>    - `logo-on-dark.svg` — the white or light version, for dark headers (optional)
>    - `mark.svg` (or `mark.png`) — the square symbol without text, for small spaces (optional)
> 3. Prefer SVG. For PNG, use one at least 2× the height it will be shown at (e.g. ≥ 96px tall
>    for a 48px header logo), with a transparent background.
> 4. Tell me when they're there — or drag the files into this chat and I'll put them in
>    `brand-assets/` for you.

When the files arrive, check them before using them: open each one and confirm it's the
organisation's logo, the right variant (light vs dark background) and not a placeholder. Update
`logo` in `brand-kit.json` and show the preview again (step 5).

**Salesforce surfaces.** For Experience Cloud and Lightning Out, the logo also has to be in the
org: the user uploads it in Experience Builder (Theme → Images → Site Logo) or as a static
resource — see `references/apply-to-surfaces.md`. Tell them which file from `brand-assets/` to
upload.

**Other assets** (hero photos, campaign images) follow the same steps; save them in
`brand-assets/` and record them under `imagery`. Use only images the organisation owns.

## Rules

- Only the organisation's own site and assets — this is for the customer's brand, not to copy a
  third party's.
- Be explicit about guesses. A wrong-but-confident brand colour is worse than an honest
  "couldn't find it, please confirm".
- Accessibility wins over brand fidelity on the payment form itself; record every compromise.
- Keep the kit small. Payment pages need roughly the token set Stripe Checkout exposes (logo,
  brand colour, background, font, radius, button style) plus text/border/error roles — not a full
  design system.
