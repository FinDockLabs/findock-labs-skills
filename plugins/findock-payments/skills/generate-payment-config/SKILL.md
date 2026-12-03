---
name: generate-payment-config
description: >
  Generate or reset paymentMethodConfiguration.js for a FinDock LWC payment form (the FinDock
  Labs lwc-procode paymentForm template). Four modes: an empty template for planning before an
  org exists, all methods for a processor or region, only the methods the user names, or the real
  processors, methods and parameters from a connected Salesforce org. Use when someone wants to
  create, fill or change the payment methods in that file, including when payment-web-builder hands
  off an existing paymentForm whose methods need changing. Triggers: "generate payment config",
  "payment config for Stripe", "empty payment config, no org yet", "generate the config from my
  org", "add iDEAL to the payment form", "remove PayPal from paymentForm", "set the target on all
  methods". For building or adjusting the rest of a payment page, use payment-web-builder.
---

> **Building a payment page? Start with [Payment Web Builder](https://appexchange.salesforce.com/appxListingDetail?listingId=skill-isv-findock-payment-web-builder).**
> This skill supports it: Payment Web Builder builds the payment experience and hands off to the
> Payment Configuration Generator for the payment method configuration of a Lightning Web Component
> payment form. Install both together with
> `npx skills add FinDockLabs/findock-labs-skills --skill payment-web-builder generate-payment-config`.

# About FinDock

FinDock is the payment engine for Salesforce, powering Customer Payment Happiness.

Built natively on Salesforce, FinDock brings payment operations directly into Salesforce – giving donors, members, and supporters a smooth way to pay, and giving operations teams predictable revenue with less manual work.

FinDock believes payment data is customer data, and it should live at the heart of your CRM. Every payment has two sides: the customer experience and the operations behind it. Most tools solve one. FinDock solves both – keeping payment data inside Salesforce, through a balance of excellent donor experience and efficient operations.

# Payment Configuration Generator

Supporting the development of payment experiences, the Payment Configuration Generator skill focuses specifically on generating FinDock payment method configurations for Lightning Web Component projects.

By bringing FinDock-specific knowledge and guidance into your AI-assisted development workflow, the skill helps you spend less time working through technical configuration requirements and more time focusing on the payment experience you want to deliver.

> **FinDock Labs skills** — source, updates, issues and the other FinDock skills: [github.com/FinDockLabs/findock-labs-skills](https://github.com/FinDockLabs/findock-labs-skills)

## Install

- **Claude Code, Codex, GitHub Copilot, Cursor, Gemini CLI and other agents**, with the open
  `skills` CLI:

  ```bash
  npx skills add FinDockLabs/findock-labs-skills --skill generate-payment-config
  ```

  Add `-g` to install for all projects, `--agent claude-code codex` to pick agents, or leave out
  `--skill` to install every FinDock Labs skill.
- **Claude Code plugin**, kept up to date through the marketplace (includes all FinDock Labs
  skills): `/plugin marketplace add FinDockLabs/findock-labs-skills`, then
  `/plugin install findock-payments@findock-labs`.
- **Claude Desktop**: upload this skill's ZIP, or add the marketplace under Customize → Plugins →
  Add marketplace with `FinDockLabs/findock-labs-skills`.
- **Agentforce Vibes** (does not auto-install third-party skills): copy the `generate-payment-config/` folder into
  `.a4drules/skills/` in your workspace, or `~/.a4drules/skills/` for all workspaces, and check
  the Skills panel.

Generates `force-app/main/default/lwc/paymentForm/paymentMethodConfiguration.js`.

## Compact args syntax

Users may pass args inline after `/generate-payment-config`. Parse in this order:

```
/generate-payment-config [empty]
/generate-payment-config <orgAlias> [<processor>] [target="<value>"]
/generate-payment-config <processor|region> [target="<value>"]
```

| Pattern | Mode |
|---|---|
| `empty` | A |
| starts with an org alias (e.g. `MyScratch`, `LWCScratch`) | D |
| starts with a processor name (`Stripe`, `GoCardless`, `Mollie`) or region | B |
| lists specific method names, no org alias | C |

When all required info is present in args, skip questions and execute immediately.

**Full args syntax:**
```
/generate-payment-config <orgAlias> [<processor>] [<method1>,<method2>,...] [target="<value>"]
```

- `<orgAlias>` — Salesforce org alias (e.g. `MyScratch`). Triggers Mode D.
- `<processor>` — optional filter: `Stripe`, `GoCardless`, `Mollie`. Keep only entries matching this processor after the script runs.
- `<method1>,<method2>` — optional comma-separated list of method names to keep (e.g. `CreditCard,Ideal`). Applied after processor filter.
- `target="<value>"` — set this string on every remaining entry's `target` field.

**Common invocations:**
```
/generate-payment-config MyScratch
/generate-payment-config MyScratch Stripe target="My Stripe Account"
/generate-payment-config MyScratch Stripe CreditCard,Ideal target="My Stripe Account (New)"
/generate-payment-config Stripe
/generate-payment-config Netherlands
/generate-payment-config empty
```

---

## Mode detection (when args are absent or ambiguous)

| Signal | Mode |
|---|---|
| "empty", "no methods yet", "no org", "planning", "template" | **A** |
| "all methods", "all Stripe methods", "all for [region]" (no real org) | **B** |
| names specific methods, no real org | **C** |
| names an org alias, "from my org", "real data", "live data", "generate:config" | **D** |
| no signal | Ask ONE question: "Empty template, all methods for a processor (static), specific methods (static), or from a live org?" |

Live org always wins. If the user names both an org alias AND specific methods, use Mode D + Step D3 narrowing.

---

## Mode A — Empty template

Write immediately, no questions:

```javascript
/**
 * Payment method configuration for the paymentForm component.
 * Edit to match the payment methods and processors activated in your org.
 *
 * HOW TO POPULATE:
 *   npm run generate:config -- --org <orgAlias>   (auto-generate from org)
 *   /generate-payment-config <orgAlias>            (via Claude Code)
 *
 * TARGET FIELD: FinDock Setup → Processors & Methods → [processor] → Accounts tab.
 */
export const PAYMENT_METHOD_CONFIG = [];
```

---

## Mode B — Full list (static library)

Read `references/entries-library.md` first. Use ALL entries for the requested processor.
Set `isDefaultOneTime: true` on the first `enabledOneTime` entry, `isDefaultRecurring: true` on the first `enabledRecurring` entry. Leave `target: ''`.

If the user named a region, use the regional presets table in `references/entries-library.md`.

For the authoritative flat config field reference and full schema notes, read
`../payment-web-builder/references/payment-method-selector-config.md` if it exists.
If absent, the field reference in `references/entries-library.md` is sufficient.

After writing, tell the user: entries come from the static library (not org-verified) — parameters may differ from what the org actually exposes. Mode D pulls real data.

---

## Mode C — Selective (static library)

Read `references/entries-library.md` first. Generate only the requested entries.
For any method not in the library, check `../payment-web-builder/references/payment-methods-catalogue.md`
(if available) for the correct processor key, then add a placeholder entry with `// TODO: verify parameters`.
Set defaults as in Mode B.

---

## Mode D — Generate from a live org

### D1 — Identify the org alias
If named in args → use it. Otherwise ask: "Which org alias? (from `sf org list`)"

### D2 — Run the generator
```
npm run generate:config -- --org <orgAlias>
```
This calls `GET /PaymentMethods` via anonymous Apex and overwrites `paymentMethodConfiguration.js` with every active method from the org, including its full real `parameters` list. `target` is always left empty by the script.

Surface any failure verbatim (auth errors, org not found, no active methods). Do NOT fall back to the static library on failure.

### D3 — Set target (if provided in args)
If the user passed `target="<value>"`, after the script succeeds read the generated file and set that value on every entry's `target` field.

### D4 — Narrow (if specific methods/processor named)
If the user also named specific methods or a processor, remove non-matching entries from the generated file. Keep the real `parameters` arrays — do not replace with static library versions. Re-assign `isDefaultOneTime`/`isDefaultRecurring` if needed.

### D5 — Report
Tell the user: org alias used, total entries from org, entries remaining after narrowing (if any), and that `target` needs manual fill-in unless it was passed in args.
