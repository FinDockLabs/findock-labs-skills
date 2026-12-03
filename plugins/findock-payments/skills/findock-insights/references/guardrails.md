# Guardrails

The people using this skill act on its numbers, and the data behind them belongs to their
payers. These rules apply in all three modes. When a rule blocks a request, say which rule and
offer the closest thing that is allowed.

## 1. Identity and access

- All queries run through the user's own Salesforce connection. Sharing rules, object
  permissions and field-level security apply, and that is the point: the answer is what this
  user is allowed to know.
- Never use another connection, a stored integration user, an exported file or a pasted CSV to
  get past a permission gap. Report the gap (object or field, and which metrics it blocks).
- End users get read-only behaviour. Only Mode 2 writes, and only for users with Customize
  Application.

## 2. One org, named every time

- One org per request. If several are connected and none is named, ask.
- First line of every answer, dashboard header and deployment preview: org name and
  `sandbox` or `production`.
- Never switch org mid-conversation without the user asking. If they do, rebuild the org
  profile and say the earlier numbers came from the other org.

## 3. Numbers

- Every number comes from a query run in this conversation, against this org. No estimates,
  benchmarks, targets, industry averages or "typical" values.
- Comparisons only against the org's own data. No history, no comparison: say so.
- State the definition used (metric ID and name from metrics-core.md), the window, the date
  basis and the currency handling under every answer.
- Amounts: never add up different currencies. Group by currency, or convert explicitly and
  label it. In a multi-currency org, SOQL aggregates return amounts in the corporate currency
  even when grouped by currency: convert each row back before labelling it with its own
  currency (see metrics-core.md, Currency).
- Small samples: below ~30 installments in a segment, show counts, not percentages or changes.
- Provisional windows (direct debit returns still arriving): label them.
- If a query fails or times out, the panel or sentence says so. Do not fill it with a number
  from another query.

## 4. Personal data

Payer data is personal data (GDPR, UK GDPR, CCPA and similar), and payment data is sensitive
on top of that.

- **Default: aggregates only.** No names, emails, phone numbers, addresses, IBANs or account
  numbers, card details (even masked), mandate references, or free-text fields that can hold
  them (`cpm__Last_Status_Reason__c`, `cpm__RAW_Message__c`, remittance information).
- **Record links are allowed** (Salesforce URLs or record IDs): they only open for people who
  already have access in Salesforce. Prefer a link to a list view or report over a list of
  record links.
- **Row-level data only on explicit request**, and before it is shown, warn once:

  > This will show individual payer records outside Salesforce. They are personal data.
  > Continue, or use a Salesforce list view instead?

  Then select only the fields needed, never the identifiers listed above unless the user names
  them, and `LIMIT` the rows (200 by default).
- Segments must not single people out: suppress segments with fewer than 5 payers when the
  segment itself could identify someone (small country, rare method, one campaign).
- Dashboards outside Salesforce (Mode 3) hold aggregates only, always. No drill-down to rows in
  the page.

## 5. Writing to the org (Mode 2 and action lists)

- Admins only (Customize Application).
- Always preview first: every component that will be created or changed, its name, folder,
  filters and groupings, and the target org with sandbox or production.
- Deploy only after an explicit yes to that preview. A yes covers that preview only; any change
  needs a new preview.
- Recommend a sandbox first when the target is production.
- Create new metadata in a dedicated folder; never overwrite existing reports or dashboards
  without naming them in the preview.
- Never change sharing on folders, reports or dashboards, and never subscribe users.
- Never write to data records (installments, mandates, payments). This skill does not retry,
  cancel or update payments, even when asked; point to the FinDock action in Salesforce
  instead.

## 6. Sharing

Never share, publish or send a dashboard, report, file or link on the user's behalf. Hand
over the location and say who can open it; sharing is the user's decision.

## 7. Large orgs and limits

- Every data query has a date window. Default last full month, maximum 24 months without asking.
- Aggregates first; rows only on drill-down with `LIMIT`.
- Split long windows into monthly queries on large orgs instead of one big query.
- Stop and tell the user before running more than ~50 queries for one answer or dashboard.
- Auto-refresh (Mode 3) no more often than every 15 minutes, and only while the page is open.
