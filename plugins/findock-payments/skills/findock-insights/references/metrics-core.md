# Core metric catalog

One definition per metric, shared by all three modes. A chat answer, a Salesforce report and an
HTML dashboard that show "net success rate" must return the same number for the same window.
When a mode cannot reproduce a definition exactly (for example a Salesforce report cannot
express a ratio the way SOQL plus arithmetic can), say so in that output rather than quietly
changing the definition.

Object and field names below are FinDock Core (`cpm__`) API names, checked against the FinDock
docs and `sf sobject describe` on FinDock 3.1684 (January '27). Orgs add their own fields and
picklist values, so take the actual values from the org profile, not from this file.

## Contents

- [Shared conventions](#shared-conventions): grain, record types, status groups, date basis,
  currency, comparisons, large orgs
- Metrics
  - [M01 Collection success rate (net)](#m01-collection-success-rate-net)
  - [M02 First-attempt success rate (gross) and retry recovery](#m02-first-attempt-success-rate-gross-and-retry-recovery)
  - [M03 Failure reasons](#m03-failure-reasons)
  - [M04 Expected vs collected](#m04-expected-vs-collected)
  - [M05 Open amounts by age](#m05-open-amounts-by-age)
  - [M06 Payment method mix](#m06-payment-method-mix)
  - [M07 Mandates and payment profiles](#m07-mandates-and-payment-profiles)
  - [M08 Recurring base](#m08-recurring-base)
  - [M09 Reconciliation](#m09-reconciliation)
  - [M10 Refunds, reversals and chargebacks](#m10-refunds-reversals-and-chargebacks)
  - [M11 Fees and processing cost](#m11-fees-and-processing-cost)
  - [M12 Operational health](#m12-operational-health)
- [Segments](#segments): method, processor, target, country, channel
- [GAPS](#gaps): what the data model cannot support today

## Shared conventions

### Grain: the Installment

Every money movement in FinDock is linked to an Installment (`cpm__Installment__c`), whatever
the source (Standalone, NPSP, Nonprofit Cloud / Fundraising, Gift Aid). An installment is one
amount due; Payments (`cpm__Payment__c`) are the cash movements against it, including negative
payments for reversals and rejections. So:

- **Rates and counts use installments.** Counting payments double-counts every reversal (a
  reversed installment has a +amount and a -amount payment) and every partial payment.
- **Cash amounts use payments.** "How much came in" is the sum of `cpm__Payment__c.cpm__Amount__c`,
  which already nets out reversals and rejections.

Source objects (Opportunity / Payment in NPSP, Gift Transaction in Fundraising) mirror
installment status through status mapping. Do not compute metrics on them; their stages are
customised per org.

### Record types

Installment record types: `Receivable` (money in from a payer), `Payable` (money out:
disbursements, bank charges), `Gift Aid` (UK tax relief claimed from HMRC). Payer metrics use
**Receivable only**:

```sql
WHERE RecordType.DeveloperName = 'Receivable'
```

Gift Aid installments are not payer payments; report them only in a Gift Aid view (nonprofit
lens, UK). Payable installments appear in fees (M11) and refunds.

Check the developer names in the org profile; customers sometimes add record types.

### Status groups

`cpm__Installment__c.cpm__Status__c` values in FinDock Core, grouped for metrics:

| Group | Statuses | Meaning |
| --- | --- | --- |
| Open | New, Outstanding, Pending, Pending Processing, Partially paid, Pending recollection | Still expected; no final outcome |
| Success | Collected (Paid for Payable) | Received in full or more |
| Unsuccessful | Failed, Rejected, Reversed | Not collected, or collected and then taken back by the bank or PSP |
| Refunded | Refunded | Collected, then returned by the merchant on purpose |
| Cancelled | Cancelled | No payment expected any more; not an attempt |

- **Failed**: the processor refused or could not process it (card decline, PSP error, invalid
  data). Reason in `cpm__Last_Failure_Reason__c` / `cpm__Last_ReasonCode_Received__c`.
- **Rejected**: a direct debit rejected before settlement (pain.002 RJCT). The installment was
  Collected first, then a negative payment is added.
- **Reversed**: money came back after collection (SEPA R-transaction, Bacs ARUDD/DDIC,
  chargeback, failed credit transfer). Also a negative payment.

Any status in the org that is not in this table: report it as its own row and say it is not
classified. Never fold it into a group by guessing. FinDock status picklists are not restricted,
so the org profile reads values from the data as well as the picklist.

### Date basis

| Question type | Date field | Why |
| --- | --- | --- |
| Rates (success, failure, recovery) | `cpm__Installment__c.cpm__Due_Date__c` | Cohort of installments that were due in the window, so each one counts once |
| Cash received in a period | `cpm__Payment__c.cpm__Collection_Date__c` | When the money actually moved |
| Bank reconciliation | `cpm__Transaction__c.cpm__Date__c` (datetime) | Booking date from the bank file |
| Ops events | `CreatedDate` of Log, Inbound Report, Payment Schedule `cpm__Run_Date__c` | When it happened |

Pitfalls:

- `cpm__Due_Date__c` can be moved (for example on recollection); `cpm__Original_Due_Date__c`
  keeps the first date. Use Due Date by default and Original Due Date when the user asks "as
  originally scheduled".
- **Maturity lag.** Direct debits are marked Collected when the batch is processed; rejections
  and returns arrive days to weeks later. A success rate for a recent window will drop as
  returns come in. For windows that ended less than the scheme's return period ago, say the
  figure is provisional. Use the org's own history to show how much rates moved after the fact
  for older windows; do not quote scheme deadlines as facts about this org.

### Currency

FinDock orgs are often multi-currency (`CurrencyIsoCode` on every FinDock record).

1. Check `SELECT IsoCode, IsCorporate, ConversionRate FROM CurrencyType WHERE IsActive = true` in the profile.
   If the query fails, the org is single-currency: use the corporate currency from
   `Organization.DefaultCurrencyIsoCode`.
2. **Default: group by `CurrencyIsoCode`** and report each currency separately. Counts and rates
   can be combined across currencies; amounts cannot.
3. **Aggregates on amounts come back in the corporate currency.** In a multi-currency org, SOQL
   returns `SUM()`, `AVG()`, `MIN()` and `MAX()` of a currency field in the org's default
   currency, also when the query groups by `CurrencyIsoCode`. A row labelled GBP holds the GBP
   amounts converted to the corporate currency. To report each currency in its own currency:
   - multiply each row's aggregate by that currency's `ConversionRate` from `CurrencyType`
     (the corporate currency has rate 1). FinDock objects use the static rates, so this gives
     back the original amounts, apart from rounding; or
   - for a small set, query the rows without aggregating and add them up yourself.
   Check the method once per org: sum a handful of rows of one non-corporate currency both ways
   and compare. `convertCurrency()` cannot be applied to an aggregate.
4. Only when the user asks for one total, use the aggregate as SOQL returns it (corporate
   currency) or `convertCurrency()` on rows, **and say so**: "converted to EUR at the org's
   static rates". Static `CurrencyType` rates are current rates, not the rates on the payment
   date. If Advanced Currency Management is on (`DatedConversionRate` has rows), say that SOQL
   aggregates still use static rates for FinDock objects, and reports use dated rates only for
   opportunity-type objects, so the two can differ.
5. Never add amounts across currencies without conversion, and never label a converted amount
   with the record's own currency code.
6. In a single-currency org none of this applies: aggregates are already in the one currency.

### Comparisons

Only against the org's own data: previous period of equal length, same period last year, or
rolling 12 months. Before showing a comparison, check the earlier window has data
(`MIN(cpm__Due_Date__c)` from the profile). If the comparison window has fewer than ~30
installments in a segment, show the counts and do not show a percentage change.

### Large orgs

Orgs can hold millions of installments. Always:

- put a date window on every query (default: last full month; maximum without asking: 24
  months);
- check volume first: `SELECT COUNT() FROM cpm__Installment__c WHERE <window>`;
- group on indexed or low-cardinality fields; avoid grouping on free text;
- for windows over ~2 million rows, split into monthly queries and add up in the agent, rather
  than one query that may time out;
- fetch rows only on explicit drill-down, `LIMIT` 200, with the guardrails warning.

SOQL aggregate queries return at most 2,000 grouped rows; if a GROUP BY could exceed that
(for example by reason text), group by a coarser field first.

## Metrics

Each metric: definition, objects and fields, filters, formula, SOQL template, pitfalls.
`{start}` and `{end}` are SOQL date literals; `{receivable}` is
`RecordType.DeveloperName = 'Receivable'`.

### M01 Collection success rate (net)

**Definition.** Of the installments that were due in the window and reached a final outcome,
the share that ended up collected, after any retries or recollections on the same installment.

**Formula.** `Collected / (Collected + Failed + Rejected + Reversed)`, by count and by amount.
Open, Cancelled and Refunded installments are excluded from the denominator and reported
alongside (open count tells the user how complete the window is).

**Objects and fields.** `cpm__Installment__c`: `cpm__Status__c`, `cpm__Due_Date__c`,
`cpm__Amount__c`, `CurrencyIsoCode`, plus segment fields.

```sql
SELECT cpm__Status__c, cpm__Payment_Method__c, CurrencyIsoCode,
       COUNT(Id) n, SUM(cpm__Amount__c) amount
FROM cpm__Installment__c
WHERE {receivable} AND cpm__Due_Date__c >= {start} AND cpm__Due_Date__c <= {end}
GROUP BY cpm__Status__c, cpm__Payment_Method__c, CurrencyIsoCode
```

Compute groups and rates in the agent.

**Pitfalls.**
- Refunded is a merchant decision, not a collection failure: keep it out of both numerator and
  denominator and show it separately (M10).
- A window with many Open installments is not final; show the open share next to the rate.
- Card payments taken online usually create the installment only when the payer succeeds;
  failed checkout attempts often never become installments, so online card success rates look
  high. Say this when reporting one-time card payments.

### M02 First-attempt success rate (gross) and retry recovery

**Definition.**
- *First-attempt success*: installments collected without ever having been Failed, Rejected or
  Reversed.
- *Retry recovery*: of the installments that had at least one unsuccessful outcome, the share
  that was collected in the end.

**Fields.** Status counters on Installment, incremented on each status change:
`cpm__of_times_failed__c`, `cpm__of_times_rejected__c`, `cpm__of_times_reversed__c`.

**Formula.**
- first-attempt success = Collected with all three counters = 0 / final outcomes (as M01)
- recovery = Collected with any counter > 0 / installments with any counter > 0

```sql
SELECT cpm__Status__c, COUNT(Id) n, SUM(cpm__Amount__c) amount
FROM cpm__Installment__c
WHERE {receivable} AND cpm__Due_Date__c >= {start} AND cpm__Due_Date__c <= {end}
  AND (cpm__of_times_failed__c > 0 OR cpm__of_times_rejected__c > 0 OR cpm__of_times_reversed__c > 0)
GROUP BY cpm__Status__c
```

**Pitfalls.**
- This only sees retries that **reuse the same installment** (status set to Pending
  recollection and picked up by a later payment schedule). It does not see a recurring card
  payment that fails this month and succeeds next month on a new installment, and it does not
  see retries inside the PSP (for example automatic card retries) unless the PSP reports each
  attempt. See [GAPS](#gaps). Always state "retries on the same installment" in the output.
- Counters can be blank on migrated data; treat blank as unknown, not zero, and say how many.

### M03 Failure reasons

**Definition.** Unsuccessful installments in the window, grouped into common categories:
insufficient funds, mandate cancelled or invalid, account closed or invalid, technical or
processing, suspected fraud or disputed, other.

**Fields, in order of preference.**

| Outcome | Where the code lives |
| --- | --- |
| Failed (PSP, card) | `cpm__Installment__c.cpm__Last_ReasonCode_Received__c` (code), `cpm__Last_Failure_Reason__c` (text) |
| Rejected (pain.002) | `cpm__Installment__c.cpm__Last_ReasonCode_Received__c` |
| Reversed (bank file) | `cpm__Payment__c.cpm__Reversal_Reason_Code__c` on the negative payment, `cpm__Transaction__c.cpm__Reason_Code__c` |
| Reversed (Bacs ARUDD/DDIC, PSP notifications) | `cpm__Inbound_Report__c.cpm__Reason_Code__c` with `cpm__Report_Type__c` / `cpm__Report_SubType__c` |
| Any | `cpm__Last_Status_Reason__c` (long text, not groupable; drill-down only) |

```sql
SELECT cpm__Status__c, cpm__Payment_Processor__c, cpm__Last_ReasonCode_Received__c, COUNT(Id) n
FROM cpm__Installment__c
WHERE {receivable} AND cpm__Due_Date__c >= {start} AND cpm__Due_Date__c <= {end}
  AND cpm__Status__c IN ('Failed','Rejected','Reversed')
GROUP BY cpm__Status__c, cpm__Payment_Processor__c, cpm__Last_ReasonCode_Received__c
```

Map each (processor, scheme, code) to a category with `reason-codes.md`. A code that is not in
the mapping goes to "other" and is listed by its raw value, so the user can see it.

**Pitfalls.** Codes are processor-specific and not always populated (see [GAPS](#gaps)). Report
the share of unsuccessful installments with no code at all; if it is large, say that the
category split covers only part of the failures.

### M04 Expected vs collected

**Definition.** For installments due in the window: the amount expected, the amount collected
so far, and the gap, by currency.

**Formula.** expected = `SUM(cpm__Amount__c)` of installments due in the window, excluding
Cancelled. collected = expected minus `SUM(cpm__Amount_Open__c)` for the same set.

```sql
SELECT CurrencyIsoCode, cpm__Status__c, SUM(cpm__Amount__c) expected, SUM(cpm__Amount_Open__c) open, COUNT(Id) n
FROM cpm__Installment__c
WHERE {receivable} AND cpm__Due_Date__c >= {start} AND cpm__Due_Date__c <= {end}
  AND cpm__Status__c != 'Cancelled'
GROUP BY CurrencyIsoCode, cpm__Status__c
```

**Pitfalls.** `cpm__Amount_Open__c` can be negative on overpayment. Reversed installments get
Amount Open reset to Amount. This metric is about installments due in the window, not cash
received in the window; for cash, sum `cpm__Payment__c.cpm__Amount__c` by
`cpm__Collection_Date__c` and say which one you show.

### M05 Open amounts by age

**Definition.** Open receivable installments (Open status group) with a due date in the past,
bucketed by days overdue: 0-30, 31-60, 61-90, 91-180, over 180.

```sql
SELECT CurrencyIsoCode, cpm__Status__c, COUNT(Id) n, SUM(cpm__Amount_Open__c) open
FROM cpm__Installment__c
WHERE {receivable}
  AND cpm__Status__c IN ('New','Outstanding','Pending','Pending Processing','Partially paid','Pending recollection')
  AND cpm__Due_Date__c < TODAY AND cpm__Due_Date__c >= {bucket_start} AND cpm__Due_Date__c < {bucket_end}
GROUP BY CurrencyIsoCode, cpm__Status__c
```

One query per bucket. Also report Failed installments with no later collection as a separate
"failed, not recovered" line, because users often treat them as open debt.

**Pitfalls.** Pending and Pending Processing are "in flight", not overdue in the payer's sense;
show them as their own column. Source objects may write off amounts (NPSP writes off
opportunity payments when an installment fails); the installment stays Failed, so the
installment view and the NPSP view will differ. Say which one you show.

### M06 Payment method mix

**Definition.** Share of collected installments and collected amount by payment method (and
processor) in the window. Also new recurring sign-ups by method (M08).

```sql
SELECT cpm__Payment_Method__c, cpm__Payment_Processor__c, CurrencyIsoCode, COUNT(Id) n, SUM(cpm__Amount__c) amount
FROM cpm__Installment__c
WHERE {receivable} AND cpm__Status__c = 'Collected'
  AND cpm__Due_Date__c >= {start} AND cpm__Due_Date__c <= {end}
GROUP BY cpm__Payment_Method__c, cpm__Payment_Processor__c, CurrencyIsoCode
```

**Pitfalls.** Method names are picklist values per org (`CreditCard`, `SEPA Direct Debit`,
`Direct Debit`, ...); some orgs use generic `Direct Debit` with the processor telling the
scheme. Show method and processor together. Wallets (Apple Pay, Google Pay) are card
payments; the wallet is on the payment profile (`cpm__Wallet_Type__c`), so a wallet split needs
a group by `cpm__Payment_Profile__r.cpm__Wallet_Type__c`.

### M07 Mandates and payment profiles

**Definitions.**
- Active mandates: `cpm__Mandate__c` with `cpm__Active__c = true`, by `cpm__Payment_Processor__c`
  and `cpm__Status__c`.
- New mandates in window: `CreatedDate` in window. Mandates confirmed: `cpm__Status__c = 'Success'`.
- Mandates cancelled in window: `cpm__Status__c = 'Cancelled'` and `LastModifiedDate` in window
  (approximation, see [GAPS](#gaps)).
- Pending mandates older than N days: statuses starting with `Pending` and `CreatedDate` before
  the cut-off. A growing backlog signals a stuck registration flow.
- Payment profiles: active by record type (developer names such as `Credit_Card`, `IBAN`,
  `PayPal`, `Wallet`; check the profile); cards expiring in the next 1-3 months from `cpm__Expiration_Year__c` and
  `cpm__Expiration_Date__c` (month) where `cpm__Active__c = true`.

```sql
SELECT cpm__Payment_Processor__c, cpm__Status__c, cpm__Active__c, COUNT(Id) n
FROM cpm__Mandate__c
GROUP BY cpm__Payment_Processor__c, cpm__Status__c, cpm__Active__c
```

**Pitfalls.** Mandate status use is processor-specific (GoCardless sets SEPA and ACH mandates
active while still pending acceptance; Bacs and Autogiro not). Read status with the processor.
Mandate history (`cpm__Mandate_History__c`) may give exact cancellation dates; check whether it
is populated in the profile before relying on it.

### M08 Recurring base

The recurring object depends on the source, found in the org profile:

| Source | Object | Active filter | Amount and frequency |
| --- | --- | --- | --- |
| FinDock Standalone | `cpm__Recurring_Payment__c` | `cpm__Active__c = true` | `cpm__Amount__c`, `cpm__Frequency__c`, `cpm__Yearly_value__c` (formula, not groupable but summable) |
| NPSP | `npe03__Recurring_Donation__c` | enhanced RD: `npsp__Status__c = 'Active'` | `npe03__Amount__c`, `npsp__InstallmentFrequency__c`, `npe03__Installment_Period__c` |
| Fundraising (NPC) | `GiftCommitment` + `GiftCommitmentSchedule` | `Status = 'Active'` (also Paused, Failing, Lapsed, Closed) | `GiftCommitmentSchedule.TransactionAmount`, `TransactionPeriod`, `TransactionInterval` |

Verify NPSP field names with describe in the profile; NPSP legacy and enhanced recurring
donations differ.

**Metrics.** active count; annualised value (amount x periods per year, by currency); new in
window; ended in window; net change. For Fundraising, `Failing` and `Lapsed` counts are a direct
churn-risk signal.

**Pitfalls.** Annualising needs the frequency; `One-time` frequency on a recurring record is
data quality, list it apart. Never mix currencies.

### M09 Reconciliation

**Definitions.**
- *Bank line match rate*: `cpm__Transaction__c` booked in window, by `cpm__Status__c`. Matched
  = Matched, Manual Matched, Processed, Partially Matched. Unmatched = No Match, Guided Review,
  Manual, Failed, Batch Failed. In flight = New, Pending, Processing. Ignored and Duplicate are
  shown apart and excluded from the rate.
- *Unmatched amount*: sum of `cpm__Amount__c` for unmatched credit lines (`cpm__Type__c = 'Credit'`),
  by currency, plus age (days since `cpm__Date__c`).
- *Notifications and report lines*: `cpm__Inbound_Report__c` by `cpm__Status__c` and record
  type, in window by `CreatedDate`. Done = Processed, Matched. Needs attention = Manual, Guided
  Review, Error, Failed. In flight = New, Pending, Processing. Duplicate shown apart. The
  picklist is not restricted and values differ by version, so take the values from the data.
- *Guided Review backlog*: transactions and inbound reports currently in Guided Review or
  Manual, by age.

```sql
SELECT cpm__Status__c, cpm__Type__c, CurrencyIsoCode, COUNT(Id) n, SUM(cpm__Amount__c) amount
FROM cpm__Transaction__c
WHERE cpm__Date__c >= {start_datetime} AND cpm__Date__c <= {end_datetime}
GROUP BY cpm__Status__c, cpm__Type__c, CurrencyIsoCode
```

`cpm__Transaction_Set__c` carries per-file counters (`cpm__Nr_Of_Matched__c`,
`cpm__Nr_Of_No_Match__c`, `cpm__Nr_Of_Guided_Review__c`, ...) that are cheap to read on large
orgs; they are refreshed by a heartbeat, so they can lag.

**Pitfalls.** `cpm__Amount__c` on Transaction is the absolute amount; `cpm__Actual_Amount__c` is
the signed formula and is not groupable. Unmatched debit lines (money out) are often outgoing
payments or fees and not the user's concern; show credits first.

### M10 Refunds, reversals and chargebacks

**Definitions.**
- Refunds initiated from Salesforce: `cpm__Refund__c` by `cpm__Status__c` (New, Pending
  Processing, Completed, Failed) and `cpm__Refund_Reason__c`, `cpm__Refund_Date__c` in window.
- Refunds and reversals reported by processors: installments with status Refunded or Reversed,
  and negative payments: `cpm__Payment__c` with `cpm__Amount__c < 0`, by
  `cpm__Reason_for_Mutation__c` (Reversal, Chargeback) and `cpm__Collection_Date__c` in window.
- Chargeback rate (cards): chargeback payments in window / collected card installments in the
  same window. Say it is not cohort-matched (chargebacks arrive weeks after the payment).

**Pitfalls.** `cpm__Reason_for_Mutation__c` is not filled by every processor; when blank, a
negative payment is a "reversal or rejection, type unknown".

### M11 Fees and processing cost

FinDock does not store PSP fees per payment in Core. What is available:

- **Bank charges from statements**: when a camt.053 transaction has charge sub-elements,
  matching creates a Payable installment (status Paid) linked to
  `cpm__Transaction_Sub_Element__c`, with a negative payment. Sum those by month and currency.
- **Payer-covered fees**: if the org maps the cover fee to a field (Giving Pages / Payment
  Experiences setting "Store cover fee on Installment"; on Fundraising
  `fdff__DonorCoverAmount__c`), sum it. The org profile lists the mapped field, if any.
- **Processor-specific fee fields** from extension packages or custom fields: only if the
  profile finds them.

If none exist, say fees are not recorded in this org and stop. Never estimate fees from list
prices. See [GAPS](#gaps).

### M12 Operational health

**Checks**, all aggregate:

| Check | Query basis | Healthy means |
| --- | --- | --- |
| Payment schedules failed | `cpm__Payment_Schedule__c` with `cpm__Status__c = 'Failed'`, `cpm__Run_Date__c` in window, by `cpm__Payment_Processor__c` | none, or each one explained |
| Schedules stuck | Status in Processing, Pending Verification, Pending Approval with Run Date more than 2 days ago | none |
| Failed installments inside schedules | Installments Failed with `cpm__Payment_Schedule__c != null`, by schedule | small and explained |
| FinDock errors | `cpm__Log__c` with `cpm__Type__c = 'Error'`, by `cpm__Origin__c`, by day | no new spike against the org's own trailing average |
| Inbound processing errors | `cpm__Inbound_Report__c` with `cpm__Status__c = 'Error'`, by record type | none new |
| Bank files failed | `cpm__Transaction_Set__c` with `cpm__Status__c = 'Failed'`; `cpm__Transaction__c` with `Batch Failed` | none |
| Heartbeats | `cpm__Heartbeat__c` (custom setting): `cpm__Last_run_date__c` per heartbeat | each ran within its expected interval (daily for the default beats) |

**Pitfalls.** Logs can be deleted by the customer (docs recommend keeping 30 days or more);
say the earliest log date available. ProcessingHub process status lives in ProcessingHub
Manager, not in Salesforce objects the connector can read (see [GAPS](#gaps)).

## Segments

| Segment | Field | Notes |
| --- | --- | --- |
| Method | `cpm__Payment_Method__c` | Picklist, groupable |
| Processor | `cpm__Payment_Processor__c` | Picklist, groupable |
| Target (merchant or bank account) | `cpm__Target__c` | Picklist, groupable; useful for multi-entity orgs |
| Currency | `CurrencyIsoCode` | Always available |
| Source | `cpm__Source__c` | Standalone (`PaymentHub`), NPSP, Fundraising, Gift Aid |
| Payer country | `cpm__Contact__r.MailingCountry`, else `cpm__Account__r.BillingCountry` | Free text unless State and Country picklists are on: normalise (`UK`, `United Kingdom`, `GB`) and show the unmatched remainder |
| Bank country | On the Payment Profile, by record type (see [Bank country](#bank-country)) | Not on Installment: `cpm__IBAN_ISO_Country_Code__c` there is a formula and cannot be grouped |
| Channel | `cpm__Payment_Intent_Id__c != null` (created through the Payment API: online forms, PayLinks, Payment Experiences) vs `cpm__Recurring_Payment__c != null` or source recurring link (generated by a schedule) vs neither (manual, import, migration) | Proxy, say so. `cpm__Origin__c` is filled only by some channels |
| Campaign | `cpm__Originating_Campaign__c` | Lookup; group by `cpm__Originating_Campaign__r.Name` |

### Bank country

The payer's bank country lives on the Payment Profile linked to the installment
(`cpm__Payment_Profile__r`), and where depends on the profile record type:

| Profile record type | Bank country | How to group |
| --- | --- | --- |
| `BBAN` (non-IBAN accounts: US, CA, SE, NO, ...) | `cpm__Country_PL__c` (picklist that drives BBAN validation and layout) | `GROUP BY cpm__Payment_Profile__r.cpm__Country_PL__c` |
| `IBAN` | First two letters of `cpm__IBAN__c` | SOQL cannot take a substring: run one aggregate per country with `cpm__Payment_Profile__r.cpm__IBAN__c LIKE 'NL%'`, for the countries in the org's currencies and SEPA reach, plus a remainder query with `NOT LIKE` for all of them |
| Bacs / Stripe `Bank_Account` (UK) | GB by definition | Count by record type |
| Legacy Nordic `Bank_Account` | Usually SE or NO; check `cpm__Country_PL__c`, else processor | By processor |
| `Credit_Card`, `Wallet`, `PayPal`, `Gift_Card` | No bank country. `cpm__Country_PL__c` on a card is the payer's country (used by Authorize.net fraud checks), not the issuer's | Report cards apart; do not mix with bank country |

`cpm__Country__c` (text) on the profile is the payer address country, filled mainly for
non-EEA SEPA debtors. Do not use it as bank country.

```sql
SELECT cpm__Payment_Profile__r.RecordType.DeveloperName rt, cpm__Payment_Profile__r.cpm__Country_PL__c bank_country,
       cpm__Status__c, COUNT(Id) n
FROM cpm__Installment__c
WHERE {receivable} AND cpm__Due_Date__c >= {start} AND cpm__Due_Date__c <= {end}
  AND cpm__Payment_Profile__c != null
GROUP BY cpm__Payment_Profile__r.RecordType.DeveloperName, cpm__Payment_Profile__r.cpm__Country_PL__c, cpm__Status__c
```

The IBAN prefix filter reads the IBAN inside Salesforce only; nothing but counts leaves the
org. On very large orgs these `LIKE` filters are not selective, so keep the date window tight
and run them per month. Report installments without a payment profile as "no bank details".
`cpm__Country_PL__c` values differ per org (the picklist is extended per country in use), so
take them from the data.

## GAPS

What the data model cannot support today. The skill says so in its answer instead of
approximating silently. Nothing is shipped in the FinDock package for this skill, so every
workaround below lives in the skill itself (queries, or unmanaged metadata an admin approves in
Mode 2). The gaps are still useful input for the FinDock roadmap.

| # | Gap | Effect on metrics | Current workaround in this skill |
| --- | --- | --- | --- |
| G1 | No link from a retry to the original attempt across installments. A recurring card payment that fails and is then paid on next month's installment, or a new installment created to re-collect, is not tied to the failed one. `cpm__Relates_To__c` (Installment to Installment lookup) exists but was empty in every org checked; its intended use needs confirming with Product. | M02 only covers recollection on the same installment | State the scope on every M02 output |
| G2 | PSP-internal retries (for example automatic card retries) are not stored as separate attempts | Gross success for cards is not measurable | Report net only for PSP card methods |
| G3 | Reason codes are not normalised across processors. Codes land in different fields (installment, payment, transaction, inbound report), some processors send text only, and many unsuccessful installments have no code | M03 categories cover part of failures | `reason-codes.md` mapping plus an explicit "no code" share |
| G4 | No stored first-attempt outcome. Status counters say how often a status was reached, not in which order | First-attempt rate relies on counters being complete; migrated data breaks it | Show blank-counter count |
| G5 | No PSP fee per payment in Core | M11 limited to bank charges, cover fees and custom fields | Say fees are not recorded |
| G6 | Failed online checkout attempts usually never become installments | Online success rates look better than reality | Caveat on one-time card rates |
| G7 | No single groupable bank country field. Installment country fields are formulas; on Payment Profile the country sits in a different place per record type, and IBAN profiles have none | Bank country needs one query per record type, and IBAN countries one prefix filter per country | [Bank country](#bank-country) recipe; payer country from Contact/Account as an alternative |
| G8 | No reliable channel field (`cpm__Origin__c` is mostly blank) | Channel split is a proxy | Payment Intent Id / recurring link proxy |
| G9 | No mandate cancellation date on Mandate (only status and LastModifiedDate) | Cancellations per period are approximate | Use Mandate History if populated |
| G10 | ProcessingHub process and data-load status is not in Salesforce objects | Ops health misses ProcessingHub failures | Point the admin to ProcessingHub Manager |
| G11 | Dated exchange rates do not apply to SOQL aggregates on FinDock objects | Converted totals use today's rates | Group by currency by default; label conversions |
