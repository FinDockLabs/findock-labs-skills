# Applying the brand kit to a payment page

One `brand-kit.json` → the right mechanism for each surface `payment-web-builder` supports.
Read the surface section that matches the intake (Question 1), plus "Voice" for every surface.

## Anywhere (standalone HTML / any framework) and plain-HTML Lightning Out host pages

1. Copy `brand.css` and `brand-assets/` next to the page; link `brand.css` before the page's own
   CSS, and the Google Fonts `<link>` from `brand-kit-schema.md` (skip it if both families are
   `system`).
2. Style the page **only** through the variables — no hex values in component CSS:

   ```css
   body { background: var(--brand-color-background); color: var(--brand-color-text);
          font: 400 var(--brand-font-size-base)/1.5 var(--brand-font-body); }
   h1, h2, h3 { font-family: var(--brand-font-heading); font-weight: var(--brand-font-weight-heading); }
   .card { background: var(--brand-color-surface); border-radius: var(--brand-radius); }
   input, select { border: 1px solid var(--brand-color-border); border-radius: var(--brand-radius-input); }
   .pay-button { background: var(--brand-color-primary); color: var(--brand-color-primary-contrast);
                 border-radius: var(--brand-radius-button); padding: var(--brand-button-padding);
                 font-weight: var(--brand-button-font-weight); text-transform: var(--brand-button-text-transform); }
   .pay-button:hover { background: var(--brand-color-primary-hover); }
   :focus-visible { outline: 3px solid var(--brand-color-focus); outline-offset: 2px; }
   .field-error { color: var(--brand-color-error); }
   ```
   `button.style: "outline"` → transparent background, `2px solid var(--brand-color-primary)`
   border, primary text colour — for secondary buttons only; the pay button stays filled.
3. Header lockup (`donation-page-structure.md`): `logo.primary` as an `<img>` with `alt` =
   `logo.alt`, height 32–48px; use `logo.onDark` on dark header bands.
4. Single-file pages (no separate CSS file allowed): inline the `:root { … }` block in the page's
   `<style>` instead of linking `brand.css`.
5. Lightning Out host page: the `--brand-*` variables style the host page only. The embedded
   Flow/LWC follows the **Experience Cloud site's theme** — also apply the next section to the
   Lightning Out site, otherwise the form inside the embed stays in the site's colours.

## Experience Cloud (LWR) — Theme panel

The template sites' CSS (`canopyStyles` / `checkoutStyles`) and the FinDock components read the
theme's `--dxp-*` styling hooks, so branding is set in **Experience Builder → Theme**, not in
code. Give the user this table filled in with the kit's values (hook names from Salesforce's
"How --dxp Styling Hooks Map to Theme Panel Properties"):

| Theme panel (section → property) | Hook | Kit value |
| --- | --- | --- |
| Colors → Background Color | `--dxp-g-root` | `color.background` |
| Colors → Text Color | `--dxp-g-root-contrast` | `color.text` |
| Colors → Brand Color | `--dxp-g-brand` | `color.primary` |
| Colors → Brand Foreground Color | `--dxp-g-brand-contrast` | `color.primaryContrast` |
| Colors → Links → Link Color | `--dxp-s-link-text-color` | `color.primary` (if ≥ 4.5:1 on background, else `color.text`) |
| Colors → Forms → Field Border | `--dxp-s-form-element-color-border` | `color.border` |
| Colors → Forms → Field Border Focus | `--dxp-s-form-element-color-border-focus` | `color.focus` |
| Buttons → Primary → Background / Text | `--dxp-s-button-color` / `--dxp-s-button-color-contrast` | `color.primary` / `color.primaryContrast` |
| Buttons → Primary → Hover Background | `--dxp-s-button-color-hover` | `color.primaryHover` |
| Buttons → Standard → Border Radius | `--dxp-s-button-radius-border` | `shape.buttonRadius` |
| Buttons → Text → Font Weight / Text Case | `--dxp-s-button-font-weight` / `--dxp-s-button-text-transform` | `button.fontWeight` / `button.textTransform` |
| Forms → Borders → Field Border Radius | `--dxp-s-form-element-radius-border` | `shape.inputRadius` |
| Text → Base Font Family | `--dxp-s-html-font-family` | `typography.body.family` |
| Text → Heading 1–3 → Font Family | `--dxp-s-text-heading-{extra-large,large,medium}-font-family` | `typography.heading.family` |
| Images → Site Logo | `--dxp-s-site-logo-url` | `logo.primary` |

Notes:
- Button colour properties live on **Theme → Buttons** (since Winter '25).
- Custom (Google or self-hosted) fonts need **Theme → Fonts → Add custom font** (or the site's
  head markup) before they appear in the font pickers; the template sites default to the
  device font. If the customer prefers not to load web fonts on a payment site, keep the device
  font — note it in the review.
- The template packages also ship logo static resources (`canopyLogo`, `canopyLogoLight`,
  `checkoutLogo`; see `payment-web-builder/references/adjusting-existing-pages.md`). Swap the logo
  via the Theme panel's Site Logo or the header component's image, not by overwriting the
  package's static resource (package upgrades would revert it).
- Publish the site after the Theme changes; Lightning Out embeds pick them up after publish.
- Theme changes are made by the user in Experience Builder (or by deploying the site's
  `brandingSet`, if they manage the site as metadata — confirm before deploying over a site
  someone customised).

## Lightning Out 2.0 inside a React page (Multi-Framework Route 1)

The embed follows the LWR site's theme (section above). From the React side only CSS custom
properties pass into the embed, via the element's `style` attribute
(`payment-web-builder/references/salesforce-multi-framework.md`, step 5). Map the kit to SLDS
styling hooks for what does reach the embed (standard `lightning-*` inputs and buttons):

```html
style="--slds-c-button-brand-color-background: #0B6B3A;
       --slds-c-button-brand-color-border: #0B6B3A;
       --slds-c-button-brand-text-color: #FFFFFF;
       --slds-c-button-radius-border: 999px"
```

Still set the Theme panel — host-page hooks don't reach every FinDock control.

## Multi-Framework React (`findock-website-examples`)

The example keeps its brand in `shared/canopy/tokens.css`. Replace the values there with the
kit's (keep the token names the example uses; map by role — brand/primary, background, surface,
text, muted, border, radius, fonts) and swap the logo and hero in `shared/react/canopy.tsx`.
Fonts: the example self-hosts with `@fontsource-variable/*` — install the matching package for
Google families instead of linking Google Fonts.

## LWC / Flow built from scratch on the platform

Use the `--dxp-*` hooks in component CSS (with the kit's values as fallbacks), e.g.
`background: var(--dxp-s-button-color, #0B6B3A);`, so the component follows the Theme panel and
still looks right outside a themed site. Set the Theme panel as above.

## Voice (all surfaces)

Use `voice` for the page copy `payment-web-builder` writes:
- Headline and pay button in the site's own register: `ctaExamples` → button label pattern
  ("Give €25 today" for "Give today"), keeping the exact-amount rule from `page-quality.md`.
- Same person and formality (`we/you`, informal → "Thanks, you're a star" vs formal → "Thank you
  for your donation").
- Thank-you, failure and error messages in the same tone — but error messages stay plain and
  specific (how to fix it) regardless of tone.
- Never use anything in `avoid`. Respect `locale` for amounts and dates.
