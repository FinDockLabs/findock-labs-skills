# `brand-kit.json` and `brand.css`

One kit, small enough for a payment page, mapped 1:1 to CSS custom properties. Every page and
surface reads the CSS variables, never the hex values directly, so re-branding is a matter of
replacing `brand.css` (or the Theme panel values, on Experience Cloud).

## `brand-kit.json`

```json
{
  "$schema": "findock-payment-brand-kit/1",
  "name": "Example Animal Trust",
  "source": {
    "url": "https://www.example.org/brand",
    "pages": ["https://www.example.org/", "https://www.example.org/brand"],
    "extractedAt": "2026-12-02",
    "methods": ["static", "rendered", "visual"],
    "reviewedByUser": true
  },
  "logo": {
    "primary": "brand-assets/logo.svg",
    "onDark": "brand-assets/logo-on-dark.svg",
    "mark": "brand-assets/mark.png",
    "alt": "Example Animal Trust",
    "provenance": "inline <svg> in header", "confidence": 0.95
  },
  "color": {
    "primary":         { "value": "#0B6B3A", "name": "Forest", "provenance": "Donate button background", "confidence": 0.9 },
    "primaryContrast": { "value": "#FFFFFF", "provenance": "Donate button text", "confidence": 0.9 },
    "primaryHover":    { "value": "#095A31", "provenance": "derived: primary 8% darker", "confidence": 0.6 },
    "secondary":       { "value": "#14213D", "provenance": "footer background", "confidence": 0.7 },
    "accent":          { "value": "#F4A300", "provenance": "highlight in hero", "confidence": 0.6 },
    "background":      { "value": "#FFFFFF", "provenance": "body background", "confidence": 1 },
    "surface":         { "value": "#F5F7F4", "provenance": "card background", "confidence": 0.8 },
    "text":            { "value": "#1A1A1A", "provenance": "body color", "confidence": 1 },
    "textMuted":       { "value": "#5B6470", "provenance": "derived", "confidence": 0.6 },
    "border":          { "value": "#8A8F98", "provenance": "derived for 3:1 contrast", "confidence": 0.6 },
    "focus":           { "value": "#0B6B3A", "provenance": "= primary", "confidence": 0.6 },
    "error":           { "value": "#C62828", "provenance": "default", "confidence": 0.5 },
    "success":         { "value": "#1E7B34", "provenance": "default", "confidence": 0.5 },
    "scheme": "light"
  },
  "typography": {
    "heading": { "family": "Poppins", "weight": 600, "source": "self-hosted", "substitutedFor": null,
                 "files": ["brand-assets/fonts/poppins-600.woff2"], "licence": "OFL",
                 "fallback": "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
    "body":    { "family": null, "weight": 400, "source": "system", "substitutedFor": null,
                 "fallback": "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" },
    "baseSize": "16px",
    "headingTransform": "none"
  },
  "shape": { "radius": "8px", "buttonRadius": "999px", "inputRadius": "6px" },
  "button": { "style": "filled", "fontWeight": 600, "textTransform": "none",
              "paddingY": "12px", "paddingX": "24px" },
  "voice": {
    "formality": "informal",
    "person": "we/you",
    "tone": ["warm", "hopeful", "direct"],
    "ctaExamples": ["Give today", "Protect a forest"],
    "avoid": ["guilt framing", "jargon"],
    "locale": "en-GB"
  },
  "imagery": { "style": "candid wildlife photography", "hero": "brand-assets/hero.jpg" },
  "accessibility": {
    "checks": [
      { "pair": "primaryContrast on primary", "ratio": 6.6, "min": 4.5, "pass": true },
      { "pair": "text on background", "ratio": 17.4, "min": 4.5, "pass": true }
    ],
    "adjusted": [
      { "role": "border", "from": "#E2E8F0", "to": "#8A8F98", "reason": "input border needs 3:1" }
    ]
  }
}
```

Rules:
- `confidence` < 0.7 = guessed or derived; show those in the review.
- `color.<role>.name` is optional: the brand guide's own name for the colour ("Forest"), shown on the brand sheet.
- Hex in uppercase `#RRGGBB`. No transparency in brand roles.
- `typography.*.source` is `system` (default), `self-hosted` or `substituted`. Never a font CDN —
  see *Fonts: self-hosted only* below. `self-hosted` and `substituted` need `files` (the `woff2`
  files in `brand-assets/fonts/`) and `licence`; until the files are there, use `system`.
- Max two font families. If heading and body are the same family, set both.
- Missing logo: `"logo": null` — never a generated placeholder.

## Neutral default (no brand)

`primary #2F5BEA`, `primaryContrast #FFFFFF`, `background #FFFFFF`, `surface #F6F7F9`,
`text #1A1C21`, `textMuted #555B66`, `border #8A8F98`, `error #C62828`, `success #1E7B34`,
system font stack, `radius 8px`, `buttonRadius 8px`, `inputRadius 6px`, filled buttons.

## `brand.css`

Generate it from the JSON. Components use only these variables (plus their own fallbacks).

```css
/* Generated from brand-kit.json (payment-brand-kit). Edit the JSON and regenerate, or edit here. */
/* Self-hosted fonts only (see "Fonts: self-hosted only"); omit when every family is "system". */
@font-face {
  font-family: 'Poppins';
  src: url('brand-assets/fonts/poppins-600.woff2') format('woff2');
  font-weight: 600; font-style: normal; font-display: swap;
}

:root {
  --brand-color-primary: #0B6B3A;
  --brand-color-primary-contrast: #FFFFFF;
  --brand-color-primary-hover: #095A31;
  --brand-color-secondary: #14213D;
  --brand-color-accent: #F4A300;
  --brand-color-background: #FFFFFF;
  --brand-color-surface: #F5F7F4;
  --brand-color-text: #1A1A1A;
  --brand-color-text-muted: #5B6470;
  --brand-color-border: #8A8F98;
  --brand-color-focus: #0B6B3A;
  --brand-color-error: #C62828;
  --brand-color-success: #1E7B34;

  --brand-font-heading: 'Poppins', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --brand-font-body: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  --brand-font-weight-heading: 600;
  --brand-font-size-base: 16px;

  --brand-radius: 8px;
  --brand-radius-button: 999px;
  --brand-radius-input: 6px;
  --brand-button-padding: 12px 24px;
  --brand-button-font-weight: 600;
  --brand-button-text-transform: none;

  --brand-logo-url: url('brand-assets/logo.svg');

  /* Aliases used by payment-web-builder references (accessibility.md uses --accent). */
  --accent: var(--brand-color-focus);
}
```

## Fonts: self-hosted only

**Never link `fonts.googleapis.com` / `fonts.gstatic.com`** (or any other font CDN) from a payment
page, and never add them to CSP Trusted Sites. Loading a font from Google sends every payer's IP
address to Google without consent, which isn't GDPR-compliant.

- **Default: the system stack** (`system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue',
  Arial, sans-serif`). Nothing is downloaded. The FinDock site templates use it too.
- **Brand font**: only as `woff2` files served from the page's own origin, in
  `brand-assets/fonts/`, with an `@font-face` rule at the top of `brand.css`:

  ```css
  @font-face {
    font-family: 'Poppins';
    src: url('brand-assets/fonts/poppins-600.woff2') format('woff2');
    font-weight: 600; font-style: normal; font-display: swap;
  }
  ```
  One file per weight used, and at most two families.
- **Where the files come from**:
  - The customer's own font files, used only if they give them to you **and** confirm the
    licence allows web use (`source: "self-hosted"`).
  - An open-licence (OFL) font. Either it is the brand font itself, or it is the closest OFL match
    to a licensed font (`source: "substituted"`, `substitutedFor` set). The user adds its `woff2`
    files the same way as the logo files (`SKILL.md` → *Logo and asset files*), or in a JS project
    installs the `@fontsource/<family>` package, which bundles the files with the app.
  - Neither: use the system stack and say so in the review.
- **Salesforce**: upload the `woff2` files as a static resource. On Salesforce they are then
  same-origin, so no CSP Trusted Site is needed (`apply-to-surfaces.md`).

## Optional: W3C design tokens export

If a customer's design team wants the kit in their token pipeline (Style Dictionary, Tokens
Studio, Figma variables), export the colour, font and dimension roles in the Design Tokens
Community Group format (2025.10): one JSON group per role, each token `{ "$type": "color",
"$value": "#0B6B3A" }` (`fontFamily`, `dimension`, `fontWeight` for the others). Only on request
— the payment page itself needs just `brand.css`.
