# Applying the brand kit to a payment page

One `brand-kit.json`, applied with the right mechanism for each surface `payment-web-builder`
supports. Read the section that matches the intake (Question 1), plus "Voice" for every surface.

Two rules hold on every surface:
- **Fonts are self-hosted or the system stack.** Never add a `fonts.googleapis.com` /
  `fonts.gstatic.com` link or a CSP Trusted Site for them (`brand-kit-schema.md` → *Fonts:
  self-hosted only*).
- **Logos go in through `<img>`** (or a static resource used as an image), never as inline SVG
  markup.

## Anywhere (standalone HTML / any framework) and plain-HTML Lightning Out host pages

1. Copy `brand.css` and `brand-assets/` (including `brand-assets/fonts/`) next to the page. Link
   `brand.css` before the page's own CSS. Its `@font-face` rules load the fonts from the same
   origin.
2. Style the page **only** through the variables, with no hex values in component CSS:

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
   `button.style: "outline"` means a transparent background, a `2px solid
   var(--brand-color-primary)` border and primary-coloured text. Use it for secondary buttons
   only; the pay button stays filled.
3. Header lockup (`donation-page-structure.md`): `logo.primary` as an `<img>` with `alt` =
   `logo.alt`, height 32–48px. Use `logo.onDark` on dark header bands.
4. Single-file pages (no separate CSS file allowed): inline the `@font-face` and `:root { … }`
   blocks in the page's `<style>` instead of linking `brand.css`.
5. Lightning Out host page: the `--brand-*` variables style the host page only. The form inside
   the embed is styled by the Lightning Out site. See *Lightning Out 2.0 embeds* below.

## Experience Cloud: the FinDock template sites (Donation Site / Canopy, Checkout Site)

The templates style the Flow forms with a static resource loaded in the site's Head Markup:
`canopyStyles` (Donation Site) or `checkoutStyles` (Checkout and Payment Link pages). Most
colours come from the Theme panel through the `--dxp-*` hooks, but **not all of them, and not the
font**. Before changing a template site, read the header comment at the top of that stylesheet
(and the template's `DESIGN.md` it points to, where present). It lists what comes from the theme
and what doesn't for the version installed. The steps below match the templates as of
`payment-experiences-templates` main.

**1. Colours: Experience Builder → Theme.** Give the user this table with the kit's values:

| Theme panel (section → property) | Hook | Kit value |
| --- | --- | --- |
| Colors → Background Color | `--dxp-g-root` | `color.background` |
| Colors → Text Color | `--dxp-g-root-contrast` | `color.text` |
| Colors → Brand Color | `--dxp-g-brand` | Canopy: the deep brand colour for headings, nav and secondary buttons (`color.secondary` if it passes 4.5:1 on the background, else `color.text`). Checkout: `color.primary`, which is also the pay button there. |
| Colors → Brand Foreground Color | `--dxp-g-brand-contrast` | Text on the brand colour (`#FFFFFF` or `#111111`, whichever passes 4.5:1) |
| Colors → Forms → Field Border | `--dxp-s-form-element-color-border` | `color.border` |
| Colors → Forms → Field Border Focus | `--dxp-s-form-element-color-border-focus` | `color.focus` |
| Buttons → Standard → Border Radius | `--dxp-s-button-radius-border` | `shape.buttonRadius` |
| Forms → Borders → Field Border Radius | `--dxp-s-form-element-radius-border` | `shape.inputRadius` |

**2. The Canopy accent: Head Markup, not the Theme panel.** On the Donation Site, the **pay
button** and tags use `--cgt-accent`, which the Theme panel has no setting for. It's set in
Experience Builder → Settings → Advanced → Edit Head Markup, in the line after the
`canopyStyles` link. Change its values to the kit's:

```html
<style>:root { --cgt-accent: #5E5EE8; --cgt-accent-contrast: #FFFFFF; }</style>
<!-- color.primary / color.primaryContrast -->
```

The Checkout Site has no accent: its pay button uses the Brand Color from step 1.

**3. Font: Head Markup, not the Theme panel.** The templates set the device's system font stack
on `html:root` in the stylesheet, and that overrides the Theme panel's font fields. Setting a
font in Theme → Text changes nothing. So:
- No brand font (`source: "system"`): do nothing; the templates already use the system stack.
- Brand font: upload the `woff2` files from `brand-assets/fonts/` as one zip static resource
  (e.g. `brandFonts`, Cache Control *Public*). Then add this to the Head Markup **after** the
  template stylesheet link, so it wins:

  ```html
  <style>
    @font-face { font-family: 'Poppins'; font-weight: 600; font-display: swap;
                 src: url('{ basePath }/sfsites/c/resource/brandFonts/poppins-600.woff2') format('woff2'); }
    html:root {
      --dxp-s-html-font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      --dxp-s-text-heading-large-font-family: 'Poppins', system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    }
  </style>
  ```
  (heading family in the heading hook, body family first in `--dxp-s-html-font-family`). The
  font comes from the site's own domain, so no CSP Trusted Site is needed.

**4. Logo.** The templates ship logo static resources (`canopyLogo`, `canopyLogoLight`,
`checkoutLogo`; see `payment-web-builder/references/adjusting-existing-pages.md`). Set the
customer's logo on the header component's image in Builder (or Theme → Images → Site Logo), from a
new static resource or the CMS. Don't overwrite the package's static resource: a package upgrade
would revert it.

**5. Don't edit `canopyStyles` / `checkoutStyles` themselves.** They are package-owned. Everything
above goes through the Theme panel and Head Markup. Publish the site afterwards.

## Experience Cloud: your own LWR site (not a template)

Without a template stylesheet the FinDock components follow the Theme panel directly. Use the
table above with `--dxp-g-brand` = `color.primary`, plus:

| Theme panel (section → property) | Hook | Kit value |
| --- | --- | --- |
| Colors → Links → Link Color | `--dxp-s-link-text-color` | `color.primary` (if ≥ 4.5:1 on background, else `color.text`) |
| Buttons → Primary → Background / Text | `--dxp-s-button-color` / `--dxp-s-button-color-contrast` | `color.primary` / `color.primaryContrast` |
| Buttons → Primary → Hover Background | `--dxp-s-button-color-hover` | `color.primaryHover` |
| Buttons → Text → Font Weight / Text Case | `--dxp-s-button-font-weight` / `--dxp-s-button-text-transform` | `button.fontWeight` / `button.textTransform` |

For a brand font, use a static resource plus a Head Markup `@font-face` as in step 3 above,
then pick the family in Theme → Text. Never add a font CDN as a custom font.

## Lightning Out 2.0 embeds

The embedded Flow does **not** follow the Lightning Out site's Theme panel when it uses a template
stylesheet. With `flow-class="donation-flow"`, `canopyStyles` sets its own `--dxp-*` values on
`.donation-flow` (Canopy's colours and the system font), because Lightning Out doesn't load the
template site's theme. `checkoutStyles` does the same on `.checkout-flow` and
`.payment-link-flow`. Changing the Theme panel and publishing changes nothing inside the embed.

To brand the embed, add an override to the **Lightning Out site's** Head Markup, after the
template stylesheet link (same selector, later in the page, so it wins):

```html
<style>
  :root { --cgt-accent: #5E5EE8; --cgt-accent-contrast: #FFFFFF; }   /* Canopy pay button */
  .donation-flow {                     /* or .checkout-flow / .payment-link-flow */
    --dxp-g-brand: #24315E;            /* see the Brand Color row above */
    --dxp-g-brand-1: #24315E;          /* Canopy only: secondary tint source */
    --dxp-g-brand-contrast: #FFFFFF;
    --dxp-g-root: #FFFFFF;             /* color.background */
    --dxp-g-root-contrast: #24315E;    /* color.text */
    --dxp-g-root-contrast-1: #24315E;  /* body text */
    --dxp-g-root-contrast-2: #555B66;  /* color.textMuted */
    --dxp-s-button-radius-border: 999px;
    --dxp-s-form-element-radius-border: 6px;
  }
</style>
```

Add the font rules from step 3 to the same block when the kit has a brand font, setting
`--dxp-s-html-font-family` on `.donation-flow` too. Republish the Lightning Out site, then check
the embed on the host page.

**Inside a React page (Multi-Framework Route 1).** From the React side only CSS custom properties
pass into the embed, via the element's `style` attribute
(`payment-web-builder/references/salesforce-multi-framework.md`, step 5). They reach standard
`lightning-*` inputs and buttons but not every FinDock control, and the template block above
takes precedence inside the flow. Brand the embed through the Lightning Out site's Head Markup as
above, and use host-page SLDS hooks only for a Flow without a template stylesheet:

```html
style="--slds-c-button-brand-color-background: #0B6B3A;
       --slds-c-button-brand-color-border: #0B6B3A;
       --slds-c-button-brand-text-color: #FFFFFF;
       --slds-c-button-radius-border: 999px"
```

## Multi-Framework React (`findock-website-examples`)

The example keeps its brand in `shared/canopy/tokens.css`. Replace the values there with the
kit's: keep the token names the example uses and map by role (brand/primary, background,
surface, text, muted, border, radius, fonts). Swap the logo and hero in `shared/react/canopy.tsx`.
Fonts: the example self-hosts with `@fontsource-variable/*`. Install the matching
`@fontsource` package for an OFL family, or put the customer's own `woff2` files in the app's
assets. Never link a font CDN.

## LWC / Flow built from scratch on the platform

Use the `--dxp-*` hooks in component CSS, with the kit's values as fallbacks, e.g.
`background: var(--dxp-s-button-color, #0B6B3A);`. The component then follows the Theme panel and
still looks right outside a themed site. Set the Theme panel as in *your own LWR site* above.

## Voice (all surfaces)

Use `voice` for the page copy `payment-web-builder` writes:
- Headline and pay button in the site's own register. `ctaExamples` set the button label pattern
  ("Give €25 today" for "Give today"); keep the exact-amount rule from `page-quality.md`.
- Same person and formality (`we/you`; informal → "Thanks, you're a star", formal → "Thank you
  for your donation").
- Thank-you, failure and error messages in the same tone. Error messages stay plain and specific
  (how to fix it), whatever the tone.
- Never use anything in `avoid`. Respect `locale` for amounts and dates.
