# Contrast checks for the brand kit

Payment pages must meet WCAG 2.2 AA (see `payment-web-builder/references/accessibility.md`),
even when the customer's website doesn't. Work the numbers out yourself — no script needed — but
hand arithmetic is easy to get wrong, so follow *Checking your numbers* below for every pair that
fails or is close.

## The formula

For a colour `#RRGGBB`, per channel `c` = value / 255:
- `c ≤ 0.04045` → `c / 12.92`
- otherwise → `((c + 0.055) / 1.055) ^ 2.4`

Relative luminance `L = 0.2126 R + 0.7152 G + 0.0722 B`.
Contrast ratio = `(L_lighter + 0.05) / (L_darker + 0.05)`, from 1:1 to 21:1.

Reference points: white L = 1, black L = 0; `#767676` on white = 4.54:1; `#949494` on white
= 3.03:1.

## Pairs to check

| Pair | Minimum | Why |
| --- | --- | --- |
| `primaryContrast` on `primary` | 4.5:1 | Pay/Donate button label |
| `text` on `background` | 4.5:1 | Body text |
| `text` on `surface` | 4.5:1 | Text in the form card |
| `textMuted` on `background` and on `surface` | 4.5:1 | Helper text, hints |
| `primary` on `background` | 3:1 (4.5:1 if used for link text) | Selected states, links, icons |
| `border` on `background` / `surface` | 3:1 | Input borders, radio outlines (WCAG 1.4.11) |
| `focus` on `background` and on `primary` | 3:1 | Focus ring around fields and the pay button |
| `error` on `background` | 4.5:1 | Error messages |
| `primaryContrast` on `primaryHover` | 4.5:1 | Hover state label |

## Checking your numbers

A wrong ratio means an inaccessible pay button, so don't trust a single pass of the arithmetic:
1. **Write out the working** for each pair: the channel values, each linearised channel, `L` for
   both colours and the ratio, to at least three decimals. Don't jump straight to a ratio.
2. **Borderline pairs** are those within 0.5 of their minimum (4.0–5.0 for 4.5:1, 2.5–3.5 for
   3:1), plus every pair that fails, and every colour you adjusted. **Compute each borderline pair
   a second time from scratch**, without looking at the first result. If the two results differ
   by more than 0.05, do it a third time, find the slip, and keep the corrected value.
3. **Sanity-check against the reference points** above. A colour with `L` above ≈ 0.18
   (`#767676`'s) can't reach 4.5:1 with white text, and one with `L` above ≈ 0.30 (`#949494`'s)
   can't reach 3:1 on white. A result that contradicts this is a slip.
4. **Keep a margin.** When you adjust a colour, aim for at least 4.6:1 (text) or 3.1:1
   (non-text), so rounding can't tip it below the line.
5. **Show the borderline pairs in the review** with both results, and suggest the user confirm
   them in the browser's dev tools (the colour picker shows the contrast ratio) or with WebAIM's
   contrast checker.

## Fixing a failing pair

1. **Button label first** — if `primaryContrast` fails, try the other of white/black
   (`#FFFFFF` / `#111111`). If either passes, use it; brand colour unchanged.
2. **Otherwise adjust the brand colour** in small steps (about 5% lightness in HSL/OKLCH,
   keeping hue and saturation) — darker if the label is white, lighter if it is dark — until it
   passes. Stop at the first passing step so the colour stays recognisable.
3. **Borders and muted text** — darken toward `text` until they pass; light greys like `#E2E8F0`
   always fail as the only boundary of an input.
4. **Focus** — if `primary` fails 3:1 against the background (e.g. a pale yellow brand), use
   `text` or `secondary` as the focus colour.
5. Record every change in `accessibility.adjusted` (`role`, `from`, `to`, `reason`) and tell the
   user in the review — e.g. "your brand yellow #FFD200 can't carry white text; the Donate button
   uses dark text instead".

**Worked example (findock.com).** The "Get Started" button is `#8383FC` with white bold 16px
text. `#8383FC`: R = G = 131 → 0.227, B = 252 → 0.977; L = 0.2126·0.227 + 0.7152·0.227 +
0.0722·0.977 ≈ 0.281. White on it: (1 + 0.05) / (0.281 + 0.05) ≈ 3.2:1 → fails 4.5:1. Black text
passes (≈ 6.6:1) but isn't the brand's look, so darken: `#5E5EE8` gives L ≈ 0.162 →
1.05 / 0.212 ≈ 4.95:1 → passes. Kit: `primary #5E5EE8` (`original #8383FC`),
`primaryContrast #FFFFFF`, and the change recorded in `accessibility.adjusted`.

Keep the original brand value available for non-text decoration (illustrations, hero shapes)
where contrast rules don't apply; store it as `color.primary.original` if you adjusted it.
