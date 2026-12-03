# findock-payments

A Claude Code plugin that provides three skills for working with FinDock payments:
**payment-web-builder** and **generate-payment-config** for building on the **FinDock Payment
API**, and **gm-ruleset-builder** for reconciling incoming payment data with Guided Matching.

Part of the [FinDock Labs marketplace](../../README.md). It is independent of any
organisation-specific plugin and can be installed anywhere.

## What the skills do

**payment-web-builder** — builds payment pages, donation forms, checkout flows, and membership
sign-ups — standalone (hosted anywhere), on-platform in Salesforce (Experience Cloud,
Multi-Framework React, Lightning, Flow, Apex), or the Salesforce Flow/LWC experience embedded
in an existing website via Lightning Out 2.0.

- Runs an intake (form flow, deployment target, page type, design reference, payment methods)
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

**generate-payment-config** — generates or resets `paymentMethodConfiguration.js` for an LWC
project, in four modes: an empty template, a full or selective list of methods from a static
example library (by processor or region), or generation from a live, connected Salesforce org.

**gm-ruleset-builder** — builds, edits, explains or debugs a FinDock Guided Matching ruleset (the
JSON in `Guided_Matching_Setup__c.Rules__c`) by interviewing you about what should match to what,
and ships a validator that catches cyclic-dependency errors before the org does.

## Adapts to the host

- **Standalone / no Salesforce host**: carries the full stack (REST patterns, OAuth proxy,
  credential setup + doctor tooling).
- **Inside Agentforce Vibes or Claude Code with org tooling**: supplies the FinDock contract
  and defers Salesforce scaffolding to the host. Does not bundle or depend on the `sf` CLI
  skill — it only points the user to Salesforce tooling when a task actually touches the org.

## Bundled MCP server

The plugin ships the FinDock docs MCP server (`findock-docs` → `https://docs.findock.com/mcp`),
so the skills can query the live docs without extra setup. It is declared once per manifest
format: `.mcp.json` (Claude Code) and `mcp.json` (Agent Plugins: Codex, Copilot CLI, VS Code,
Cursor). Keep both in sync, plus `gemini-extension.json` at the repo root.

## Install

**Claude Code (via the FinDock Labs marketplace)** — add the marketplace, then install:

```
/plugin marketplace add FinDockLabs/findock-labs-skills
/plugin install findock-payments@findock-labs
```

Once installed, the skills appear as `findock-payments:payment-web-builder`,
`findock-payments:generate-payment-config` and `findock-payments:gm-ruleset-builder`.

**Other agents (Codex, Copilot, Cursor, …)** — install the skills cross-tool with the open
`skills` CLI: `npx skills add FinDockLabs/findock-labs-skills`. See the [repository README](../../README.md) for
options and the Agentforce Vibes path.

## Contents

```
findock-payments/
├── .claude-plugin/
│   └── plugin.json               Claude Code manifest
├── plugin.json                   Agent Plugins manifest (Codex, Copilot, VS Code, Cursor)
├── .mcp.json                     findock-docs MCP server, Claude Code format
├── mcp.json                      findock-docs MCP server, Agent Plugins format
├── skills/
│   ├── payment-web-builder/
│   ├── generate-payment-config/
│   └── gm-ruleset-builder/
└── README.md
```

The skills live here, in the plugin, so the Claude Code marketplace install and the cross-tool
`npx skills` install share one source.
