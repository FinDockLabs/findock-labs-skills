---
name: payment-web-builder
description: >
  Build payment pages, donation forms, checkout flows, and membership sign-ups on the FinDock
  Payment API — standalone (hosted anywhere), on-platform in Salesforce (Experience Cloud,
  Multi-Framework React, Lightning, Flow, Apex), or the Salesforce Flow/LWC payment experience
  embedded in an existing website via Lightning Out 2.0. Use whenever someone wants a payment page,
  donation form, checkout flow, or any UI that connects to FinDock. Trigger phrases: "build a
  payment form", "create a donation page", "payment page for FinDock", "checkout flow",
  "payment website", "integrate FinDock", "FinDock Payment API", "cpm.API_PaymentIntent_V2",
  "FinDock LWC/Flow/Apex payment", "payment form in Salesforce", "Multi-Framework payment",
  "React app on Salesforce", "UI bundle payment form",
  "Experience Cloud donation page", "Lightning Out", "embed the Flow in our website", "put the
  Salesforce payment form on WordPress". Also use it to ADJUST a payment page that already exists —
  especially one installed from the FinDock Labs payment-experiences-templates unlocked packages:
  "change the donation page", "add iDEAL to our payment form", "change the suggested amounts",
  "modify the Donation_Flow / Checkout_Flow template", "after installing the FinDock templates",
  "update the payment page from the package", "our template Flow", "edit paymentForm /
  paymentMethodConfiguration.js", "the thank-you page URL on the Pay Button", "move our donation
  form to our own website". Supplies FinDock-specific knowledge (method catalogue,
  PaymentIntent contract, on-platform Apex entry points, enum/parameter rendering, UX rules)
  and adapts: carries the full standalone stack (proxy, auth, credentials) with no Salesforce
  host, and defers Salesforce scaffolding to the host (Vibes, Claude Code, Codex, Copilot,
  Cursor, …) when present.
---

## Tool compatibility & install

This is a single skill that adapts to where it runs (see "Division of labour" below). It
follows the open Agent Skills spec (agentskills.io) — the same `SKILL.md` + `references/`
structure consumed by Claude Code, OpenAI Codex, GitHub Copilot, Cursor, Gemini CLI,
**Salesforce Agentforce Vibes**, and 60+ other agents, all with the same progressive loading
(body on trigger, `references/` only when referenced).

- **Most agents (Claude Code, Codex, Copilot, Cursor, …)**: install with the open `skills` CLI —
  `npx skills add <owner>/<repo>` — which auto-detects your installed agents and links the skill
  into each. See the repo README for global (`-g`) and per-agent (`--agent`) options.
- **Agentforce Vibes**: Vibes does **not** auto-install third-party skills (only Salesforce's own
  `sf-skills`). Place the `payment-web-builder/` directory (name must match the `name` field) into
  `.a4drules/skills/` in your workspace, or `~/.a4drules/skills/` for global, and verify in the
  Skills panel.

This skill does not bundle or depend on any Salesforce CLI / `sf` tooling skill. When a task
actually involves deploying or manipulating a Salesforce org, tell the user that Salesforce
tooling (e.g. the `sf` CLI, or the org-aware features of your host) is needed for that step and
let them use it — do not try to reproduce it here. This skill's job is the FinDock contract and
the front-end, not the Salesforce platform mechanics.


# FinDock Payment Web Builder

Builds websites, payment forms, and front-end flows on top of the **FinDock Payment API v2** —
both standalone (hosted anywhere) and on-platform (inside Salesforce).

Always ground the code in the live FinDock docs before writing it — they are the source of truth
for endpoints, payload schemas, and processor-specific requirements. If the **FinDock docs MCP**
is configured (recommended), query it. If it isn't (common on Codex / Copilot / Cursor), fetch the
docs directly from `https://docs.findock.com` instead. Either way, do not guess the contract from
memory. See `references/docs-access.md` to wire up the docs MCP per tool, or for the fetch fallback.

---

## Division of labour — adapt to the host environment

This skill always supplies the **FinDock-specific knowledge** the host doesn't have: the
payment-method catalogue, the PaymentIntent contract, the on-platform Apex entry points
(`cpm.API_PaymentIntent_V2.postPaymentIntent`, `cpm.API_PaymentMethod_V2.getPaymentMethods`),
enum/parameter rendering, the page/UX rules, and the intake flow.

What it does with the *surrounding* mechanics depends on where it's running:

- **Inside an org-aware host with Salesforce tooling** (Agentforce Vibes, or Claude Code / Codex /
  Copilot / Cursor with the `sf` CLI or a Salesforce MCP available):
  let the host generate the Salesforce scaffolding — LWC boilerplate, `*.js-meta.xml`, Apex
  class structure, test classes, deployment, org metadata, permission sets, SFDX setup. Hand
  off with a clear FinDock spec (e.g. "generate an `@AuraEnabled` Apex method that swaps
  `RestContext`, calls the no-argument `cpm.API_PaymentIntent_V2.postPaymentIntent()` and returns
  the response body" — see `references/on-platform-apex-lwc-flow.md`) and fill in the FinDock
  specifics. Don't hand-roll what the host does better with live org awareness.
- **Standalone / external builds, or any host without Salesforce tooling**: this skill carries
  the full stack itself — standalone site scaffolding, the server-side OAuth proxy
  (`references/authentication.md`), the credential setup + doctor tooling
  (`references/credentials-setup.md`), the REST payment patterns, and Multi-Framework
  scaffolding. Use these directly.

Rule of thumb: if the deployment target is **Anywhere (standalone)**, you own the whole stack
(including auth/credentials). If it's **on-platform** (Experience Cloud, Multi-Framework,
Lightning, Flow, or Lightning Out 2.0 embedding) and an org-aware host is available, supply the FinDock contract and defer the
platform plumbing to the host. The intake's deployment question (Q1) determines which path you
are on.

---

## Workflow

### Step 0 — Intake (always run first, before writing any code)

Before doing anything else, run the intake below. Do not skip it even if the request seems
clear — the answers shape every decision.

**How to ask — always use the host's structured question tool when one exists.** Users should get
clickable choices, not a wall of text to answer by typing.
- **Claude Code**: call `AskUserQuestion`. Its limits shape the rounds below: at most **4 questions
  per call**, **2–4 options per question** (the tool adds an "Other" free-text choice itself), a
  short `header` (≤12 characters) per question, and `multiSelect: true` where several answers are
  valid. Never exceed these limits — if you do, the tool is unavailable and you end up typing the
  questions as prose, which is exactly what we want to avoid.
- **Other hosts with a native choice/question tool** (Vibes, Cursor, Codex, Copilot, …): use it with
  the same rounds.
- **No such tool**: fall back to plain text, but number every option and say "reply with the
  number(s)". Keep the same rounds so the conversation stays short.
This applies to every branch follow-up (1a–1h) as well, not only the numbered questions.

**Rounds** (each round is one tool call; wait for the answers before the next):
0. **Round 0** — Question 0 (mode) alone. **Adjust an existing page** leaves the build intake here
   and continues in the "Adjust mode" section below; **Build a new page** continues with Round 1.
1. **Round 1** — Question 1 (surface) alone, because its answer gates the branch follow-ups. Then
   the branch follow-ups for the chosen surface, in one further call per branch.
2. **Round 2** — Questions 2–5: page type, frequency, form flow, starting point.
3. **Round 3** — Questions 6–7: brand & design reference (website URL → brand kit), payer region.
4. **Round 4** — Question 8: payment methods (multi-select, options from the catalogue subset for
   the region chosen in Question 7).

**Question 0 — Mode** (header: `Mode`)
Ask this first, every time, even when the prompt sounds like a clear build or a clear tweak:
- **Build a new page** — nothing exists yet, or the user wants a fresh page next to what exists.
  Continue with Question 1.
- **Adjust an existing page** — a FinDock payment page, Flow, or LWC already exists (typically
  installed from the FinDock Labs `payment-experiences-templates` unlocked packages, or built
  earlier with this skill) and should be changed, extended, re-pointed, or moved. **Skip Questions
  1–8** and follow the "Adjust mode" section below.

Signals for adjust mode when the prompt is explicit: "change / update / modify / add … to our
donation page", "the template Flow", "after installing the package", a Flow or LWC name
(`Donation_Flow`, `Checkout_Flow`, `paymentForm`), "the Pay Button's thank-you URL", "move the form
to our website". Still confirm with Question 0 — do not infer.

**Question 1 — Surface / deployment target**
This question decides the whole technology stack, so **always ask it explicitly and present all
five top-level options — even when the prompt makes the surface seem obvious** (e.g. it mentions
Experience Cloud, LWC, an org, or "our website"). Do NOT infer the surface from context and skip straight to the
Salesforce-internal sub-questions. Confirm the top-level surface first; only descend into a
branch's follow-ups once the user has picked that branch.

Present these options (header: `Surface`; same list in all contexts):
- Anywhere (Netlify, Vercel, own server) — standalone web app built against the REST API, needs a server proxy for auth
- Salesforce Multi-Framework — React running natively on the platform as a UI bundle (GA since Summer '26): an internal App Launcher app or an external Experience Cloud site; four sub-routes (see 1g)
- Salesforce Experience Cloud — FinDock Payment Experiences (native LWC components) or custom LWC + Apex
- Existing website via Lightning Out 2.0 — embed the Salesforce Flow/LWC payment experience (Payment Experiences components) into a site you already run; no REST rebuild, but an LWR Experience Cloud site is still needed as the backend
- Not sure yet — **plain-text fallback only**. In the structured tool this is covered by the
  built-in "Other" choice, so list just the four surfaces above (the 4-option limit).

> **Anywhere vs Lightning Out 2.0.** Both end up on the customer's own domain. Choose Lightning
> Out when the payment experience already exists (or should be admin-maintained) as a Salesforce
> Flow/LWC and the customer accepts an iframe with Salesforce look-and-feel and third-party
> cookies. Choose Anywhere when they need full control over the markup or must work with
> third-party cookies blocked. See `references/lightning-out.md` for the trade-offs.

**Only after the user has explicitly chosen Experience Cloud, ask two follow-up sub-questions**
(do not ask these unless Experience Cloud was the confirmed answer to the top-level question; see
`references/experience-cloud.md` for the full product detail):
- `references/payment-method-selector-config.md` — Payment Method Selector component config + custom-LWC interface (props/events); output feeds Pay Button / PaymentIntent

- **1a. Which approach?**
  - FinDock out-of-the-box LWC components (managed Pay Button + Payment Method Selector + unmanaged Amount/Frequency selector)
  - Custom LWC + Apex (full control, hand-rolled around `cpm.API_PaymentIntent_V2`)

- **1b. If they chose the out-of-the-box components, ask how to assemble the form:**
  - Flow as the form builder (low-code, admin-maintained; FinDock provides Flow templates)
  - Build the whole form in LWC (embed the managed components in a custom LWC)

  > Note: the **Payment Method Selector is now LWC-enabled** — embed it as
  > `<cpm-payment-method-selector>` alongside `<cpm-pay-button>` and the unmanaged
  > `<c-amount-and-frequency>` directly in a custom LWC; method selection no longer needs custom
  > development. See the worked example and component interface in
  > `references/experience-cloud.md` and `references/payment-method-selector-config.md`. (The
  > unmanaged Amount & Frequency component is usable but unsupported — prefer a managed/custom
  > amount input for production.)

  > FinDock Payment Experiences is in a closed pilot — tell the user to contact FinDock Support
  > to participate, and verify current details against the docs MCP.

  > ⚠️ PUBLIC SITE PREREQUISITE — if the Experience Cloud page is public (guest users), WARN the
  > user: the **FinDock | ProcessingHub** must be installed *and connected* (from FinDock Setup),
  > the integration user the ProcessingHub is connected with must have the **FinDock Integration
  > User** permission set group, and the **FinDock Payer** permission set group must be assigned to
  > the site's Guest User (it bundles the FinDock Core Experience Cloud Run + FinDock Experience
  > Cloud sets) — or guest-user payments will fail.
  > See `references/experience-cloud.md`.

**Only after the user has explicitly chosen Lightning Out 2.0, ask these follow-ups** (full
detail, setup checklist, and host-page snippet in `references/lightning-out.md`):

- **1c. What are you exposing?**
  - A Screen Flow (a FinDockLabs template such as `Donation_Flow` / `Checkout_Flow`, or their own) — expose it through the FinDockLabs `c-lightning-out-flow-container` (runs any Flow by `flow-api-name`, passes `success-url` / `failure-url` / `input-variables` to it, applies template styles with `flow-class`, auto-sizes the iframe) or a custom wrapper LWC; Lightning Out can only expose LWCs
  - The pro-code `c-payment-form` LWC from the templates repo — expose it directly
  - A custom LWC they already have — expose it directly
- **1d. Is there an LWR Experience Cloud site already?** Reuse it, or create one from the
  **Lightning Out (LWR)** template (container page built in) or **Build Your Own (LWR)**.
  Aura sites do not work.
- **1e. Which external origins will embed the form** (production, staging, dev tunnels)? Each
  one must be allow-listed in the site's Trusted Domains for Inline Framing, Setup → Trusted
  Domains for Inline Frames (type Lightning Out), Trusted URLs, and CORS. Origins on the same
  `*.my.site.com` domain as the LWR site are same-origin and need none of these.
- **1f. Where should the payer land after the PSP?** Success/failure pages on the **external
  website** — the Pay Button redirects the top-level page, so Experience Cloud return pages
  don't apply.

  > ⚠️ Same PUBLIC SITE PREREQUISITE as Experience Cloud: the embed runs as the linked site's
  > Guest User, so ProcessingHub must be connected, the integration user needs the **FinDock
  > Integration User** permission set group, and the Guest User needs the **FinDock Payer**
  > permission set group (persona group; it contains the underlying FinDock Core Experience
  > Cloud Run permission set) plus run access to the exposed Flow. Warn the user.

  > ⚠️ Every component on the Lightning Out app is publicly reachable. Add the FinDock managed
  > children (`cpm-pay-button`, `cpm-payment-method-selector`), the templates' shared
  > components, and the Flow's LWC actions (`c-get-user-agent-info`) to the app as well, and
  > review the Flow's run mode before exposing it.

**Only after the user has explicitly chosen Salesforce Multi-Framework, ask sub-question 1g**
(full detail, decision table, and code per route in `references/salesforce-multi-framework.md`):

- **1g. How should React and the FinDock experience combine?** Present all four:
  1. **React shell + embedded Salesforce experience via Lightning Out 2.0** — an external React app
     (UI bundle on a Digital Experience site) owns the page and renders the FinDock **Flow + LWC**
     (Pay Button + Payment Method Selector in a Screen Flow) or **custom LWC + managed LWC** form
     inside it through Lightning Out 2.0. Reuses `references/lightning-out.md`; the LWR site and
     LO2 app are still required (allow-lists only if the two sites are on different domains).
  2. **React components next to the Flow + LWC / LWC + LWC components inside an Experience Cloud
     site** — the LWR site stays the page. Implement as (2a) React bundled as a static resource inside
     a custom LWC on the same Experience Builder page (GA), (2c) sibling React + LWR sites on one
     domain with a hand-off (GA), or (2b) Salesforce micro-frontends (`lightning-ui-embedding`,
     Developer Preview — prototypes only).
  3. **Full React straight into the FinDock Payment API** — React renders the whole form and calls
     FinDock through `@salesforce/platform-sdk` `sdk.fetch` to Apex REST: either FinDock's own
     `/services/apexrest/cpm/v2/…` resource or a thin `@RestResource` wrapper around
     `cpm.API_PaymentIntent_V2.postPaymentIntent()`. No proxy, token, or CORS.
  4. **Not sure — talk it through** — run the Route 4 discussion guide in the reference and recommend.

- **1h. Start from the FinDock Labs example, or from scratch?** Ask this whatever route was chosen.
  FinDock Labs ships complete, org-verified reference implementations of this target in
  **https://github.com/FinDockLabs/findock-website-examples** (formerly `findock-multi-framework-react`):
  `examples/react-multi-framework-api` — a public (guest) React donation page (one-time + monthly) on
  an Experience site, calling FinDock on-platform through an Apex REST wrapper, with all org-specific
  settings in one custom metadata record (route 3) — and `examples/react-multi-framework-lightning-out`,
  the same page embedding the donation Flow through Lightning Out 2.0 (route 1). Offer:
  1. **Use the example** (recommended for routes 1 and 3; also the React shell for route 2c) — clone or
     fork the repo, read the example's `README.md` (and `AGENTS.md` for the API example) first, port via
     the `Donation_Page_Setting.Default` custom metadata record (API example) or `.env` /
     `src/config.ts` (Lightning Out example), replace the fictional "Canopy Gibbon Trust" copy and assets.
  2. **Start from scratch** — scaffold with the Salesforce templates and follow the reference; still
     apply the example's org-verified FinDock facts (listed in the reference).

  > ⚠️ React UI bundles **cannot call `@AuraEnabled` Apex** — only Apex REST via `sdk.fetch`. Do not
  > generate `@AuraEnabled` controllers or `/apex/...` URLs for Multi-Framework.

  > The same public-site prerequisites as Experience Cloud apply whenever the React site allows
  > guests (ProcessingHub connected, FinDock Integration User group on its integration user,
  > **FinDock Payer** permission set group on the site Guest User). Warn the user.

**Question 2 — Page type** (header: `Page type`)
Ask what kind of page they want to build. Options:
- Donation page
- Checkout / invoice payment (includes payment links)
- Membership or subscription sign-up
- Fundraising campaign page
- Something else (ask them to describe) — plain-text fallback only; the tool's "Other" covers it

If the payer pays something that **already exists** — an invoice, a payment request sent by email,
or changing the payment method of a recurring payment — it's a **payment link** page, not a new
checkout. On Salesforce, start from the FinDock Labs Payment Link template (`Payment_Link_Flow`, page
`/payment-link?id=<GUID>` on the donation and checkout site templates, or embedded through Lightning
Out with `input-variables='{"id": "<GUID>"}'`): it pays the existing installment found by its GUID instead of creating a new payment. Ask
in Step 1 whether that's the case when the answer is "Checkout / invoice payment".

> 🚫 **Do not build a virtual terminal / MOTO page** (staff keying in a payer's card or bank
> details on their behalf). Virtual terminals may only be created with FinDock's MOTO/VT
> component. If the user asks for one, stop and point them to
> https://docs.findock.com/docs/payments/configuring-findock-moto instead.

**Question 3 — Frequency** (header: `Frequency`, `multiSelect: true`)
Ask which payment frequencies the form should offer the payer. Options:
- One-time
- Monthly (recurring)
- Yearly (recurring)
- Weekly (recurring) — Daily is also a valid API value; accept it via "Other"

How to read the answer: only "One-time" → one-time form (`references/one-time-payment.md`); only
recurring values → recurring-only form; a mix → the payer chooses, with a frequency toggle on the
amount step (`references/recurring-payment.md`). When more than one frequency is offered, ask in
Step 1 which one is preselected (default: Monthly for donations, One-time for checkout). Recurring
always needs `Recurring.Frequency` + `Recurring.StartDate`, and the `InitialPaymentOnRecurring`
rule per method/processor decides whether a `OneTime` block goes alongside — see the reference.

**Question 4 — Form flow** (header: `Form flow`)
Ask whether the form should be single-step or multi-step, given the page type just chosen:
- **Single-step** — everything on one page (personal details, payment method, submit). Simpler,
  faster to build, works well for short forms.
- **Multi-step** — split across multiple screens with a progress indicator (e.g. step 1: personal
  details → step 2: payment method → step 3: confirm & pay). Better UX for longer forms or when
  you want to reduce perceived complexity.

**Question 5 — Starting point** (header: `Start from`)
Always offer to start from an existing FinDock Labs template or example repo when one exists for the
chosen surface, rather than generating everything from scratch. (Multi-Framework: this is
sub-question 1h — do not ask it twice.) Options, adapted to the surface:
- **FinDock Labs template / example repo** (recommended when available) — clone or fork it, read its
  README first, then adapt copy, branding, and org settings:
  - Experience Cloud with the out-of-the-box components → `https://github.com/FinDockLabs/payment-experiences-templates`
    (single- and multi-step donation Flows, Checkout and Payment Link Flows, the donation and
    checkout site templates, plus the `lwc-procode` `paymentForm` LWC)
  - Experience Cloud with custom LWC + Apex → `https://github.com/FinDockLabs/findock-experience-cloud-examples`
    (Apex, LWC, Flow, Aura) and `https://github.com/FinDockLabs/payment-experiences-templates/tree/main/sfdx-source/packages/lwc-procode`
    (`c-payment-selector` wrapper)
  - Lightning Out 2.0 → `https://github.com/FinDockLabs/payment-experiences-templates` for the Flow /
    LWC you expose and the `lightning-out-flow` package (`lightningOutFlowContainer`, the LO2
    wrapper for Flows; host snippet in `references/lightning-out.md`), plus
    `https://github.com/FinDockLabs/findock-website-examples` for working host pages:
    `examples/html-lightning-out-{donation,checkout-page,pay-link,checkout}` (plain HTML for any
    static host; donation page, checkout page, Payment Link page, customer portal),
    `shared/lightning-out/lightning-out-embed.js` (loader, frame sizing, loading state) and
    `scripts/setup-demo-org.mjs` (the whole Salesforce side, scripted)
  - Multi-Framework → `https://github.com/FinDockLabs/findock-website-examples`, `examples/react-multi-framework-*` (see 1h)
  - Anywhere (standalone) → no FinDock Labs starter exists at time of writing; say so and offer the
    other options
- **From scratch** — scaffold with this skill's references (and the host's `sf-skills` on platform)
- Options that don't apply to the surface are left out, so the question always has 2–3 choices.
- If the answer here (or via "Other") turns out to be "extend the page/Flow/LWC we already have",
  that is **adjust mode**: stop the build intake and switch to the "Adjust mode" section below
  (Question 0 should have caught this; don't run both paths).

> Verify the repo you point to is still current (branch, README, component names) before
> copying from it — FinDock Payment Experiences is in pilot and the templates evolve.

**Question 6 — Brand & design reference** (header: `Brand`)
If a `brand-kit.json` already exists in the project, skip this question: say you'll use it (and
that they can ask to refresh it). Otherwise ask how the page should be branded:
- **Website URL** (recommended) — "What's your website (or brand / style-guide page)?" Then run
  the **`payment-brand-kit`** skill: it reads logo, colours, fonts, button shape and tone of
  voice from the site, has the user review them, and writes `brand-kit.json` + `brand.css`. If
  that skill isn't installed, follow its steps from
  `https://github.com/FinDockLabs/findock-labs-skills/tree/main/skills/payment-brand-kit`.
- **Screenshots or mockups** — ask them to upload the image(s) before proceeding. Use them to
  inform layout, field order and copy; still extract the colours and logo into a brand kit
  (the `payment-brand-kit` skill accepts images as its source).
- **Existing site theme** (Experience Cloud / Lightning Out only) — the page follows the LWR
  site's Theme panel; nothing to extract.
- **Clean default** — neutral kit from `payment-brand-kit/references/brand-kit-schema.md`.

**Question 7 — Payer region** (header: `Region`)
Ask which country or region the payers are in (or infer it from the page type/context and confirm).
Offer the most likely 3–4 regions for the context (e.g. Netherlands, United Kingdom, Rest of EU,
Other) — the answer selects the catalogue subset for Question 8.

**Question 8 — Payment methods and processors** (header: `Methods`, `multiSelect: true`)
Ask which payment methods and processors should be used — unless already specified in the prompt.

**Read `references/payment-methods-catalogue.md` first** and present options from the FinDock
catalogue, not from the org. The catalogue is the full list of what FinDock supports;
`GET /PaymentMethods` only returns what happens to be activated in one org and is for runtime
use, not for this conversation.

How to ask:
- Offer the relevant subset from the catalogue for the region chosen in Question 7 (e.g.
  Netherlands → iDEAL, Card, SEPA DD, PayPal, Tikkie; UK → Card, Bacs DD, wallets). The tool
  allows 4 options, so list the top four for the region and let "Other" catch the rest; in the
  plain-text fallback list the full subset.
- If they pick methods: use those as the form's options, with processors from the catalogue.
- If they're not sure (or pick "dynamic"): default to a dynamic form that loads options from
  `GET /PaymentMethods` at runtime, so the form works regardless of org configuration. Include
  "Load dynamically from the org" as one of the options.
- If chosen methods may not be activated in their org yet: mention that the relevant payment
  extension must be installed/activated in FinDock Setup → Processors & Methods.

Only move to Step 1 once all intake questions are answered (or the user explicitly says to proceed without them).

---

### Adjust mode — changing a page that already exists

Entered from Question 0. Read `references/adjusting-existing-pages.md` first and follow its four
steps; it replaces Questions 1–8 and Steps 1–3 of the build workflow.

1. **Discover, don't ask.** Identify what is installed or in the project (the reference has the
   fingerprint table for every FinDock Labs template package — `Donation_Flow`,
   `One_Screen_Donation_Flow`, `Checkout_Flow`, the shared `amountAndFrequency` / `currencyPicker`
   LWCs, the pro-code `paymentForm` + `paymentMethodConfiguration.js`, the site bundles). In an
   org-aware host, let the host list installed packages and retrieve the metadata; in a local
   project, grep for the names. Classify (Flow template, pro-code LWC, embedded via Lightning Out,
   Multi-Framework example, custom, standalone) and confirm with the user in one question.
2. **Ask only what should change** (one structured question, options from the reference's
   change-request map for that classification). Reopen a build question only for the new part —
   e.g. Question 3 when adding recurring to a one-time form, Questions 7–8 when adding methods.
3. **Locate the knob, apply the FinDock rule.** The change-request map says where each knob lives
   (`c:amountAndFrequency` inputs, `cpm:paymentMethodSelector` config, `cpm:payButton`
   `successUrl`/`failureUrl`/`frequencyRecurring`, `Contact_Assignment`, `paymentForm.js` `@api`
   defaults, …) and which reference holds the rule (`recurring-payment.md`,
   `payment-method-selector-config.md`, `payment-methods-catalogue.md`, …). For the pro-code
   template, changing methods means regenerating `paymentMethodConfiguration.js` with the sibling
   skill `/generate-payment-config <orgAlias> …` — don't hand-edit it.
4. **Edit upgrade-safely.** The templates are unlocked packages: never modify package-owned Flows,
   LWCs, or permission sets in place. Clone the Flow (*Save As → New Flow*) or copy the LWC under a
   project-owned name, make the change on the copy, re-point the Experience Builder page (or the
   Lightning Out app) at it. Managed `cpm:*` components are configured, never copied. Tell the user
   what was cloned and what stayed package-owned.
5. **Finish with the post-change checklist** in the reference (activate the Flow, re-check guest
   access and the public-site prerequisites, publish, test as guest), then continue at Step 5
   (review and package). Step 6 does not apply to on-platform templates.

Still ground every FinDock-specific value in the docs MCP (Step 2) — adjust mode changes *what you
ask*, not *where the contract comes from*.

---

### Step 1 — Clarify remaining technical details

With the intake answers in hand, fill in any remaining gaps (structured tool again where possible):
- If several frequencies were chosen in Question 3: which one is preselected, and are the amounts
  per frequency different (e.g. suggested amounts €5/€10/€20 monthly vs €50/€100 one-time)?
- Is there an existing Salesforce org to target, or is this a generic example?

> **Multi-Framework chosen in Step 0?** Follow the dedicated section and reference file below, on
> the route picked in 1g. Key difference: the platform session is handled by `@salesforce/platform-sdk`
> (route 3) or by the embedded managed components (routes 1/2) — no OAuth proxy or token anywhere.

### Step 2 — Fetch the API contract from FinDock docs

Always query the MCP for the relevant endpoints before writing any code.
See the "Using the FinDock Docs MCP" section below.

### Step 3 — Build the flow

Follow the canonical payment flow (see below). Apply the brand kit from Question 6 as described
in `payment-brand-kit/references/apply-to-surfaces.md` for the chosen surface: style only through
the `--brand-*` variables (standalone) or the `--dxp-*` hooks (Experience Cloud: the Theme panel,
plus Head Markup for the template sites' accent and font, and for Lightning Out embeds). Never
hard-code hex values in components, never link a font CDN, and write the copy in the kit's
`voice`. With screenshots only, use them for layout and copy as well.

### Step 4 — Handle webhooks or polling

If the user needs post-payment status updates, don't generate a webhook handler. Point them to
the FinDock docs on webhook events and notifications
(`https://docs.findock.com/api/payment-api-v2/section/webhook-events-and-notifications`), or
check the status server-side with `GET /PaymentIntent/{ID}`.

### Step 5 — Review and package

Present the final code with clear `// FinDock:` inline comments at each FinDock-specific step.

### Step 6 — Verify credentials (standalone targets only)

For "Anywhere" deployments, ship the credentials tooling from
`references/credentials-setup.md`: `setup.mjs`, `.env.example`, a gitignored `.env`, and
`setup`/`doctor` npm scripts. Then tell the user to run `npm run setup` (auto-detects an
authenticated Salesforce CLI — no Connected App needed for dev) followed by `npm run doctor`
(verifies the token, the FinDock Integration User permission set, and active payment methods,
with a specific fix per failure). If shell access is available, offer to run both directly
and interpret the results. Skip this step for Multi-Framework, Experience Cloud, Lightning Out 2.0, and on-platform Apex/LWC/Flow targets —
the platform handles auth there (on-platform calls the Apex class directly, no token at all;
the Lightning Out host page holds no token and never calls the REST API).

---

## The Canonical FinDock Payment Flow

Every FinDock-powered front-end follows this sequence:

```
1. GET /PaymentMethods       → discover available processors & methods
2. GET /SourceConnector      → discover available source connectors
3. GET /PackageActions       → discover any package-specific actions (e.g. Gift Aid)
4. POST /PaymentIntent       → submit payment, receive RedirectURL
5. Redirect payer to URL     → PSP handles the payment
6. PSP redirects to          → SuccessURL / FailureURL (you provide these in step 4)
7. Webhook / GET /PaymentIntent/{ID} → confirm final status
```

Steps 1–3 are informational and should be called at page load (or cached) to build a dynamic UI.

---

## Key API Concepts

### Base URL
```
https://{instance}.my.salesforce.com/services/apexrest/cpm/v2
```

### Authentication
OAuth2 Bearer token. For browser-based apps this typically means:
- A server-side component handles token acquisition/refresh
- The front-end calls a thin backend proxy that adds the `Authorization` header
- Never expose `client_id` / `client_secret` in browser JS

When the user asks how to set up authentication, or when building a full working integration
(not just a front-end snippet), read `references/authentication.md` and include the relevant
steps. It covers:
- Creating a Connected App in Salesforce (Consumer Key + Secret)
- The OAuth2 web server flow (browser login → auth code → access + refresh tokens)
- Using the access token in proxy calls to the FinDock API
- Refreshing the token when it expires (with 401 retry pattern)
- JWT Bearer Flow for headless / service-to-service integrations

For standalone builds, also ship the guided setup tooling from
`references/credentials-setup.md` (`npm run setup` with sf CLI auto-detect + `npm run doctor`
verification) — see Workflow Step 6.

### PaymentIntent payload structure
```json
{
  "SuccessURL": "https://yoursite.com/thank-you",
  "FailureURL": "https://yoursite.com/payment-failed",
  "WebhookURL": "https://yoursite.com/api/webhook",  // optional
  "Payer": {
    "Contact": {
      "SalesforceFields": {
        "FirstName": "Jane",
        "LastName": "Doe",
        "Email": "jane@example.com"
      }
    }
  },
  "OneTime": {
    "Amount": 25.00,
    "PaymentMethod": "CreditCard",
    "Target": "Stripe1"           // OPTIONAL — omit to use the org's default processor
  }
}
```

For recurring, replace `OneTime` with `Recurring` (or include both for PSPs that require
an initial authorisation payment alongside a recurring setup).

### Payer object
- Use `Contact` for individuals, `Account` for organisations
- Which nonprofit stack? **Nonprofit Cloud (NPC, Agentforce for Nonprofits) with FinDock for
  Fundraising** models people as **Person Accounts**: use `Account` with
  `RecordTypeName: "PersonAccount"`, and standard Contact fields are prefixed with `Person`
  (`PersonEmail`, not `Email`). **Nonprofit Success Pack (NPSP)** and standard orgs use plain
  `Contact` (individuals) / `Account` (organisations). Ask which one the org runs; never assume.
- Always include enough fields to satisfy the org's deduplication rules (ask user)

### Dynamic vs static forms
- **Static**: hardcode `PaymentMethod` — fine for single-PSP setups
- **Dynamic**: call `GET /PaymentMethods` first, render a method selector, then populate
  `PaymentMethod` (and optionally `Target`) from the response — recommended for multi-PSP orgs

### Target is optional
If `Target` is omitted from the payload, FinDock automatically uses the **default processor**
configured for that payment method in the org. Default to omitting it; only set `Target`
explicitly when the user wants to override the default (e.g. multiple processors for the
same method).

### SuccessURL / FailureURL
These are PSP redirect targets after the payer completes/cancels. Pass them in the
PaymentIntent body. The PSP redirects the browser here; you can append query parameters
server-side to carry the `PaymentIntentId` through.

---

## Code Patterns

### Pattern 1 — Minimal one-time payment (plain HTML + fetch)

See `references/one-time-payment.md` for a full annotated HTML example.

### Pattern 2 — Dynamic payment method selector

See `references/dynamic-payment-methods.md` for a full React example that:
- Calls `GET /PaymentMethods` on mount
- Renders method options
- Submits a PaymentIntent with the selected method

### Pattern 3 — Recurring payment form

See `references/recurring-payment.md` for recurring setup with optional initial payment.

### Pattern 4 — Webhooks

Don't generate a webhook handler. Refer the developer to the FinDock docs on webhook events and
notifications: `https://docs.findock.com/api/payment-api-v2/section/webhook-events-and-notifications`.

### Pattern 5 — React on Salesforce (Multi-Framework, GA)

See `references/salesforce-multi-framework.md` for the four routes from intake 1g: (1) React shell
embedding the Flow/LWC experience via Lightning Out 2.0, (2) React inside an Experience Cloud site
(React-in-LWC static resource, sibling sites, or preview micro-frontends), (3) full React calling
FinDock through `sdk.fetch` → Apex REST, (4) a discussion guide. Includes GA facts, metadata targets,
CSP, guest setup, and deploy steps.

### Parameter rendering — enums, labels, images

See `references/parameters-and-enums.md` — **required reading whenever a form renders
method-specific parameters** (iDEAL issuer, card brand, ACH account type, etc.).
Enum parameters in the `/PaymentMethods` response contain `value` + `label` + `image.svg`
per option: show the label and image, send the value, never hardcode option lists.
Also contains the tokenization field inventory (card / bankAccount forms) per processor
with length constraints.

### Pattern 6 — Experience Cloud (FinDock Payment Experiences)

See `references/experience-cloud.md`. Two routes: **(A) FinDock out-of-the-box LWC components**
(managed Pay Button + Payment Method Selector + unmanaged Amount/Frequency selector), assembled
either via **Flow** (low-code, templates available) or **custom LWC**; or **(B) custom LWC + Apex**
around `cpm.API_PaymentIntent_V2.postPaymentIntent()`. The Payment Method Selector is now
LWC-enabled — embed `<cpm-payment-method-selector>`, `<cpm-pay-button>`, and the unmanaged
`<c-amount-and-frequency>` directly in a custom LWC (worked example in `experience-cloud.md`).
The template Flows start with the **Get User Agent Info** action (`c:getUserAgentInfo`), which
returns the payer's browser, OS, device, and locale so the Flow can branch on them (see
`on-platform-apex-lwc-flow.md` → *Browser-side Flow actions*).
FinDock Payment Experiences is in a closed pilot; verify current details via the docs MCP.

### Pattern 7 — On-platform: Apex / LWC / Flow

See `references/on-platform-apex-lwc-flow.md`. For integrations that run **inside Salesforce**
rather than as an external site: call the FinDock managed Apex methods directly —
`cpm.API_PaymentIntent_V2.postPaymentIntent()` to create/pay/update payments and
`cpm.API_PaymentMethod_V2.getPaymentMethods()` to list methods — with LWC and Flow layers on
top (no proxy, token, or CORS). **Both are no-argument methods that read/write `RestContext`**
(`postPaymentIntent(String)` does not compile): use the `FinDockGateway` RestContext-swap pattern
in the reference from any Apex entry point. **Do NOT call the public REST endpoint from Experience Cloud
or any on-platform code** — the REST API is for external clients only. All UI rules (selector
layout, enums, WCAG, responsive) still apply to the LWC layer; the authentication reference and
credentials setup (Step 6) do NOT apply. Information only the browser has (device, browser,
locale) reaches a Flow through a browser-side LWC Flow action, not Apex (see the reference). Verify
exact method parameter/return types against the docs MCP and the FinDockLabs repo before
finalizing.

### Pattern 8 — Lightning Out 2.0 (embed the Salesforce experience in an existing website)

See `references/lightning-out.md`. For customers who already run a website and want the
**Salesforce-side payment experience** (a Screen Flow with the managed Pay Button + Payment
Method Selector, or an LWC such as the FinDockLabs `c-payment-form`) rendered on their own
pages. Lightning Out 2.0 loads a runtime script from the org and renders declared LWCs in an
iframe backed by an **LWR Experience Cloud site** (guest context, permissions, theme). Flows must
be wrapped in an LWC: the FinDockLabs `lightningOutFlowContainer` (`lightning-out-flow` package;
any Flow via `flow-api-name`, Flow inputs via `success-url` / `failure-url` / `input-variables`,
template styles via `flow-class`, `flow:height` auto-sizing; the host page also follows the Pay
Button's `findock-redirect`) or a custom wrapper. The reference carries the full
setup checklist (site container page, clickjack + guest settings, Trusted Domains for Inline
Frames, Trusted URLs, CORS, cookie policy, Lightning Out app + linked site), the host-page
snippet — including the easy-to-miss `org-url` and `site-prefix` attributes — the template
container (`c-lightning-out-flow-container`) or a wrapper LWC that works around loader gaps (no
auto-resize, iframe scrollbars, early ready event), the per-template list of components the LO2 app
must declare, the republish-after-every-deploy rule, the rule that SuccessURL/FailureURL point back
at the external site, the 20–40 s cold start on first load, a troubleshooting table, and testing
tips. Public-site
prerequisites from `experience-cloud.md` apply unchanged. No REST calls, token, or proxy.

---

## Salesforce Multi-Framework (GA)

Use this when the payment experience is (at least partly) **React** running natively on Salesforce
as a **UI bundle** — an internal app (App Launcher, `*.my.salesforce.app`) or an external app on a
Digital Experience site (`*.my.site.com`, guest or authenticated). GA since Summer '26 on Hyperforce
orgs (production, sandbox, Developer Edition, scratch); packaging and namespaced orgs unsupported;
React Experience Cloud sites cannot be edited in Experience Builder; React components cannot yet be
dropped onto Lightning / Experience Builder pages (micro-frontends are a Developer Preview).

### When to suggest this target

- The team builds in React and wants Salesforce to host it — no separate web server, no OAuth proxy
- An internal staff tool (e.g. an invoice desk) that reuses the Salesforce session
- A branded React shell around an existing admin-maintained Flow/LWC payment step (route 1 or 2)
- A React widget is needed on an existing Experience Cloud donation page (route 2a)

### The four routes (intake 1g) — one line each

| Route | Payment step owned by | FinDock contract supplied by this skill | GA? |
|---|---|---|---|
| 1. React shell + Lightning Out 2.0 | Flow/LWC with managed Pay Button (in an LO2 iframe) | `lightning-out.md` checklist + React host component + return routes | LO2/MF GA; guests via the linked LWR site |
| 2. React inside the EC site | Flow/LWC on the LWR page; React islands | 2a React-in-LWC bridge emitting `amountfrequencychanged`; 2c URL hand-off | 2a/2c GA, 2b preview |
| 3. Full React → API | React + `sdk.fetch` → `/services/apexrest/cpm/v2/…` or your `@RestResource` wrapper | Full form, PaymentIntent, selector/enum/icon/error rules | GA |
| 4. Chat | — | Discussion guide → recommendation | — |

### Calling FinDock from React (route 3)

`@salesforce/platform-sdk` (`createDataSDK()` → `sdk.fetch?.()`) adds the session and CSRF; the
browser never holds a token. Only **Apex REST** is reachable — `@AuraEnabled` has no invocation path
from a UI bundle.

| Approach | How |
|----------|-----|
| **FinDock's Apex REST resource directly** (default) | `sdk.fetch('/services/apexrest/cpm/v2/PaymentMethods')`, `POST …/cpm/v2/PaymentIntent` — same contract as the public REST docs, session-authenticated |
| **Your own `@RestResource` wrapper** | Apex calls `cpm.API_PaymentIntent_V2.postPaymentIntent()` / `cpm.API_PaymentMethod_V2.getPaymentMethods()` in-transaction; add find-or-create Contact, amount rules, logging |

Never make an HTTP callout from Apex back into the org's own REST endpoint (callout loop).

### Constraints to communicate

- Hyperforce + English-default org; `sf` CLI v2.130+ with the UI bundle plugin; Node 22+
- External apps need Digital Experiences enabled and the right Community licenses
- `<target>` is mandatory: `CustomApplication` (+ `applications/*.app-meta.xml` + permission set) or
  `Experience` (+ Network, CustomSite, DigitalExperienceConfig, DigitalExperienceBundle)
- Beta code must migrate: `@salesforce/sdk-data` → `@salesforce/platform-sdk`, `graphql()` →
  `.query()`/`.mutate()`, `AppLauncher` target → `CustomApplication`
- Guest sites: same ProcessingHub / permission-set prerequisites as Experience Cloud

### Project structure

```
force-app/main/default/
├── uiBundles/findockPayment/
│   ├── findockPayment.uibundle-meta.xml      (<target>Experience</target> or CustomApplication)
│   ├── ui-bundle.json                        (routing.fallback: index.html for SPA routes)
│   ├── dist/                                 (build output)
│   └── src/
│       ├── api/findock.ts                    (sdk.fetch → Apex REST)
│       ├── components/PaymentForm.tsx        (route 3) | SalesforcePaymentEmbed.tsx (route 1)
│       └── pages/ThankYou.tsx, PaymentFailed.tsx
├── classes/FinDockPaymentResource.cls        (optional @RestResource wrapper)
├── cspTrustedSites/FinDock_Icons.cspTrustedSite-meta.xml
└── applications/ | networks/ sites/ digitalExperienceConfigs/ digitalExperiences/
```

### Scaffold command

```bash
sf template generate ui-bundle -n findockPayment --template reactbasic
# or a full project: sf template generate project … (reactinternalapp | reactexternalapp)
```

Read `references/salesforce-multi-framework.md` for the per-route implementation, the Lightning Out
2.0 host component, the React-in-LWC bridge, the Apex REST wrapper (RestContext gateway), the GA SDK
data layer, CSP, deployment order, and the FinDock Labs example
(`FinDockLabs/findock-website-examples`) offered in intake 1h. Defer scaffolding/site/deploy mechanics to the host's `sf-skills` when present.

---

## Using the FinDock Docs MCP

Include the MCP in all research calls:

```javascript
mcp_servers: [
  {
    "type": "url",
    "url": "https://docs.findock.com/mcp",
    "name": "findock-docs"
  }
]
```

Query it for:
- Exact endpoint schemas before building a payload
- Payment method–specific parameters (e.g. IBAN for SEPA, phone for Swish m-commerce)
- Processor-specific requirements (e.g. Adyen requires `ReturnURL`, Stripe uses redirect)
- Source connector field names (NPSP, NPC/Fundraising, standard FinDock)
- Package action schemas (Gift Aid, etc.)

---

## CORS Setup (important for browser-based testing)

If calling the Salesforce API directly from a browser (only for dev/testing):
1. Salesforce Setup → Security → CORS
2. Add the origin of your page (e.g. `https://yoursite.com` or `https://localhost:3000`)
3. Enable "CORS for OAuth endpoints"

For production, always use a server-side proxy to keep credentials out of the browser.

---

## Page Quality Requirements (mandatory for every page)

Before building ANY page, read BOTH:
- `references/accessibility.md` — every page MUST be WCAG 2.2 AA compliant (focus-visible
  everywhere, no display:none on radio inputs, 4.5:1 text / 3:1 border contrast, aria-invalid
  + aria-describedby on errors, role="alert"/"status" on messages, aria-pressed on toggles,
  reduced-motion support)
- `references/page-quality.md` — every page MUST be responsive/optimized for both web and
  mobile (320px+, single column on mobile, 44px tap targets, 16px+ inputs, correct
  inputmode/autocomplete) and follow the conversion best practices (transparent live totals,
  exact amount in the pay button, lean forms, trust indicators, inline real-time validation,
  policy + support links, no clutter on the payment step)

These are not optional polish steps — non-compliant output is incomplete output.

Also mandatory for every form (see `references/required-fields-and-errors.md`):
- **Required fields**: validate client-side before submitting. At minimum a Contact payer
  needs FirstName + LastName (+ Email for receipts/dedup); Amount must be > 0; a method must be
  selected; and every parameter marked `Required: true` in the `/PaymentMethods` response must
  be present (IBAN, account/routing, issuer, etc.). Block submit until valid with inline,
  field-level messages.
- **Response handling**: always resolve the response — RedirectURL → PSP (which returns to
  SuccessURL/FailureURL); non-redirect success → success state; Errors → categorized handling.
  Never leave the payer on a spinning button. Success/failure may be built into the form or a
  standalone page, but one must always be reached.
- **Error categorization**: error codes **201–205 are the ONLY payer-recoverable** ones (bad
  IBAN/BIC/sort code/address for SEPA/Bacs) — show field-level guidance and let them retry.
  Every other code (010–012, 200, 206, 998, 999, any 4xx/5xx/network) is NOT recoverable →
  log for devs, show ONE generic error message (or go to the failure page). Never surface raw
  error text/codes to the payer for non-recoverable errors.
- **Donation pages need full page structure**: a donation page is never a bare form card.
  Always include a top nav bar, an org/campaign header (logo + cause name), a hero (headline +
  supporting copy + relevant image), the form card, and a donation-relevant footer (charity/tax
  info, policy links, support contact, security line). Add supporting content (impact framing,
  trust signals, a short "why"). See `references/donation-page-structure.md`. Checkouts and
  sign-ups also get a header and footer, adapted to their context.
- **Payment method icons**: every method option in a selector MUST display its logo, read
  from `PaymentMethods.Processors[].image.svg` (the image is on the PROCESSOR, not the
  method — `method.image.svg` does not exist). Never omit the icon or use generic
  placeholders. Full guidance in the "Payment method, issuer, and card brand images" section.

## Output Guidelines

- Always include a `// FinDock:` inline comment at each FinDock-specific step so the
  developer understands what's happening and why
- Separate concerns clearly: data collection form, API call logic, redirect/status handling
- If producing a multi-file output, show the structure first:
  ```
  payment-form/
  ├── index.html     (or App.jsx)
  └── api.js         (FinDock API calls)
  ```
- When the user hasn't specified a framework, default to **plain HTML + vanilla JS** for
  simplicity; offer to convert to React if they prefer
- Never hardcode `client_id`, `client_secret`, or Bearer tokens in browser-facing files —
  always show a placeholder comment and note that a proxy is needed

### Form field order (always follow this sequence)

1. Personal details (name, email, address, etc.)
2. Payment method selection
3. Method-specific fields (IBAN, phone number, etc.)
4. Submit button

### Payment method selector row layout (always this order, left to right)

1. Radio button (the visible radio indicator comes FIRST)
2. Payment method icon/logo
3. Payment method label

Never place the radio indicator at the end of the row. The same order applies to enum
option rows (issuers, card brands).

Never put payment method selection above personal details, even if it seems logical to
filter the form first. Collecting the payer's identity first is the correct UX pattern.

### Payment method, issuer, and card brand images (REQUIRED — do not skip)

Every payment method option in a selector MUST show its official FinDock logo. There are
exactly two valid sources for the image, and FinDock hosts the only correct artwork. **Never
hand-draw, approximate, inline, or substitute a generic/placeholder icon, an emoji, or a
third-party CDN logo.** "The controller returned no image URL, so I drew my own SVG" is a
bug to fix in the data source — not an acceptable outcome (see the anti-pattern callout).

**1. Authoritative source — the `/PaymentMethods` response.** The image lives on the
**processor**, not the method: `PaymentMethods.Processors[].image.svg`. A common bug is
reading `method.image.svg` — that path does NOT exist, renders an empty `<img>`, and drops
the icon. Always read it from the processor object and use the URL **verbatim**.

```javascript
// FinDock: iterate methods, pick the default (or chosen) processor, read image off THAT.
methods.forEach(method => {
  const proc = method.Processors?.find(p => p.IsDefault) ?? method.Processors?.[0];
  const imgUrl = proc?.image?.svg;   // ← correct path: method.Processors[].image.svg
  const img = imgUrl
    ? `<img src="${imgUrl}" alt="${method.Name}" height="24"
           onerror="this.style.display='none'">`
    : '';
  // ... render: radio first, then img, then label (see selector layout rule)
});
```

**2. Fallback / explanation — the URL pattern.** The `image.svg` value above always resolves
to this pattern, so you can construct it yourself when you don't have the live response
(e.g. a hardcoded list, or an Apex controller that reads methods from a picklist instead of
calling `/PaymentMethods`):

```
https://external.findock.com/icon/payment-methods/<name>.svg
```

`<name>` = the payment-method **Name lowercased with ALL non-alphanumeric characters
removed**. Worked examples (verified against a live org):

| Method Name | `<name>` | Icon URL |
|---|---|---|
| `CreditCard` | `creditcard` | `…/icon/payment-methods/creditcard.svg` |
| `SEPA Direct Debit` | `sepadirectdebit` | `…/icon/payment-methods/sepadirectdebit.svg` |
| `ACH Direct Debit` | `achdirectdebit` | `…/icon/payment-methods/achdirectdebit.svg` |
| `Przelewy24` | `przelewy24` | `…/icon/payment-methods/przelewy24.svg` |
| `PAD` | `pad` | `…/icon/payment-methods/pad.svg` |

```javascript
const iconUrl = name =>
  `https://external.findock.com/icon/payment-methods/${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.svg`;
```

This same normalization maps a **`cpm__Installment__c.cpm__Payment_Method__c` picklist
value** directly to its icon filename — the picklist values equal the API method Names. So a
form (or Apex controller) that reads available methods from the picklist can resolve every
icon **without an extra `/PaymentMethods` callout**, just by normalizing the picklist value.

**Delivery — pick one, both are valid:**

- **(a) Hotlink** the response's `image.svg` (or the constructed URL) directly. Requires
  adding `external.findock.com` — and `images.findock.com` for issuer/brand enum images — as
  a **CSP Trusted Site** (Setup → Security → CSP Trusted Sites) so the browser can load them.
- **(b) Bundle** the SVGs as a **static resource** and serve them same-origin. No CSP Trusted
  Site needed. **Preferred for Experience Cloud / guest-user sites**, where you control the
  exact method set and want to avoid a cross-origin dependency on the guest page. Download
  each method's SVG from the URL pattern above, name the files by the normalized `<name>`,
  and resolve `staticResource + '/' + <name> + '.svg'`.

**Anti-pattern — read this before improvising an icon.** If your data source doesn't surface
an image URL (e.g. an Apex controller built off the picklist that doesn't add one), the fix
is to **add the URL via the normalization rule** or to call `/PaymentMethods` — NOT to
fabricate artwork. Never ship hand-drawn SVGs, font/emoji glyphs, generic card icons, or
"close enough" brand logos. A missing real icon is a data-source bug; a fake icon is a
visual-correctness bug shipped to the payer.

**Issuer & card-brand enum images** (e.g. iDEAL `issuer`, `cardBrand`) follow the same rules
but live in **per-method sub-folders** and are documented in full — including the URL pattern,
the `images.findock.com` vs `external.findock.com` distinction, and the rendering pattern —
in `references/parameters-and-enums.md`. Always render them from the response's `Enum` array
(label + `image.svg`), never as free text or hardcoded lists.

---

## Common Mistakes to Avoid

| Mistake | Correct approach |
|---------|-----------------|
| Sending `client_secret` from browser | Use a server proxy |
| Hardcoding `Target` unnecessarily | Omit it — FinDock uses the org default; only set to override |
| Assuming `RedirectURL` in response is optional | Always handle it — most PSPs require a redirect |
| Using `Contact.Email` (non-existent SF field) | Use `Contact.SalesforceFields.Email` |
| Forgetting CORS configuration | Required for direct browser calls (dev only) |
| Ignoring `PackageActions` | Required for Gift Aid and some other extensions |
| Assuming a flat recurring object | Some orgs use NPSP (RecurringDonation) or NPC (GiftCommitment) |
| Building a proxy for Multi-Framework apps | Use `@salesforce/platform-sdk` `sdk.fetch` → Apex REST — the session is free |
| Generating `@AuraEnabled` Apex or `/apex/...` URLs for a React UI bundle | No invocation path from React — expose an `@RestResource` or call FinDock's `/services/apexrest/cpm/v2/…` directly |
| Importing `@salesforce/sdk-data` / `AppLauncher` target (beta API) | GA: `@salesforce/platform-sdk` with `.query()`/`.mutate()`, `<target>CustomApplication</target>` or `Experience` |
| Dropping React components onto an Experience Builder page | Not available (micro-frontends = Developer Preview) — bundle React as a static resource inside an LWC, or use sibling sites |
| Putting payment method selector before personal details | Personal details always come first |
| Omitting method icons / reading `method.image.svg` | Image is on the PROCESSOR: `method.Processors[].image.svg`. Always render it, never a placeholder |
| Hand-drawing / faking an icon when the controller returns no image URL | Fix the data source: read `image.svg` from `/PaymentMethods`, or build `external.findock.com/icon/payment-methods/<name>.svg` from the normalized method name (or picklist value). Never ship invented artwork |
| Donation page = bare form card | Build full page: nav, org header, hero+image+copy, form, donation-relevant footer (see donation-page-structure.md) |
| Public Experience Cloud page without ProcessingHub | Warn: install AND connect FinDock \| ProcessingHub (from FinDock Setup), assign FinDock Integration User permission set group to the ProcessingHub's integration user, and assign the **FinDock Payer** permission set group to the Guest User — else guest payments fail |
| Hardcoding enum options (issuers, brands, account types) | Render from the response's `Enum` array: show `label` + `image.svg`, send `value` |
| Hiding radio inputs with `display:none` | Breaks keyboard access — use the visually-hidden pattern from accessibility.md |
| Desktop-only layouts, <16px mobile inputs, tiny tap targets | Follow page-quality.md: 320px+, 44px targets, 16px inputs |
| Validation only on submit, generic error text | Inline real-time validation with specific fix guidance |
| Calling the REST endpoint from Experience Cloud / on-platform | Use Apex `cpm.API_PaymentIntent_V2.postPaymentIntent()` + `cpm.API_PaymentMethod_V2.getPaymentMethods()` — REST is external-only |
| Writing `cpm.API_PaymentIntent_V2.postPaymentIntent(payloadJson)` or expecting a return value | Both managed methods take **no arguments** and read/write `RestContext`; swap in a `RestRequest`/`RestResponse`, call, read the response, restore in `finally` (gateway pattern in `on-platform-apex-lwc-flow.md`) |
| Building PSP return URLs from `window.location.origin` or `import.meta.env.BASE_URL` on an Experience site | Preserve the site path prefix: build from the platform-injected `SFDC_ENV.basePath` (`appUrl()` helper) and validate the host server-side |
| Not validating required fields before submit | Validate Contact FirstName+LastName, Amount>0, method, and all `Required:true` params client-side |
| Leaving the payer on a spinner / no success or failure outcome | Always route to success or failure (in-form panel or standalone page) |
| Flow-based form shows the Flow runtime's grey dots / spinner on load | Wrap the Flow in an LWC that keeps `<lightning-flow>` at `opacity:0` and shows our own spinner until `statuschange` = `STARTED` (`experience-cloud.md` → *Loading state for Flow-based forms*). Applies on Experience Cloud pages and in Lightning Out / Multi-Framework embeds |
| Loading spinner centred on the viewport or off-centre | Put the overlay inside the form's own `position:relative` container (form-column width, reserved `min-height` while loading) with `absolute; inset:0` + flex centring. No `position:fixed`, `100vh`, or bare `<lightning-spinner>` |
| Showing raw error text/codes for non-recoverable errors | Only 201–205 are payer-recoverable (inline); all others → one generic message + log for devs |
| Installing a second FinDock Labs template package next to another (e.g. Checkout + a donation variant) | They share components and can't coexist; one per org, or deploy the templates from source (`experience-cloud.md` → Templates) |
| Leaving a template Flow's Payment Method Selector unconfigured, or keeping another org's targets | The templates ship without a method list; configure it, with targets that exist and are connected in this org (`adjusting-existing-pages.md` → *Targets per org*) |
| Exposing a template Flow through Lightning Out without its child components on the LO2 app | Declare every component from the per-template table in `lightning-out.md` step 3.3 (e.g. `c-get-user-agent-info`), or the Flow stops with an unhandled fault |
| Treating a 20–40 s first load as a bug in the page | Cold start after deploy / publish / idle; own the loading state and warm up with a real browser render if needed (`lightning-out.md` → *First load is slow*) |
| Running the full build intake when the user wants to change a page that already exists | Question 0 → adjust mode: discover what is installed (fingerprint table in `adjusting-existing-pages.md`), ask only what should change |
| Editing a package-owned template Flow / LWC / permission set in place (`Donation_Flow`, `amountAndFrequency`, …) | They come from unlocked packages and are overwritten or conflict on upgrade — *Save As* / copy under a project-owned name, change the copy, re-point the page (`adjusting-existing-pages.md` Step C) |
