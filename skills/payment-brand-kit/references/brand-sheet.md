# The brand sheet

The kit's visual summary, in the same format as the brand sheets of the FinDock site templates
(`payment-experiences-templates/docs/images/brand-canopy-gibbon-trust.png` and
`brand-checkout-pay-link.png`). It is one 900px-wide page, top to bottom:

1. **Header.** A small "Brand sheet" label, the organisation's name as the title, and one line
   saying where the kit came from (site and date).
2. **Logo, two ways.** The logo on a light card and the light logo on a dark card (the
   secondary or deep brand colour). Each card has a caption with the file name and display size.
3. **Colours.** A swatch for every colour role, three or four per row. Each swatch has its name
   and hex in bold ("Amethist · #5E5EE8") and, below that, where it's used ("Pay button, focus
   ring"). Contrast-adjusted colours add "adjusted from #8383FC".
4. **Type and components** on a white card:
   - a heading in the heading font: "<Family>, headings";
   - a sentence in the body font, in the kit's voice;
   - a labelled field (one showing its focus ring) and an error message;
   - the pay button with an exact amount ("Pay €25 today") and a secondary button;
   - short notes on the right: font sizes, field and button radius.

It's built only from `brand.css`, so what the user approves is exactly what the page will use.

## Two files

- `brand-sheet.html` is the sheet itself. It's the preview the user reviews in step 5 and the
  file the team opens later.
- `brand-sheet.png` is a 900px-wide image of it, the same asset type as the template sheets, for
  a README, a handover document or a Slack thread. Make it in step 6, after the user accepts:
  - **With a browser tool that saves screenshots to a file** (Playwright MCP, Chrome DevTools
    MCP): open `brand-sheet.html` at a viewport 900px wide and save a full-page screenshot as
    `brand-sheet.png`.
  - **With a shell and Chrome installed**, one command does it (set the height to fit the sheet,
    about 1,300–1,500px, then look at the PNG and re-run it taller if the bottom is cut off):
    `"<path to Chrome>" --headless=new --hide-scrollbars --force-device-scale-factor=1
    --window-size=900,1400 --screenshot=brand-sheet.png "file://<absolute path>/brand-sheet.html"`
    (on macOS the path is `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`).
  - **Otherwise**, give the user these steps: open `brand-sheet.html` in Chrome → right-click the
    sheet → *Inspect* → right-click the highlighted `<main class="sheet">` in the Elements panel
    → *Capture node screenshot*. Then save the file as `brand-sheet.png` next to the kit.

Don't write a script to render it. Use the host's own tools or the user's browser.

## Rules

- Colour names: the brand guide's own names (Amethist, Indigo) when it has them, stored as
  `color.<role>.name`. Otherwise the role name (Primary, Text, Surface).
- Logo: the real file through `<img>`. If there's no logo yet, show a dashed box labelled "Logo
  goes here: `brand-assets/logo.svg`". When there's no light logo for the dark card, show the
  dashed box there too rather than putting the dark logo on a dark background.
- Fonts: show the family the kit will really serve. When the brand font's `woff2` files aren't in
  `brand-assets/fonts/` yet, the title says so ("IBM Plex Sans, headings: shown in the system
  font until the font files are added").
- The sheet has no external requests: no font CDN, no hotlinked images, no scripts.

## Template

Fill in the `{{…}}` parts, repeat the swatch block per colour role, and remove what doesn't
apply. Keep the colours as `var(--brand-…)` so the sheet follows `brand.css`.

```html
<!doctype html>
<html lang="{{locale}}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{Name}} brand sheet</title>
<link rel="stylesheet" href="brand.css">
<style>
  body { margin: 0; background: var(--brand-color-surface); color: var(--brand-color-text);
         font: 400 15px/1.5 var(--brand-font-body); }
  .sheet { width: 900px; box-sizing: border-box; padding: 56px; margin: 0 auto; }
  .eyebrow { font-weight: 600; font-size: 14px; color: var(--brand-color-text-muted); margin: 0; }
  h1 { font: var(--brand-font-weight-heading) 40px/1.15 var(--brand-font-heading); margin: 8px 0 4px; }
  .lead { color: var(--brand-color-text-muted); margin: 0 0 32px; }
  .logos { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 36px; }
  .logo-card { border-radius: 24px; padding: 32px 28px; min-height: 200px; box-sizing: border-box;
               display: flex; flex-direction: column; justify-content: space-between; gap: 24px; }
  .logo-card.light { background: var(--brand-color-background); }
  .logo-card.dark { background: var(--brand-color-secondary); color: #FFFFFF; }
  .logo-card img { height: 64px; max-width: 100%; object-fit: contain; object-position: left; }
  .logo-missing { height: 64px; border: 2px dashed currentColor; border-radius: 12px; opacity: .6;
                  display: flex; align-items: center; padding: 0 16px; font-size: 13px; }
  .caption { font-size: 13px; opacity: .8; margin: 0; }
  .swatches { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px 18px; margin-bottom: 36px; }
  .chip { height: 88px; border-radius: 16px; border: 1px solid rgb(0 0 0 / .08); }
  .swatch b { display: block; margin-top: 12px; font-size: 14px; }
  .swatch span { font-size: 13px; color: var(--brand-color-text-muted); }
  .card { background: var(--brand-color-background); border-radius: 24px; padding: 32px 28px; }
  .type-heading { font: var(--brand-font-weight-heading) 36px/1.15 var(--brand-font-heading); margin: 0 0 12px; }
  .row { display: grid; grid-template-columns: 340px 1fr; gap: 24px; align-items: end; margin-top: 20px; }
  label { display: block; font-weight: 600; margin-bottom: 6px; }
  input { width: 100%; box-sizing: border-box; font: 16px var(--brand-font-body); padding: 12px 14px;
          border: 1px solid var(--brand-color-border); border-radius: var(--brand-radius-input);
          color: var(--brand-color-text); background: #FFFFFF; }
  input.focus { outline: 3px solid var(--brand-color-focus); outline-offset: 2px; }
  .error { color: var(--brand-color-error); font-size: 14px; margin: 6px 0 0; }
  .note { font-size: 13px; color: var(--brand-color-text-muted); margin: 0; }
  .buttons { display: flex; gap: 12px; margin-top: 24px; flex-wrap: wrap; align-items: center; }
  .btn { font: var(--brand-button-font-weight) 16px var(--brand-font-body); padding: var(--brand-button-padding);
         border-radius: var(--brand-radius-button); text-transform: var(--brand-button-text-transform);
         border: 2px solid var(--brand-color-primary); }
  .btn.pay { background: var(--brand-color-primary); color: var(--brand-color-primary-contrast); }
  .btn.secondary { background: transparent; color: var(--brand-color-primary); }
</style>
</head>
<body>
<main class="sheet">
  <p class="eyebrow">Brand sheet</p>
  <h1>{{Name}}</h1>
  <p class="lead">From {{source site}}, {{date}}. Used by the payment page through brand.css.</p>

  <section class="logos" aria-label="Logo">
    <div class="logo-card light">
      <img src="brand-assets/logo.svg" alt="{{logo.alt}}">
      <!-- or: <div class="logo-missing">Logo goes here: brand-assets/logo.svg</div> -->
      <p class="caption">brand-assets/logo.svg · shown at 32–48px in the header</p>
    </div>
    <div class="logo-card dark">
      <img src="brand-assets/logo-on-dark.svg" alt="{{logo.alt}}">
      <p class="caption">Light version for dark backgrounds</p>
    </div>
  </section>

  <section class="swatches" aria-label="Colours">
    <div class="swatch">
      <div class="chip" style="background: var(--brand-color-primary)"></div>
      <b>{{Amethist}} · {{#5E5EE8}}</b>
      <span>{{Pay button, focus ring}} · adjusted from {{#8383FC}}</span>
    </div>
    <!-- one per role: secondary, accent, text, text-muted, background, surface, border, error, success -->
  </section>

  <section class="card" aria-label="Type and components">
    <p class="type-heading">{{Heading family}}, headings</p>
    <p>{{Body family}} for body text, labels and fields. {{One sentence in the kit's voice.}}</p>
    <div class="row">
      <div>
        <label for="email">Email</label>
        <input id="email" class="focus" value="you@example.com">
        <p class="error">Enter an email address like name@example.com</p>
      </div>
      <p class="note">Labels {{15px semibold}} · fields 16px (no zoom on iPhone)<br>
        Field radius {{8px}} · focus ring 3px {{focus colour}}</p>
    </div>
    <div class="buttons">
      <button class="btn pay" type="button">{{Pay €25 today}}</button>
      <button class="btn secondary" type="button">{{Secondary button}}</button>
      <p class="note">Button radius {{999px}} · {{filled}}</p>
    </div>
  </section>
</main>
</body>
</html>
```
