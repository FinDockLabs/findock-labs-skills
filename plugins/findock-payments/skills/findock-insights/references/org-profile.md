# Org profile: what to detect and how

Build this once per conversation, before the first metric. It is a few metadata calls and
small aggregate queries, cheap even on very large orgs because every data query is grouped and
windowed. Keep the result in working memory and reuse it; rebuild only if the user switches
org (which they must ask for explicitly).

Every query runs as the user. A query that fails with "insufficient access", "sObject type is
not supported" or "No such column" is a finding, not an error to work around: record it under
**Not readable** and carry on.

## The profile

Fill in this structure and show the user a short summary (five lines at most) the first time.

```yaml
org:        { name, id, sandbox: true|false, edition }
findock:    { core_version: "3.1684", extensions: [npsp4hub 1.213, fdff 1.103, gaid ..., ...] }
user:       { is_admin: true|false, readable: [...objects], not_readable: [...objects/fields] }
source:     standalone | npsp | fundraising   # can be more than one
recurring_object: cpm__Recurring_Payment__c | npe03__Recurring_Donation__c | GiftCommitment
currencies: { multi: true|false, corporate: EUR, active: [EUR, GBP, ...], dated_rates: true|false }
record_types: { installment: [Receivable, Payable, Gift Aid], ... }
statuses:   { installment: [...], unclassified: [...] }   # values not in metrics-core status groups
processors: [ { processor, methods: [...], installments_12m, first_seen, last_seen } ]
targets:    [ ... ]
history:    { earliest_due_date, months_with_data, volume_last_12m, size_class: small|large|very_large }
custom_fields: { installment: [...], payment: [...], recurring: [...] }   # API name, label, type
cover_fee_field: null | <API name>
lens_signals: [ ... ]   # see SKILL.md Step 3
```

## 1. Org and user

```sql
SELECT Id, Name, IsSandbox, OrganizationType FROM Organization
```

Do not select `DefaultCurrencyIsoCode` here: it exists only on single-currency orgs and the
query fails on multi-currency ones (see step 5).

Admin check (needed only for Mode 2): read the user's profile and permission sets for
`PermissionsCustomizeApplication` and `PermissionsModifyAllData`.

## 2. FinDock packages and versions

```sql
SELECT NamespacePrefix, MajorVersion, MinorVersion FROM Publisher
WHERE NamespacePrefix IN ('cpm','npsp4hub','fdff','gaid','paybacs','phstr','moph','buck','vff','gcf','proh')
```

`cpm` is FinDock Core. If `cpm` is missing, this is not a FinDock org: say so and stop. Report
extension packages by name (FinDock for NPSP, FinDock for Fundraising, Gift Aid, Bacs, Stripe,
Mollie, ...). If `Publisher` is not readable, fall back to describing `cpm__Installment__c`: its
existence proves Core is installed; the version stays unknown.

The FinDock release name (for example "January '27") is useful when citing docs; the Core
version number is enough to compare with release notes.

## 3. Source

FinDock runs on one or more sources. Detect from installed packages and from data:

```sql
SELECT cpm__Source__c, COUNT(Id) n FROM cpm__Installment__c
WHERE cpm__Due_Date__c = LAST_N_MONTHS:12 GROUP BY cpm__Source__c
```

| `cpm__Source__c` value | Source | Recurring object | Link from Installment |
| --- | --- | --- | --- |
| `PaymentHub` | FinDock Standalone | `cpm__Recurring_Payment__c` | `cpm__Recurring_Payment__c` |
| `PaymentHub-for-NPSP` | NPSP | `npe03__Recurring_Donation__c` | `npsp4hub__Opportunity__c` → `npe03__Recurring_Donation__c` |
| `FinDock-for-Fundraising` | Nonprofit Cloud / Fundraising | `GiftCommitment`, `GiftCommitmentSchedule` | `fdff__GiftTransaction__c` → `GiftCommitmentId` |
| `GiftAid-Source` | UK Gift Aid claims | n/a | Gift Aid record type, exclude from payer metrics |

Other values (custom sources, Converse, invoice integrations): record them as-is, they are lens
signals (Step 3 in SKILL.md).

## 4. Processors, methods, targets

Take these from **data**, not from setup: setup lists what is configured, data shows what is
used. FinDock's Payment Method and Source settings are custom settings and differ per package
version.

```sql
SELECT cpm__Payment_Processor__c, cpm__Payment_Method__c, COUNT(Id) n,
       MIN(cpm__Due_Date__c) first_due, MAX(cpm__Due_Date__c) last_due
FROM cpm__Installment__c
WHERE RecordType.DeveloperName = 'Receivable' AND cpm__Due_Date__c = LAST_N_MONTHS:12
GROUP BY cpm__Payment_Processor__c, cpm__Payment_Method__c
```

and the same with `cpm__Target__c`. A processor configured but with no installments in 12
months is listed as "configured, unused" only if the user asks about it.

## 5. Currencies

```sql
SELECT IsoCode, IsCorporate, ConversionRate FROM CurrencyType WHERE IsActive = true
```

Fails on single-currency orgs: then run `SELECT DefaultCurrencyIsoCode FROM Organization`.
Then:

```sql
SELECT CurrencyIsoCode, COUNT(Id) n FROM cpm__Installment__c
WHERE cpm__Due_Date__c = LAST_N_MONTHS:12 GROUP BY CurrencyIsoCode
```

Dated rates: `SELECT COUNT() FROM DatedConversionRate` (fails or returns 0 when Advanced
Currency Management is off). See [Currency](metrics-core.md#currency).

Keep each currency's `ConversionRate` in the profile: per-currency amounts from aggregate
queries are in the corporate currency and are converted back with it.

## 6. Schema: record types, statuses, custom fields

Describe these objects (the connector's describe operation or `sf sobject describe`):
`cpm__Installment__c`, `cpm__Payment__c`, `cpm__Payment_Profile__c`, `cpm__Mandate__c`, the
recurring object from step 3, `cpm__Transaction__c`, `cpm__Inbound_Report__c`. From each keep:

- record type developer names;
- status values from **both** the picklist and the data. FinDock status picklists are not
  restricted, so records can hold values the picklist does not list (seen: Inbound Report
  `Matched`). Run `SELECT cpm__Status__c, COUNT(Id) FROM <object> WHERE <12-month window>
  GROUP BY cpm__Status__c` for Installment, Transaction and Inbound Report. Values not in the
  status groups of [metrics-core.md](metrics-core.md#status-groups) go to
  `statuses.unclassified`;
- custom fields **without** a FinDock namespace (no `cpm__`, `npsp4hub__`, `fdff__`, `gaid__`,
  ... prefix): API name, label, type. These are where org-specific segments live (product,
  policy type, membership tier, entity, region). Mention them when they look like segments; do
  not use them in a metric without telling the user;
- which fields the user cannot see (describe omits fields hidden by FLS). If a field a metric
  needs is missing, the metric is unavailable for this user; say which field.

Cover fee: look for a currency field whose name or label contains `cover` or `fee` on
Installment or the recurring object, and `fdff__DonorCoverAmount__c`. Record it as a candidate;
confirm with the user before using it for M11.

## 7. History and size

```sql
SELECT COUNT(Id) n, MIN(cpm__Due_Date__c) earliest, MAX(cpm__Due_Date__c) latest
FROM cpm__Installment__c WHERE RecordType.DeveloperName = 'Receivable'
```

On very large orgs this count can be slow; if it times out, run it for the last 12 months only
and set `size_class: very_large`.

| size_class | Installments in last 12 months | Behaviour |
| --- | --- | --- |
| small | under 100k | Normal windows |
| large | 100k to 2M | Monthly windows for anything over 3 months |
| very_large | over 2M | Monthly windows always; no unwindowed queries; warn before 24-month trends |

`months_with_data` decides which comparisons are possible: no previous-period comparison if
there is no data in that period, no year-over-year with less than 13 months of history. Say so
in the answer, do not guess.

## 8. Access summary

List every object the profile could not read, and every metric in
[metrics-core.md](metrics-core.md) that is therefore unavailable. Typical end-user cases:
Installment readable but Transaction (bank lines) and Log not, so M09 and M12 are unavailable.
This is expected; report it once, plainly, without suggesting the user get more access unless
they ask how.

## Example summary shown to the user

```
Org: Example Foundation (production) · FinDock Core 3.1684 with FinDock for NPSP
Source: NPSP · Processors used (12 months): PaymentHub-SEPA, PaymentHub-Stripe, PaymentHub-PayPal
Currencies: EUR (corporate), GBP · History: Jan 2021 to now, about 1.2M installments a year (large)
Lens: nonprofit
Not readable for you: bank statement lines (Transaction), FinDock logs. Reconciliation and ops health are unavailable.
```
