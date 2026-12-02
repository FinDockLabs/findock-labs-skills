# findock-payments

A Claude Code plugin with skills for building on the **FinDock Payment API**:
**payment-web-builder**, **payment-brand-kit** and **generate-payment-config**.

Part of the [FinDock Labs marketplace](../../README.md). It is independent of any
organisation-specific plugin and can be installed anywhere.

## What the skills do

**payment-web-builder** — builds payment pages, donation forms, checkout flows, and membership
sign-ups — standalone (hosted anywhere), on-platform in Salesforce (Experience Cloud,
Multi-Framework React, Lightning, Flow, Apex), or the Salesforce Flow/LWC experience embedded
in an existing website via Lightning Out 2.0.

- Runs an intake (form flow, deployment target, page type, brand (website URL → brand kit), payment methods)
  to decide what to build, and offers the FinDock Labs templates and the
  `findock-website-examples` sites (Lightning Out 2.0 and Multi-Framework) as starting points.
- Adjusts pages that already exist — e.g. installed from the FinDock Labs
  `payment-experiences-templates` unlocked packages (donation, checkout and Payment Link Flows, the
  site templates, the Lightning Out Flow container): discovers which template Flow / LWC is in the
  org, maps the request (amounts, methods, thank-you URLs, frequencies, Gift Aid, moving to the
  customer's website) to the right knob, and edits on a cloned copy so package upgrades keep working.
- Supplies FinDock-specific knowledge: payment-method catalogue, the PaymentIntent contract,
  the on-platform Apex entry points (`cpm.API_PaymentIntent_V2.postPaymentIntent`,
  `cpm.API_PaymentMethod_V2.getPaymentMethods`), enum/parameter rendering, the Payment Method
  Selector config schema, and the FinDock UX conventions.
- Enforces quality bars: required-field validation, success/failure routing with recoverable
  (201–205) vs generic error handling, WCAG 2.2 AA, responsive/mobile, full donation-page
  structure, and method-icon rendering from the response.

**payment-brand-kit** — builds a brand kit for payment, donation and checkout pages from the
organisation's website (logo, colours, fonts, button shape, tone of voice), has the user review
it, fixes colours that fail WCAG contrast, and writes `brand-kit.json` + `brand.css`. It maps
the kit to each surface: CSS variables for standalone pages, the Experience Cloud Theme panel
(`--dxp-*` hooks) for Experience Cloud and Lightning Out. payment-web-builder runs it from its
intake when the user gives a website URL. It ships no scripts.

**generate-payment-config** — generates or resets `paymentMethodConfiguration.js` for an LWC
project, in four modes: an empty template, a full or selective list of methods from a static
example library (by processor or region), or generation from a live, connected Salesforce org.

## Adapts to the host

- **Standalone / no Salesforce host**: carries the full stack (REST patterns, OAuth proxy,
  credential setup + doctor tooling).
- **Inside Agentforce Vibes or Claude Code with org tooling**: supplies the FinDock contract
  and defers Salesforce scaffolding to the host. Does not bundle or depend on the `sf` CLI
  skill — it only points the user to Salesforce tooling when a task actually touches the org.

## Install

**Claude Code (via the FinDock Labs marketplace)** — add the marketplace, then install:

```
/plugin marketplace add FinDockLabs/findock-labs-skills
/plugin install findock-payments@findock-labs
```

Once installed, the skills appear as `findock-payments:payment-web-builder`,
`findock-payments:payment-brand-kit` and `findock-payments:generate-payment-config`.

**Other agents (Codex, Copilot, Cursor, …)** — install the skills cross-tool with the open
`skills` CLI: `npx skills add FinDockLabs/findock-labs-skills`. See the [repository README](../../README.md) for
options and the Agentforce Vibes path.

## Contents

```
findock-payments/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   ├── payment-web-builder       → symlink to ../../skills/payment-web-builder (canonical skill)
│   ├── payment-brand-kit         → symlink to ../../skills/payment-brand-kit (canonical skill)
│   └── generate-payment-config   → symlink to ../../skills/generate-payment-config (canonical skill)
└── README.md
```

The skills themselves live at the repo root under `skills/`; this plugin links to them so the
Claude Code marketplace install and the cross-tool `npx skills` install share one source.
