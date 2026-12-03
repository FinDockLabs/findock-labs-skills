# Dashboard packs

Two packs, chosen in the [dashboard intake](../SKILL.md#dashboard-intake). Each pack is one
fixed layout used in both Mode 2 (Salesforce) and Mode 3 (outside Salesforce), so a panel means
the same thing everywhere. Adapt a pack to the org profile: leave out panels for objects the
org does not use or the user cannot read, and say which were left out.

Contents:

- [Pack A: Operational health](#pack-a-operational-health)
- [Pack B: Payment insights](#pack-b-payment-insights)
- [Building in Salesforce (Mode 2)](#building-in-salesforce-mode-2)
- [Building outside Salesforce (Mode 3)](#building-outside-salesforce-mode-3)

## Pack A: Operational health

For admins and payment operations: what failed or is stuck and needs action. Based on the
FinDock Labs health check repos
([findock-healthcheck-npsp](https://github.com/FinDockLabs/findock-healthcheck-npsp),
[findock-healthcheck-fundraising](https://github.com/FinDockLabs/findock-healthcheck-fundraising))
and usage reports ([findock-usage-reports](https://github.com/FinDockLabs/findock-usage-reports)),
extended with logs and heartbeats.

Every count has a threshold of zero: anything above zero is work. The layout follows the
[approved Operations design](https://claude.ai/artifact/QUNK7apjvKG48DTPEgckEz), top to bottom:

| # | Section | Content | Source |
| --- | --- | --- | --- |
| A0 | Header | "FinDock Insights" label, title, a pill with the org name and sandbox or production, a pill that says whether the data is real or sample. Filter chips: Created (default All time), Processor (default All). On the right: when the data was checked and the refresh interval | Org profile |
| A1 | Finding | One sentence in plain words: did collection jobs run, how many background jobs stopped, how many items wait, how old the oldest is | Derived |
| A2 | Status cards (4) | Background jobs: "12 of 14" running, with the ones that stopped named. Processor connections: connected count and when last checked. Error logs, 30 days: count, pattern ("steady, 8 a day"), main origin. Waiting for action: total of the needs-action table, number of issue types, age of the oldest item | A12, A13, A10, A3 |
| A3 | Needs action | One table, grouped into Collection runs, Processor messages, Mandates, Messages, Matching, Data hygiene, in that order. Columns: Issue (with the split in brackets, e.g. "52 Bacs, 1 Swish"), Count, Oldest, Why it matters, Open in Salesforce (list view link). A pill above it gives the oldest open item | Checks below |
| A4 | Error logs per day | Stacked columns by origin, one per day for the last 30 days, today in gray because it is still running. Legend with totals per origin. One sentence that names the pattern | A10 |
| A5 | Background jobs | Heartbeats that are not running first (last run, status), the ones that ran today folded away, and a note on what a stopped beat means | A12 |
| A6 | Inbound reports | Last two full weeks by week created: Matched, Manual, Failed. Below: all-time counts still open | A5 |
| A7 | Definitions and data | Closed section: Waiting for action, Oldest, Not running, zero as the only threshold, where the data comes from and that links open under the viewer's own access | |

Checks behind the needs-action table (A3):

| Check | Object | Filter | Why it matters |
| --- | --- | --- | --- |
| Failed payment schedules | `cpm__Payment_Schedule__c` | `cpm__Status__c` = Failed | A collection run did not go out: payers are not charged |
| Payment schedules not finished | `cpm__Payment_Schedule__c` | `cpm__Status__c` not in (Scheduled, Done, Failed) | Runs started but not sent or not completed |
| Installments stuck in an unfinished run | `cpm__Installment__c` with lookup `cpm__Payment_Schedule__c` | Schedule set, installment status not Collected, schedule status not Generated | Collected status never set |
| Mandate schedule with a past run date | `cpm__Mandate_Schedule__c` | (status not Done and not Scheduled) or (status Scheduled and run date before today) | Registrations not sent to the processor |
| Mandates waiting for registration | `cpm__Mandate__c` | Status pending registration, by processor | These payers cannot be collected yet |
| Failed mandates | `cpm__Mandate__c` | `cpm__Status__c` = Failed, by processor | Payer cannot be collected until fixed |
| Failed, pending and guided-review inbound reports | `cpm__Inbound_Report__c` | One row per status: Error or Failed, Pending or Processing, guided review | Processor messages not applied to payments |
| Failed and stuck messages | `cpm__Message__c` | Failed by direction; inbound still Scheduled or Queued | Messages to or from processors not delivered |
| Bank statements not processed | `cpm__Transaction_Set__c` | Status in (New, Processing, Failed) | Statement lines not reconciled |
| Failed and unmatched bank lines | `cpm__Transaction__c` | Status in (No Match, Pending, Processing, Failed) | Money received but not linked to a payment |
| Installments without a donation record | `cpm__Installment__c`, Receivable | NPSP: `npsp4hub__Opportunity__c` empty and source PaymentHub-for-NPSP. Fundraising: `fdff__GiftTransaction__c` empty and source FinDock-for-Fundraising | Missing from CRM and fundraising reports |

Other sources: A10 error logs are `cpm__Log__c` with `cpm__Type__c` = Error, last 30 days, by day
and `cpm__Origin__c`. A12 heartbeats are `cpm__Heartbeat__c` (custom setting), not running
when `cpm__Last_run_date__c` is older than 2 days or empty. A13 processor connections are the
WebHub and ProcessingHub connection heartbeats. Usage (payments by month, method and processor
against contract) is added only when the user asks.

Status values in these filters come from the Labs repos and the docs. FinDock picklists are not
restricted, so check the values in the org's data first (org profile step 6) and add any extra
failure-like values the org uses. Leave out a row whose count is zero only if the user asks;
by default a zero row stays, so the reader sees it was checked.

Oldest is the age of the oldest record in the row, from its created date. Never hide old
failures by default: a failed schedule from three years ago is still a problem. The Created
filter (All time, last week, last month) is for the reader to narrow down, not a default.

Detail: in Salesforce, the needs-action reports are tables an admin can click through; that is
fine inside Salesforce because sharing applies to each viewer. Outside Salesforce, show counts
only (guardrails: aggregates by default).

## Pack B: Payment insights

For finance, fundraising and collections: how payments perform. Metric definitions are in
[metrics-core.md](metrics-core.md); the lens sets vocabulary and order. The layout follows the
[approved Payments design](https://claude.ai/artifact/QUNK7apjvKG48DTPEgckEz), top to bottom
(nonprofit lens):

| # | Section | Content | Metric |
| --- | --- | --- | --- |
| B0 | Header | "FinDock Insights" label, title, org and sandbox or production pill, real or sample data pill. Filter chips: Date range (default last 12 months), By (Month), Compare (previous period), Currency (the org's most used), Method (All). On the right: data as of | Org profile |
| B1 | Finding | One sentence: the net success rate and its change, the main reason payments fail, and how much retries recovered | M01, M03, M02 |
| B2 | This month | A light strip with three blocks. Collected this month: amount collected of amount due, with a progress bar and how far into the month we are. Next collection run: date, method, installment count and amount. Past due: amount, installment count, amount over 180 days | M04, M12, M05 |
| B3 | Six number cards | Net success rate, Collected (amount), Unsuccessful payments, Recovered by retry, Refunds and reversals, Active recurring donors. Each card: value, change against the previous period in words ("up 1.1 pts", "down 12.1%"), the previous value, a 12-month sparkline, when updated, a "More details" link | M01, M04, M01, M02, M10, M08 |
| B4 | Net success rate by due month | Line by due month with the previous period's rate as a dashed reference line and a label on every point. Months still settling get hollow points. Below the line, per month: collected, unsuccessful, still open. Toggle Rate, Counts, Amounts. One sentence on how many payments are still in progress | M01 |
| B5 | Why payments were unsuccessful | Reason categories in plain words, each with a pill (Retryable or Needs donor), the next action, a bar, count and share. "No reason code" is its own row. Link to the raw codes | M03 |
| B6 | Open amounts by age | Six buckets: not yet due, 1 to 30, 31 to 60, 61 to 90, 91 to 180, over 180 days. Each with amount and count, one currency at a time, others listed apart and never summed. Link to the past-due list | M05 |
| B7 | Payment methods | Table: method (with processor under it), collected, unsuccessful, success rate, amount, share of amount, sorted by amount collected. One sentence naming the method with the lowest rate and its change | M06, M01 |
| B8 | Recurring donors | Active now and a year ago, new and lapsed in the period, lapsed as a share of the base, and new against lapsed per month | M08 |
| B9 | To follow up | Counts with a link each: failed in the last 30 days and not retried, mandates waiting for registration over 7 days, cards that expire in the next 30 days (only when the org's payment profiles hold an expiry date; check with describe). Counts only: the lists open in Salesforce under the viewer's access | M01, M07 |
| B10 | Definitions and data | Closed section: net success rate, recovered by retry, past due, currencies, comparison, where the data comes from | |

Window: last 12 full months by due date, compared with the 12 months before when that history
exists. Status colors are for status only (collected, unsuccessful, still open), never for a
target: there are no targets or benchmarks.

Other lenses keep B0 to B7 and replace B8 with their own recurring object (policies,
memberships, subscriptions) and the follow-up items in B9. Lens files will set the vocabulary.

Worked examples built from a demo org, as Dashboard (Data type) artifacts:
[Payments](https://claude.ai/artifact/2cdWHjdYJ6vcU9hZXTHrkv) and
[Operations](https://claude.ai/artifact/Ey2AfU4gQtAqQXhrUqeSNY).

## Building in Salesforce (Mode 2)

Salesforce dashboards cannot match the designs exactly. Keep the order of the sections and map
each one to the nearest component:

| Design section | Salesforce component |
| --- | --- |
| A0, B0 header | Dashboard title and description: name the pack and say that it runs as the viewer. Filters are dashboard filters where the report types allow them |
| A1, B1 finding | Not possible: a dashboard has no text component that updates. Leave it out and say so in the handover |
| B2 this month | Three metric tiles: due this month, collected this month (collected installments due this month, by count, so the two read as "5 of 67"), past due. Count by due date: Last Paid Date is often empty |
| B3 cards | Seven small line charts, one report each grouped by due month over the last 12 months: first row collected payments (count), net success rate, collected amount, unsuccessful (3 of 12 columns each); second row recovered by retry, refunds, payments due (4 columns each), 5 rows high. This is the nearest Salesforce gets to a sparkline: no headline number and no change against the previous period, so the footer says the latest months can still change. Replace a card with no report type (Active recurring donors on NPC) with Payments due, all statuses |
| A2 cards | Metric tiles, one report each. No change against the previous period and no sparkline: say so in the footer instead of faking it |
| B4 success by month | Line chart (8 of 12 columns) with a table of the same report next to it (4 columns) |
| B6 open by age | One column chart, full width: amount open by a numeric bucket field on a formula field for days past due (`TODAY() - cpm__Due_Date__c`, blanks as blank). Buckets: not yet due (0 or less), 1 to 30, 31 to 60, 61 to 90, 91 to 180, over 180. Installments without a due date show as their own bar, never as not yet due. The field and a permission set that grants read on it are part of the preview; the chart is empty for anyone without the permission set |
| B5 reasons | Bar chart by reason code. Plain-language categories need a formula field or bucket field: offer it in the preview |
| B9 follow up | Leave out on the Salesforce dashboard: single counts next to the reasons chart add little. The reasons chart takes the full width. Mention the follow-up counts in the handover or in Mode 3 |
| B7 methods | Table, full width |
| B8 recurring | Only when the recurring object has a report type (not NPC gift commitments) |
| A3 needs action | Metric tile per area, then one table per area with at most two groupings: status and year created, or status and the split the design shows (processor, direction) |
| A4 error logs | Stacked column chart by day and origin |
| A5 heartbeats | Not reportable (custom setting): the error log chart's footer says where to check them |
| A6 inbound | Stacked column chart by week and status |

Metric, gauge and table components need indicator colors: use one neutral color for all three
bands, so no tile reads as a target.

Lessons from the Labs repos and from deploying the examples:

- **A new field needs field-level security before a report can use it.** A deployed formula field is invisible to everyone, admins included, until a permission set or profile grants read. Reports that group on it then return NO_DATA without an error. Deploy a permission set with the field, ask before assigning it, and check the component after the refresh.

- **Use the standard report types for FinDock objects** (`CustomEntity$cpm__Installment__c`,
  `CustomEntity$cpm__Mandate__c@cpm__Mandate__c.cpm__Mandate_Schedule__c` for a lookup,
  `CustomEntityCustomEntity$cpm__Transaction_Set__c$cpm__Transaction__c` for master-detail).
  They need no report type metadata. Create a custom report type only when a pack needs
  fields the standard one cannot reach.
- Column names differ by report type: standard ones use `cpm__Installment__c.cpm__Status__c`,
  `CUST_RECORDTYPE`, `CUST_CREATED_DATE`, `CUST_CURRENCY_ISO_CODE`,
  `FK_$cpm__Payment_Schedule__c.cpm__Status__c` for a lookup's fields; custom report types use
  `cpm__Installment__c$cpm__Status__c`. When unsure, read the column names from
  `/services/data/vXX.X/analytics/reportTypes/CustomEntity$cpm__Installment__c` (the report
  type's `categories[].columns` keys).
- Record type filter values carry the namespace: `cpm__Installment__c.cpm__Receivable`.
- `timeFrameFilter` intervals do not include "last 12 months". Use a criteria filter with
  `LAST_N_MONTHS:12` instead.
- Dashboard chart components need `chartAxisRange`, `sortBy` and explicit `groupingColumn`
  values when `autoselectColumnsFromReport` is false.
- Use the Lightning grid (`isGridLayout` true, `dashboardGridLayout` with 12 columns), not
  `leftSection`/`rightSection`: the classic layout leaves an empty middle column.
- Report averages count empty values as zero. A net success rate built as `AVG` of a 1/0/empty
  row formula is wrong unless the report filters to settled statuses only (collected, failed,
  rejected, reversed). Check the rate against the SOQL result before handing it over.
- Report names are at most 40 characters and descriptions at most 255; a dry-run catches both.
- Tables are `FlexTable` components with `autoselectColumnsFromReport` true, a
  `flexComponentProperties` block listing each grouping and aggregate column, and a
  `flexTableSortInfo`. They take no `sortBy`, `maxValuesDisplayed`, `chartSummary` or
  `groupingColumn`.
- **A table takes at most two groupings, and so does its report.** The deploy accepts three, but
  the refresh then fails with an unknown error and every table on the dashboard stays empty
  ("To view this table, refresh the dashboard"), while tiles and charts still work. If tables
  stay empty, read each component's `componentDataStatus` and `refreshDate` from
  `/analytics/dashboards/{id}` and the refresh response itself before changing anything else.
- Developer Edition allows 3 dashboards that run as the logged-in user, and deleted ones count
  until the recycle bin is emptied. Check before adding a dashboard to such an org.
- Created dates cannot be summarized (no `Minimum` on `CreatedDate`), so a report cannot show
  the oldest record's age. Group by year created instead: the table then shows how old the
  backlog is.
- Report filters cannot express "days past due" buckets with one bucket field. Build one small
  report per bucket with relative date filters (`N_DAYS_AGO:30`, `N_DAYS_AGO:60`, and so on)
  and show them as a row of metric tiles.
- NPC gift commitments have no standard report type; leave the recurring-donations panel to
  Mode 3 unless the admin adds a custom report type.
- `sf project deploy validate` on production runs Apex tests and fails on low org coverage even
  for reports. Use `sf project deploy start --dry-run --test-level NoTestRun` for the preview
  check, then the same command without `--dry-run` once approved.
- On multi-currency orgs, Salesforce converts amount subtotals and grand totals to the
  corporate currency (or the viewer's currency) at the static rate. Group amount reports by
  `CUST_CURRENCY_ISO_CODE` and say in the report description that totals are converted, or
  chart counts instead of amounts.
- `dashboardType` is `LoggedInUser`, so each viewer sees only what their sharing allows. The
  usage dashboard in Labs runs as a specified user; do not copy that, it shows one user's data
  to everyone.
- Folders get no sharing. Put everything in one report folder and one dashboard folder, named
  after the pack ("FinDock Health Check", "FinDock Insights").
- Validate with `sf project deploy start --dry-run --test-level NoTestRun`: a plain validate in
  a production or Developer Edition org runs all Apex tests and fails on the org's own coverage,
  although this metadata has no Apex.
- Before creating anything, check whether the Labs health check is already installed (report
  folder `FinDockHealthCheck`). If it is, offer to extend it instead of building a second one.

## Building outside Salesforce (Mode 3)

- Build every section of the pack in the order of its table, A0 to A7 or B0 to B10, with the
  same section titles and column names, so pages look the same from org to org. Leave out a
  section only when the org lacks its object or the user cannot read it, and say which. Show an
  empty state in words when a section has no data, never an empty chart.
- Style: the FinDock design system (ground #F4F5F8, white cards with 24px corners, text
  #1B2A5B, muted #3A4A6B, IBM Plex Sans, uppercase small labels, light blue table headers).
  Red and green mark status only: failed or not running in red, collected or running in green.
- Every number card states what it is compared with in words, never only an arrow or a color.
- The finding sentence is written from the numbers on the page after the queries run, never
  before.
- Aggregates only. The needs-action table (A3) shows counts and ages, with a link to the
  matching Salesforce list view when one exists.
- Pack A suits a live page more than Pack B: offer auto-refresh for it first.
- A5 (background jobs) and the jobs card in A2 exist only here, because heartbeats are a
  custom setting: queryable but not reportable.
- For a Claude dashboard (the format chosen in the intake), build on the Dashboard (Data)
  type: each aggregate query is one dataset (its SOQL shown in Sources), and every derived
  figure (rates, ages, per-currency lists) is a calculation on those datasets, so readers can
  trace each number. Use a live Salesforce connector when the reader's org is on one; otherwise
  attach the aggregate results as files dated to the run, and say that they are a snapshot.
  Wear the FinDock design system through the dashboard's look, not colors typed into the page.
- For a Claude artifact, write one page that follows the approved design closely, with the
  numbers of this run in it and the date they were retrieved in the header. It does not
  refresh: say so in the handover and offer a Claude dashboard if the user wants it live.
