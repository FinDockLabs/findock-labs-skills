# FinDock Labs skills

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

## Install

### Any agent — the `skills` CLI (recommended)

Uses the open [`skills`](https://github.com/vercel-labs/skills) CLI, which auto-detects the agents
you have installed and links these skills into each:

```bash
npx skills add FinDockLabs/findock-labs-skills                                   # auto-detect agents, install all skills
npx skills add FinDockLabs/findock-labs-skills -g                                # install globally (all projects)
npx skills add FinDockLabs/findock-labs-skills --agent claude-code codex github-copilot cursor   # target specific agents
```

Works with Claude Code, Codex, Copilot, Cursor, Gemini CLI, Cline, and more.

### Agentforce Vibes

Vibes does **not** auto-install third-party skills (it only auto-installs Salesforce's own
[`sf-skills`](https://github.com/forcedotcom/sf-skills)). Copy the skill folder in manually:

```bash
cp -R plugins/findock-payments/skills/payment-web-builder .a4drules/skills/        # project-local
# or: cp -R plugins/findock-payments/skills/payment-web-builder ~/.a4drules/skills/   # global
```

Then verify it in the Skills panel.

### Claude Code plugin marketplace (alternative)

This repo is also a Claude Code plugin marketplace, if you prefer `/plugin`:

```
/plugin marketplace add FinDockLabs/findock-labs-skills
/plugin install findock-payments@findock-labs
```

### Claude Desktop app

Claude Desktop can also add this repo as a plugin marketplace directly from the UI:

1. Go to **Customize → Plugins**.
2. Click **Add → Add marketplace**.
3. Paste the GitHub repository URL (`FinDockLabs/findock-labs-skills`) or its full URL.
4. Click **Sync**.

The `findock-payments` plugin then appears in your plugin list.

## Recommended setup — FinDock docs MCP

The skills ground their code in the live FinDock docs. Wiring up the FinDock docs MCP
(`https://docs.findock.com/mcp`) gives the best results; without it the skills fall back to
fetching `https://docs.findock.com` directly.

**Plugin installs get it automatically.** The `findock-payments` plugin bundles the server as
`findock-docs`, in each tool's own format:

| Tool | Config file it reads |
| --- | --- |
| Claude Code (CLI & Desktop) | `plugins/findock-payments/.mcp.json` (via `.claude-plugin/plugin.json`) |
| OpenAI Codex, GitHub Copilot CLI, VS Code agent plugins, Cursor | `plugins/findock-payments/mcp.json` (via the [Agent Plugins](https://agent-plugins.org) `plugin.json`) |
| Gemini CLI | `gemini-extension.json` at the repo root: `gemini extensions install https://github.com/FinDockLabs/findock-labs-skills` (MCP only — add the skills with `npx skills`) |

Marketplace manifests: `.claude-plugin/marketplace.json` (Claude Code, Copilot),
`.agents/plugins/marketplace.json` (Codex), `.cursor-plugin/marketplace.json` (Cursor).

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
  `payment-web-builder` yourself (see [Install](#agentforce-vibes) above).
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
│       ├── .claude-plugin/plugin.json  # Claude Code manifest
│       ├── plugin.json                 # Agent Plugins manifest (Codex, Copilot, VS Code, Cursor)
│       ├── .mcp.json / mcp.json        # bundled findock-docs MCP server (Claude / Agent Plugins format)
│       └── skills/
│           ├── payment-web-builder/      # SKILL.md + references/
│           ├── generate-payment-config/  # SKILL.md + references/
│           └── gm-ruleset-builder/       # SKILL.md + references/ + scripts/
├── scripts/                        # CI validation (see below)
├── .github/workflows/validate.yml
├── .claude-plugin/marketplace.json # Claude Code (and Copilot) marketplace manifest
├── .agents/plugins/marketplace.json # Codex marketplace manifest
├── .cursor-plugin/marketplace.json # Cursor marketplace manifest
├── gemini-extension.json           # Gemini CLI extension (findock-docs MCP)
├── package.json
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
3. Run the checks below before opening a PR.

## Validation

Every pull request and push to `main` runs [`.github/workflows/validate.yml`](.github/workflows/validate.yml):

| Check | What it catches | Run locally |
| --- | --- | --- |
| SKILL.md frontmatter | `name` rules, `description` over 1,024 characters or containing XML tags (Claude's zip upload rejects these) | `npm run check-skill-frontmatter` |
| Relative links | Markdown links and `./…md` references that don't resolve | `npm run check-links` |
| Cross-tool spec | Agent Skills spec issues (`gh skill publish --dry-run`) and discoverability (`npx skills add . --list`) | same commands |
| Plugin manifests | `claude plugin validate --strict` on the marketplace and each plugin, and plugin/marketplace version sync | same commands |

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

