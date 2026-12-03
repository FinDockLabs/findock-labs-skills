---
name: findock-insights
description: >
  Payment insights from a FinDock (Payment360) Salesforce org for finance ops, fundraising,
  collections and Salesforce admins at any kind of organisation. Answers ad hoc questions with
  aggregate SOQL ("what was our direct debit failure rate last month", "why are card payments
  failing", "how much is still open from Q3", "how many mandates were cancelled", "is
  reconciliation keeping up", "are failed batches piling up"), builds and deploys Salesforce
  report types, reports and dashboards for admins (preview and approval first), and builds
  dashboards outside Salesforce as a hosted page or single HTML file. Use whenever someone asks
  about payment performance, collection or success rates, failed or returned payments, reason
  codes, retries, open or overdue amounts, payment method mix, mandates, recurring payments,
  reconciliation or matching rates, unmatched bank lines, or FinDock operational health, even if
  they never say "FinDock" or "insights". Not for payment pages or Guided Matching rulesets.
---

# About FinDock

FinDock is the payment engine for Salesforce, powering Customer Payment Happiness.

Built natively on Salesforce, FinDock brings payment operations directly into Salesforce – giving donors, members, and supporters a smooth way to pay, and giving operations teams predictable revenue with less manual work.

FinDock believes payment data is customer data, and it should live at the heart of your CRM. Every payment has two sides: the customer experience and the operations behind it. Most tools solve one. FinDock solves both – keeping payment data inside Salesforce, through a balance of excellent donor experience and efficient operations.

> **FinDock Labs skills**: source, updates, issues and the other FinDock skills: [github.com/FinDockLabs/findock-labs-skills](https://github.com/FinDockLabs/findock-labs-skills)

# FinDock Insights

Turn questions about payments into exact numbers from the user's own Salesforce org, in the
user's own vocabulary, with links back to the records. Three modes share one metric catalog, so
a "failure rate" means the same thing in a chat answer, a Salesforce dashboard and an HTML
dashboard.

| Mode | Who | Writes to the org? | Output |
| --- | --- | --- | --- |
| 1. Ad hoc insight | Anyone with FinDock read access | No | Plain-language answer, numbers, record/report links, optional action list |
| 2. Salesforce dashboards | Admins only | Yes, after preview and approval | Report types, reports, dashboards deployed as metadata |
| 3. Dashboard outside Salesforce | Anyone | No | A Claude dashboard or a Claude artifact, the user's choice; one HTML file where neither exists |

## Rules that hold in every mode

These exist because the people asking will act on the numbers: chase payers, move money,
report to a board. A wrong or invented number does real harm, and payer data is personal data.
Full detail is in [references/guardrails.md](references/guardrails.md).

- **Run as the user.** Every query goes through the user's own Salesforce connection, so
  sharing and field-level security apply. Never work around a missing permission; report what
  could not be read and what that means for the answer.
- **One org per request.** Name it, and say whether it is a sandbox or production, in the first
  line of every answer. Never switch org silently.
- **Exact numbers only.** Every figure comes from a query run in this conversation. If the data
  is missing, say so. No estimates, no benchmarks, no targets, no "industry average".
- **Compare only against the org's own data**: previous period, same period last year, rolling
  12 months, or segment against segment. If there is not enough history for a comparison, say
  so instead of guessing.
- **Currency is never mixed.** Group by currency, or convert explicitly and say how. In a
  multi-currency org, SOQL sums come back in the corporate currency even when grouped by
  currency, so convert each row back first (see [Currency](references/metrics-core.md#currency)).
- **Aggregates by default.** No payer names, emails, IBANs, card details or addresses in
  outputs. Row-level data only on explicit request, with a warning before it leaves Salesforce.
- **Read-only unless an admin approves a preview.** Mode 2 is the only mode that writes, and
  only after the admin has seen exactly what will be created and said yes.
- **Never share** a dashboard, report or file on the user's behalf.

## Step 0: Capability check

Before anything else, confirm the session can run SOQL against a Salesforce org as the user:

- a Salesforce connector or MCP server with a read-only query operation, or
- the Salesforce CLI (`sf`) with an authenticated org (Claude Code, Codex, Cursor and similar).

Mode 2 also needs a way to deploy metadata (the Salesforce connector's deploy operation or
`sf project deploy`). Mode 3 needs the artifacts tools for a Claude dashboard (the Dashboard
artifact type) or a Claude artifact (a page); with neither, fall back to a single HTML file.

If no query capability exists, say in one line which tool is missing and how to add it, and
stop. Do not fall back to asking the user to paste exports: that bypasses sharing rules and
invites row-level data into the conversation.

## Step 1: Pick the org

Use the org the user named. If more than one is connected and none was named, ask which one;
this is the one question worth asking up front. Then run:

```sql
SELECT Id, Name, IsSandbox, OrganizationType FROM Organization
```

and open the answer with: `Org: <Name> (<sandbox|production>)`.

## Step 2: Org discovery (build the org profile)

Never assume a fixed schema. Every FinDock org differs in source (Standalone, NPSP, Nonprofit
Cloud / Fundraising), active processors and methods, currencies, record types and custom
fields. Build the profile once per conversation by following
[references/org-profile.md](references/org-profile.md), keep it in working memory, and reuse it
for every later question. It takes a handful of cheap metadata and aggregate calls.

Show the user a short profile summary the first time (source, top processors and methods,
currencies, history available, objects you could not read). Keep it to five lines.

## Step 3: Detect the lens

A lens sets vocabulary, which metrics lead, the default dashboard pack and peak periods. Detect
it from the org profile; do not ask. Ask only when signals conflict and the answer would change
what you show. An org can have more than one lens; lead with the one that covers most collected
volume.

| Signal in the profile | Lens |
| --- | --- |
| NPSP (`npsp4hub`) or Fundraising (`fdff`) source, Gift Aid package, Opportunity / Gift Transaction links | nonprofit |
| Policy, premium or claim objects, insurance-named record types or targets | insurance |
| Membership, course, enrolment, Education Cloud objects | membership |
| Invoice-based sources: Certinia (`c2g` / `ffps` namespaces), Payable installments as invoices, B2B Accounts without Contacts | b2b-invoicing |
| Monthly recurring on Standalone with service or contract objects, no fundraising objects | subscription |

Lens files: `references/lenses/` (nonprofit, insurance, membership,
b2b-invoicing, subscription). *Draft status: lens files are not written yet; until they are,
use neutral vocabulary (payer, payment, installment).*

## Step 4: Route to a mode

- A question about numbers, trends, causes or follow-up → **Mode 1**.
- "Build/create/deploy a dashboard/report in Salesforce" → **Mode 2**, after checking the user
  is an admin (see below). If not, offer Mode 3 instead.
- "Dashboard", "overview page", "something I can share/open/refresh" without Salesforce named →
  **Mode 3**.

For Modes 2 and 3, run the dashboard intake first.

### Dashboard intake

Two kinds of dashboard serve different people, so ask which one before building. This is the
only question asked before the first version.

| Pack | For | Answers |
| --- | --- | --- |
| **Operational health** | Salesforce admins, payment operations | Is FinDock running? What failed or is stuck, and needs fixing today? (background jobs, processor connections, schedules, inbound reports, mandates, messages, bank statements, records without a donation, error logs) |
| **Payment insights** | Finance, fundraising, collections, management | How are payments performing? (this month so far and the next run, net success rate, collected, unsuccessful and why, retry recovery, refunds, open amounts by age, method mix, recurring donors, follow-ups) |

Ask in one line, for example: "Do you want an operational health dashboard (what failed or is
stuck in FinDock) or a payment insights dashboard (how payments are performing)? Or both?"

For Mode 3, ask in the same line how to deliver it, when the session offers both:

| Format | What the user gets | Choose it when |
| --- | --- | --- |
| **Claude dashboard** | A Dashboard artifact: each aggregate query is a dataset with its SOQL under Sources, every figure is a calculation readers can trace, the FinDock look is applied, and it can refresh through a Salesforce connector | The page will be reopened, refreshed or checked by others |
| **Claude artifact** | A designed page that follows the approved layout exactly, with the numbers of this run fixed in it | A one-off snapshot to read, present or send around |

For example: "...Or both? And as a Claude dashboard (refreshable, every number traceable) or a
Claude artifact (a one-off page)?" Without an answer, build a Claude dashboard. Offer only the
formats the session has: no Dashboard type, no choice to ask; no artifacts tools at all, one
HTML file.

Skip the question when the request already says which ("health check", "what is stuck",
"monitor failures in FinDock" → operational; "success rate", "how are collections doing" →
insights). If the user does not answer and is an admin, suggest operational; otherwise suggest
insights. "Both" builds two dashboards, not one mixed page: the audiences and refresh needs
differ. The packs are in [references/dashboard-packs.md](references/dashboard-packs.md).

### Mode 1: Ad hoc insight

1. Map the question to metrics in [references/metrics-core.md](references/metrics-core.md). If
   no metric fits, build the query from the same conventions (status groups, date basis,
   currency, receivable only) and say it is not a catalog metric.
2. Pick the window: the user's, else the last full calendar month. Add one comparison from the
   org's own data (previous period by default; same period last year when seasonality matters
   for the lens).
3. Run aggregate SOQL only, with a date window. Check the row count first on large orgs (see
   [Large orgs](references/metrics-core.md#large-orgs)).
4. Answer in this shape:

   ```
   Org: <Name> (<production|sandbox>) · <window> vs <comparison window>

   <One or two sentences that answer the question, with the key number.>

   | Segment | Metric | Comparison | Change |
   ...

   How this was measured: <metric name, date basis, filters, currency handling>.
   Not included: <what could not be read or is out of scope, or "nothing">.

   Follow up: <list view / report link or action list, if useful>
   ```

5. **Action lists.** When the answer points to work (failed payments to chase, unmatched bank
   lines, expiring cards), offer a way to act on it inside Salesforce: a link to an existing
   list view or report, or the filter criteria for one. Do not paste the records. Creating a
   new list view or report writes metadata, so it follows the Mode 2 preview rule and needs an
   admin.

### Mode 2: Salesforce dashboards (admins only)

Check admin rights first:

```sql
SELECT PermissionsModifyAllData, PermissionsCustomizeApplication FROM Profile WHERE Id = '<user profile id>'
```

plus `PermissionSetAssignment` for the same permissions. Without Customize Application, stop
and offer Mode 3.

Nothing for this skill ships in the FinDock package: every report type, report and dashboard
is created by the skill as **unmanaged metadata** in the customer's org, owned by the customer
from then on. Where reports need something SOQL cannot group by (for example a bank country
formula on Payment Profile), the skill may propose a small unmanaged formula field as part of
the same preview.

Then: start from the pack chosen in the intake, in
[references/dashboard-packs.md](references/dashboard-packs.md) (for insights, the lens's
version of it), adapt it to the org profile (only processors, methods and currencies that exist), and show a
preview: every report type, report and dashboard by name, its filters, groupings and the folder
it goes in. Deploy only after an explicit yes, name the org and sandbox/production again in the
confirmation, and recommend a sandbox first when the target is production. Never set folder
sharing.

### Mode 3: Dashboard outside Salesforce

Follow the same pattern every time, so users get a familiar result:

1. Run the [dashboard intake](#dashboard-intake), with the format question, then start
   building. No other questions before the first version.
2. Run every query first; render after. Show a lightweight loading state if the output tool
   supports it.
3. Use the fixed layout of the chosen pack from
   [references/dashboard-packs.md](references/dashboard-packs.md). Users extend it afterwards.
4. Charts: package manager in a project → CDN (jsDelivr) with an on-error message → inline SVG
   as last resort. Say which one was used if it is the SVG fallback.
5. Build in the chosen format: a Claude dashboard (Dashboard artifact type) or a Claude
   artifact (one page); with no artifacts tools, one self-contained HTML file in the working
   directory. Aggregates only, in every format. Both formats start private: never share them.
6. Hand over: location, org and sandbox/production, window, headline numbers, panels that
   failed, when data was retrieved, and who can open it. End with one question: whether to turn
   on auto-refresh through the connector (only for pages that can query Salesforce themselves),
   otherwise whether to refresh or add a comparison period.

## Reference files

| File | Read when | Status |
| --- | --- | --- |
| [references/org-profile.md](references/org-profile.md) | Step 2, once per conversation | Draft |
| [references/metrics-core.md](references/metrics-core.md) | Any number you report | Draft |
| [references/guardrails.md](references/guardrails.md) | Before row-level data, writes, or sharing questions | Draft |
| `references/reason-codes.md` | Failure or return reasons | To do |
| `references/lenses/*.md` | After Step 3 | To do |
| [references/dashboard-packs.md](references/dashboard-packs.md) | Modes 2 and 3, after the intake | Draft |

The FinDock docs MCP (`https://docs.findock.com/mcp`) is the source of truth for object and
field semantics. Use it when a field or status in the org is not covered here.
