# FinDock Labs skills

> **`agentexchange` branch** — the copy of these skills that Salesforce AgentExchange publishes. It
> is `main` without CI, repo scripts and install instructions. Make changes on `main`; this branch
> is refreshed from it.

Cross-tool [Agent Skills](https://agentskills.io) that give AI coding agents the FinDock domain
knowledge they don't ship with — starting with payment-page building on the **FinDock Payment
API** and **FinDock Experiences with Experience Cloud, Flow & LWC**. The skills follow the open `SKILL.md` standard, so the same skill works in Claude Code,
OpenAI Codex, GitHub Copilot, Cursor, Gemini CLI, Agentforce Vibes, and 60+ other agents.

## Skills

| Skill | Description |
| --- | --- |
| [`payment-web-builder`](plugins/findock-payments/skills/payment-web-builder) | Build payment pages, donation forms, checkout flows, and membership sign-ups on the FinDock Payment API — standalone, on-platform in Salesforce (Experience Cloud, Multi-Framework React, Lightning, Flow, Apex), or embedded in an existing website via Lightning Out 2.0. Also adjusts pages that already exist, including those installed from the `payment-experiences-templates` unlocked packages, without breaking package upgrades. |
| [`generate-payment-config`](plugins/findock-payments/skills/generate-payment-config) | Generate or reset `paymentMethodConfiguration.js` for an LWC project — from an empty template, a static example library (by processor/region or selected methods), or a live, connected Salesforce org. |
| [`gm-ruleset-builder`](plugins/findock-payments/skills/gm-ruleset-builder) | Build, edit, explain or debug a FinDock **Guided Matching** ruleset (the JSON in `Guided_Matching_Setup__c.Rules__c`) by interviewing you about what should match to what. Covers `Transaction__c` (bank files: camt.053, MT940, CODA, BACS returns) and `Inbound_Report__c` (PSP notifications, PaymentIntents), emits unmanaged editable rules, and ships a validator that catches cyclic-dependency errors before the org does. |

## Examples

| Repo | What it shows |
| --- | --- |
| [`findock-website-examples`](https://github.com/FinDockLabs/findock-website-examples) | Websites that take payments through FinDock on Salesforce: plain-HTML Lightning Out 2.0 examples (donation page, checkout page, Payment Link page, customer portal) for any static host, and two React (Salesforce Multi-Framework) donation pages on an Experience Cloud site, one embedding the donation Flow through Lightning Out 2.0, one calling FinDock on-platform through an Apex REST wrapper. Flows and styles come from the template packages. The `payment-web-builder` skill offers them as a starting point for the Lightning Out 2.0 and Multi-Framework targets. Formerly `findock-multi-framework-react`. |
| [`payment-experiences-templates`](https://github.com/FinDockLabs/payment-experiences-templates) | Flow and LWC templates for FinDock Payment Experiences (Experience Cloud, Lightning Out 2.0), shipped as unlocked packages. The `payment-web-builder` skill offers them as a starting point and knows how to adjust them once installed. |

## Recommended setup — FinDock docs MCP

The skills ground their code in the live FinDock docs. Wiring up the FinDock docs MCP
(`https://docs.findock.com/mcp`) gives the best results; without it the skills fall back to
fetching `https://docs.findock.com` directly.

**Claude Code plugin installs get it automatically.** The `findock-payments` plugin bundles the
server as `findock-docs` in `plugins/findock-payments/.mcp.json`.

The `npx skills` CLI and a manual copy into Agentforce Vibes install skills only, not MCP servers.
For those, add the server yourself — per-tool setup is in
[`plugins/findock-payments/skills/payment-web-builder/references/docs-access.md`](plugins/findock-payments/skills/payment-web-builder/references/docs-access.md).

## Recommended setup — Salesforce `sf-skills` (for Salesforce-native builds)

The Salesforce-native build options — Experience Cloud LWC/Flow, on-platform Apex,
Multi-Framework React, and Lightning Out 2.0 embedding — deliberately **don't** duplicate generic Salesforce mechanics. The
`payment-web-builder` skill supplies only the FinDock-specific contract (the payment-method
catalogue, the PaymentIntent shape, `cpm.API_PaymentIntent_V2`, the managed Pay Button /
Payment Method Selector components) and **defers LWC scaffolding, Apex class structure, Flow
construction, and org metadata to Salesforce's own**
[`sf-skills`](https://github.com/forcedotcom/sf-skills) (`generating-lwc-components`,
`generating-flow`, `generating-apex`, `deploying-metadata`, and more).

For the best results on Salesforce-native builds, have both installed:

- **Agentforce Vibes** — `sf-skills` are **auto-installed and auto-updated**; you only add
  `payment-web-builder` yourself.
- **Claude Code / Codex / Cursor / others** — install `sf-skills` alongside this skill:

  ```bash
  npx skills add forcedotcom/sf-skills
  ```

Without `sf-skills` the FinDock skill still works, but it falls back on the agent's built-in
Salesforce knowledge for the surrounding scaffolding rather than Salesforce's maintained,
org-aware skills.

## Layout

```
findock-labs-skills/
├── plugins/
│   └── findock-payments/
│       ├── .claude-plugin/plugin.json
│       ├── .mcp.json                   # bundled findock-docs MCP server
│       └── skills/
│           ├── payment-web-builder/      # SKILL.md + references/
│           ├── generate-payment-config/  # SKILL.md + references/
│           └── gm-ruleset-builder/       # SKILL.md + references/ + scripts/
├── .claude-plugin/marketplace.json # Claude Code marketplace manifest
└── README.md                       # this file
```

Each skill lives once, inside the plugin that ships it. The Claude Code marketplace install and
the cross-tool `npx skills` install both read it from there. Skills are real folders, not
symlinks: an installed Claude Code plugin does not follow symlinks that point outside the plugin.

## Adding a skill

1. Create `plugins/<plugin>/skills/<skill-name>/SKILL.md` (required `name` + `description`
   frontmatter) plus any `references/`, `scripts/`, or `assets/`.
2. If it's a new plugin, add `plugins/<plugin>/.claude-plugin/plugin.json` and an entry in
   `.claude-plugin/marketplace.json`.
3. Open a PR against `main`; this branch is refreshed from `main`.

## License

Copyright 2026 FinDock

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

