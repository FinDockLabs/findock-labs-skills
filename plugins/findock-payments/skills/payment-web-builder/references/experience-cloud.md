# Pattern 6 — Experience Cloud (FinDock Payment Experiences)

Use this when the deployment target from intake Question 1 is **Salesforce Experience Cloud**.

> **Status**: FinDock Payment Experiences is in a **closed pilot** at time of writing. Tell the
> user to contact FinDock Support to participate. Always verify current component names,
> permission sets, and availability against the docs MCP (`https://docs.findock.com/mcp`) and
> the FinDockLabs templates repo before finalizing — pilot details change.

FinDock Payment Experiences lets you build payment pages natively in Salesforce with full
control of the UX, using managed building blocks instead of hand-rolling the whole flow. There
are two implementation routes (this maps to the intake sub-questions):

## Route A — FinDock out-of-the-box LWC components

FinDock provides **managed Lightning Web Components** that work both as Flow screen components
**and** as custom-element tags you embed directly in your own LWC:

- **FinDock Payment Method Selector** (managed LWC, tag `cpm-payment-method-selector`): visual
  configuration of payment methods, processors, target merchant accounts, and parameters. When
  shown to the payer it renders the enabled methods (and any configured parameters) for
  selection. Familiar to anyone who has used Giving Pages payment method configuration.
  In a custom LWC it takes a `payment-method-config` property (the method array) and emits a
  `paymentmethodchanged` event whose `detail` is the payer's selection (`name`, `processor`,
  `target`, parameters). Config shape, props, and events are documented in
  `references/payment-method-selector-config.md`.
- **FinDock Pay Button** (managed LWC, tag `cpm-pay-button`): builds/sends the PaymentIntent and
  initiates payment on click, redirecting to the PSP when confirmation is required. In a Flow it
  uses a visual editor mapping Flow variables -> PaymentIntent (plus *Button label* and *Disabled*
  settings); in a custom LWC you pass the **complete** PaymentIntent object — `SuccessURL`,
  `FailureURL`, `Payer`, `OneTime`/`Recurring`, `PaymentMethod` — via `payment-intent`, gate it
  with `disabled`, and optionally set `button-label`, `show-error` and listen to `onresult`
  (`{ paymentIntentId, redirectUrl, errorMessage, statusCode }`). Errors are also broadcast as
  `PAYMENT_ERROR` (`statusCode`, `errorCode`, `errorMessage`, `errorLabel`) over LWC events, LMS and
  Flow attribute change — see `payment-method-selector-config.md` → "Pay Button in a custom LWC"
  and "Error channel". If using the Payment Method Selector, feed its selection into the
  PaymentIntent you hand to the Pay Button (or, in Flow, link its output to the Pay Button's
  Payment Method variable, and the Pay Button's result back to the selector's *Payment Intent
  Response*).
- **Amount & Frequency selector** (UNMANAGED component, tag `c-amount-and-frequency`): provided
  as part of the starter templates for one-time and recurring donations. Because it's unmanaged,
  you can use and extend it in any environment. It dispatches both a `FlowAttributeChangeEvent`
  (for Flow) **and** an `amountfrequencychanged` `CustomEvent` (for custom LWC) carrying
  `amountOneTime`, `amountRecurring`, and `frequency`.

Within Route A there are **two ways to assemble the form** (intake sub-question):

1. **Flow as the form builder** — drop the managed components (`cpm:paymentMethodSelector`,
   `cpm:payButton`) into a Screen Flow; **no custom Apex needed**. Best for low-code,
   admin-maintained journeys; supports single-step and multi-step forms, conditional logic, and
   validation. FinDock provides Flow templates (single-step and multi-step screen flows)
   deployable from FinDock Labs (https://github.com/FinDockLabs/payment-experiences-templates). Drop
   the Flow into an Experience Cloud page and it adopts the site theme. See the **Flow worked
   example** below for the screen order, the selector's `frequency` input, the Contact subflow,
   amount-routing formulas, and status-based decision routing.
2. **Build the whole form in LWC** — embed the managed components directly inside your own
   custom LWC. Best when you need UX the Flow screen can't express, while still avoiding
   hand-rolled PaymentIntent logic. The Payment Method Selector, Pay Button, and Amount &
   Frequency component are all embeddable as custom-element tags today (see worked example
   below).

> **The Payment Method Selector is now LWC-enabled.** Earlier pilot builds exposed the selector
> only to the Flow builder; it can now be embedded directly in a custom LWC as
> `<cpm-payment-method-selector>`, alongside `<cpm-pay-button>` and the unmanaged
> `<c-amount-and-frequency>`. So "build the whole form in LWC" no longer requires hand-rolling
> method selection from `cpm.API_PaymentMethod_V2.getPaymentMethods()` — use the managed
> selector and only drop to custom rendering if you need UX it can't express. The reference
> implementation is the `lwc-procode` package (`sfdx-source/packages/lwc-procode/lwc/paymentForm`) in the FinDockLabs templates repo
> (https://github.com/FinDockLabs/payment-experiences-templates). Re-check the docs MCP for the
> current pilot component names before finalizing.

### Worked example — Flow assembling the managed components

Mirrors the FinDockLabs `One_Screen_Donation_Flow` / `Multi_Screen_Donation_Flow` templates.
**No custom Apex** — the managed screen components do the work. A Screen Flow collects input and
the **Pay Button screen component** (`cpm:payButton`) submits the PaymentIntent and handles the
PSP redirect. In Flow the components use the colon form (`cpm:payButton`,
`cpm:paymentMethodSelector`, `c:amountAndFrequency`).

**Screen field order (single-screen template):**
1. `c:amountAndFrequency` (unmanaged) — outputs `frequency` + `amountOneTime` (store output automatically).
2. First Name / Last Name — two-column section, required text inputs.
3. `flowruntime:email` — the standard email screen component (built-in format validation), not a plain text input.
4. `cpm:paymentMethodSelector` — **input** `frequency` (wired from `amountAndFrequency.frequency`, so it only offers methods valid for the chosen frequency); **output** `context` (the selection, stored automatically).
5. `cpm:payButton` — submits and redirects.

**Pay Button inputs (wire these):**
- `contact` ← a Contact record (see Contact subflow below).
- payment method ← `paymentMethodSelector.context`.
- one-time amount ← formula `One_Time_Amount` = `IF({!amountAndFrequency.frequency}="oneTime", {!amountAndFrequency.amountOneTime}, 0)`.
- recurring amount ← formula `Recurring_Amount` = `IF({!amountAndFrequency.frequency}="recurring", {!amountAndFrequency.amountOneTime}, 0)`.
- `successUrl` / `failureUrl` ← pages within your Experience Cloud site (the template appends `?status=success` / `?status=failure`). In the current templates the Pay Button reads the `Success_URL` / `Failure_URL` formulas, which use the Flow's optional `successUrl` / `failureUrl` input variables and fall back to `https://www.example.com/success` / `/failure`.
- currency + frequency.

**Resolve the Contact in a subflow, not inline.** The template calls a `Contact_Assignment_Flow`
subflow that takes firstName/lastName/email and returns a `contact` SObject, fed to the Pay
Button as `Contact_Assignment.Results.contact`. The shipped subflow only assembles an in-memory
Contact — **customize it for your org**: add find-or-create / duplicate-matching logic (Get
Records by email → Create if none) so you don't create duplicate Contacts on every donation.

**Handle the return trip with a Decision.** Declare a `status` input variable; the PSP redirect
returns to your SuccessURL/FailureURL carrying `?status=...`. A `Status_Decision` routes:
`success` → Success screen, `failure` → Failure screen, default → back to the payment screen.

**Device and locale branching.** The multi-screen `Donation_Flow` and `Checkout_Flow` templates
start with the **Get User Agent Info** action, which stores the payer's browser, OS, device type,
and locale in the Apex-defined variable `userAgentInfo`. The `Is_HNW_person` decision after it is
an empty placeholder. Use it to tailor the Flow, for example wallet-first pay screens on Apple or
Android devices (see `on-platform-apex-lwc-flow.md` → *Browser-side Flow actions*).

**Multi-screen variant:** split amount, personal info, and payment onto separate screens and add
the unmanaged `c:experienceProgressStages` component at the top of each for a progress indicator.
Same component wiring; only the screen layout differs.

**Setup checklist (from the templates README):**
1. Deploy the flow templates + LWCs to the org (Checkout and the donation variants can't be installed in the same org — see *Templates* below).
2. Grant the site **Guest User** access to the flows (plus the FinDock permissions — see the public-site prerequisite above). Internal users who open the site while logged in need the guest perm set too, or they get an access error instead of the Flow.
3. On the payment screen, open the **Payment Method Selector** and configure the methods/processors/targets to offer. **Required**: the templates ship without a method list and the selector shows an error until one is set. Use targets that exist and are connected in *this* org (`adjusting-existing-pages.md` → *Targets per org*).
4. Replace the `example.com` fallbacks in the `Success_URL` / `Failure_URL` formulas with pages within your site, or pass `successUrl` / `failureUrl` into the Flow.
5. Donation Flows in a multi-currency org: set **`defaultCurrency`** on the currency picker, or it preselects the first currency alphabetically.
6. Verify the variable mappings match your fields.
7. **Activate** the flow.
8. Enable API access (Experience Builder → Administration → Preferences) so guest users can call the Payment API.
9. Drop the flow onto an Experience Cloud page (it adopts the site theme). Use the wrapper LWC
   from the next section rather than the standard Flow component, so the loading state is ours.

### Loading state for Flow-based forms

Get this right on the **first** build. Two mistakes keep coming back:

1. **The Flow runtime's own spinner shows.** The standard Flow component and a bare
   `<lightning-flow>` show the runtime's grey dots / spinner until the first screen renders. It
   lives in the runtime's shadow DOM, so CSS can't hide or restyle it, and covering it with a
   second spinner just shows both.
   **Fix:** render the Flow through a thin wrapper LWC that keeps `<lightning-flow>` at
   `opacity:0` (still rendered, so the Flow starts) and shows **our** spinner until `statuschange`
   reports `STARTED` (or `ERROR` / `FINISHED`), with a ~15 s fallback reveal. Don't hide the Flow with `lwc:if`: it isn't rendered, so the
   Flow doesn't start. `opacity:0` also keeps its height measurable for sizing. Use the `donationFlowEmbed` wrapper in `lightning-out.md` step 3 (template, CSS and JS)
   as is on Experience Cloud pages too. Outside an iframe it skips the resize/postMessage code.
2. **The spinner isn't centred on the form.** It ends up in the middle of the viewport or off to
   one side.
   **Fix:** the spinner overlay goes *inside* the form's own container. That container has
   `position:relative` and the form column's width, and reserves roughly the first screen's height
   while loading (`min-height`, removed once loaded). The overlay is
   `position:absolute; inset:0; display:flex; align-items:center; justify-content:center`.
   Never use `position:fixed`, `100vh`, a full-width section as the container, or a
   `<lightning-spinner>` without a `position:relative` parent. `lightning-spinner` is absolutely
   positioned against its nearest positioned ancestor, which is often the page.

Scope: this covers the **initial** load. The runtime's own indicator between screens of a
multi-screen Flow (and the Pay Button's own busy state) can't be replaced, so don't try to pierce
the runtime's shadow DOM. For a single, branded loading experience end to end, use a one-screen
Flow or the pro-code `c-payment-form`.

Before handing over, load the page in a private window at desktop width **and** 320px. Exactly
one spinner (ours) should show, centred horizontally and vertically within the form area. It
should then disappear, leaving the first screen with no runtime dots flashing.

Templates: `sfdx-source/packages/donation-fundraising/flows/` in
https://github.com/FinDockLabs/payment-experiences-templates (`Donation_Flow` multi-screen,
`One_Screen_Donation_Flow`, `Contact_Assignment`), with NPSP and UK Gift Aid variants in the
sibling `donation-npsp` and `donation-fundraising-uk` packages and a `Checkout_Flow` in `checkout`.

### Worked example — custom LWC assembling the managed components

Mirrors the FinDockLabs `customPayment` example. The custom LWC owns layout, validation, and
step navigation; the managed components own method selection and payment submission. A
`screenMode` design property switches between a single page (`OneScreen`) and a multi-step
wizard (`MultiScreen`).

```html
<!-- customPayment.html -->
<template>
  <!-- Step 1: Amount & Frequency (unmanaged component) -->
  <c-amount-and-frequency onamountfrequencychanged={handleAmountFrequencyChanged}>
  </c-amount-and-frequency>

  <!-- Step 2: Personal details (your own fields) -->
  <lightning-input type="text"  label="First Name" data-field="firstName" required
                   value={firstName} onchange={handleFieldChange}></lightning-input>
  <lightning-input type="text"  label="Last Name"  data-field="lastName"  required
                   value={lastName}  onchange={handleFieldChange}></lightning-input>
  <lightning-input type="email" label="Email"      data-field="email"     required
                   value={email}     onchange={handleFieldChange}></lightning-input>

  <!-- Step 3: Managed selector + managed pay button -->
  <cpm-payment-method-selector payment-method-config={paymentMethodConfig}
                               onpaymentmethodchanged={handlePaymentMethodChanged}>
  </cpm-payment-method-selector>
  <cpm-pay-button payment-intent={paymentIntent} disabled={isPayButtonDisabled}></cpm-pay-button>
</template>
```

```javascript
// customPayment.js (essentials)
import { api, LightningElement, track } from "lwc";
import { PAYMENT_METHOD_CONFIG } from "./customPaymentMethodConfiguration";

export default class CustomPayment extends LightningElement {
  @api screenMode = "OneScreen";        // design property: OneScreen | MultiScreen
  paymentMethodConfig = PAYMENT_METHOD_CONFIG;
  @track paymentIntent = {};
  // ...field + amount + selectedPaymentMethod state...

  handleAmountFrequencyChanged(e) { /* read e.detail.amountOneTime/amountRecurring/frequency */ this._rebuild(); }
  handleFieldChange(e)           { this[e.target.dataset.field] = e.detail.value; this._rebuild(); }
  handlePaymentMethodChanged(e)  { this.selectedPaymentMethod = e.detail; this._rebuild(); }

  _rebuild() {
    const isRecurring = this.frequency === "recurring";
    this.paymentIntent = {
      SuccessURL: ".../success", FailureURL: ".../failure",
      Payer: { Contact: { SalesforceFields: {
        FirstName: this.firstName, LastName: this.lastName, Email: this.email } } },
      ...(isRecurring
        ? { Recurring: { Amount: this.amountRecurring, CurrencyISOCode: "EUR" } }
        : { OneTime:   { Amount: this.amountOneTime,   CurrencyISOCode: "EUR" } }),
      PaymentMethod: {
        Name:      this.selectedPaymentMethod?.name,
        Processor: this.selectedPaymentMethod?.processor,   // omit to use org default
        Target:    this.selectedPaymentMethod?.target,      // omit to use org default
      },
    };
  }
}
```

Key points carried over from the example:
- You assemble the PaymentIntent yourself (reactively, on every input/selection change) and
  pass the **whole object** to `<cpm-pay-button>` via `payment-intent`; the button performs the
  on-platform `cpm.API_PaymentIntent_V2` call and PSP redirect — you do **not** call Apex.
- The selector's `paymentmethodchanged` `detail` (`name`, `processor`, `target`, parameters)
  slots straight into the PaymentIntent `PaymentMethod` block. `Processor`/`Target` are optional
  — omit to use the org default for that method.
- Gate the Pay Button with a `disabled` getter that checks required fields, a positive amount, a
  selected method, and `lightning-input` validity (`checkValidity()`), so the payer can't submit
  an incomplete intent.
- Expose the OneScreen/MultiScreen choice as a `screenMode` design property in the
  `.js-meta.xml` (`datasource="OneScreen, MultiScreen"`) so admins pick the layout per page.
- Standard FinDock UI rules still apply (selector row layout, enums with label+image, WCAG 2.2
  AA, responsive, field order) — the managed selector handles these for method/enum rows; you
  own them for your custom fields.

> **Note on Amount & Frequency.** The FinDockLabs example uses the **unmanaged**
> `c-amount-and-frequency` component. Because it's unmanaged (and therefore unsupported), prefer
> a managed alternative or your own simple amount/frequency inputs for production builds — the
> integration contract is just the three values (`amountOneTime`, `amountRecurring`,
> `frequency`) the `amountfrequencychanged` event carries, so any source that produces those
> works identically with the rest of this pattern.

## Route B — Custom LWC + Apex

Full custom build: your LWC renders the form and calls an `@AuraEnabled` Apex method that
invokes `cpm.API_PaymentIntent_V2.postPaymentIntent()` in-transaction. Use this when neither
the managed components nor Flow give you enough control. See `on-platform-apex-lwc-flow.md`
for the full Apex/LWC pattern. All FinDock UI rules (selector layout, enums with label+image,
WCAG 2.2 AA, responsive, field order) still apply.

---

## Calling FinDock — use Apex methods, never the REST endpoint

From Experience Cloud (and all on-platform code) you MUST call FinDock's managed Apex methods
directly, never the public REST endpoint (`/services/apexrest/cpm/v2/...`):
- `cpm.API_PaymentIntent_V2.postPaymentIntent()` — create/pay/update a payment
- `cpm.API_PaymentMethod_V2.getPaymentMethods()` — list active methods/processors

Both are **no-argument** static methods that read the JSON body from `RestContext.request` and write
to `RestContext.response` (`postPaymentIntent(String)` does not compile). The request/response shapes
match the REST API exactly; only the transport differs. The managed Pay Button handles this for you;
for custom LWC/Apex use the `FinDockGateway` RestContext-swap pattern in `on-platform-apex-lwc-flow.md`.

---

## Templates

FinDock provides Experience Cloud templates for donation and checkout pages, plus Flow
templates (single-step and multi-step), deployable from FinDock Labs as unlocked packages:
https://github.com/FinDockLabs/payment-experiences-templates

Packages: `FinDock Experiences - Fundraising` (NPC/EDU), `- Fundraising UK` (Gift Aid), `- NPSP`,
`- Checkout`, `- Payment Link` (pay an invoice or payment link, or change a recurring payment's
method), `- Lightning Out Flow` (container that runs any screen Flow through Lightning Out 2.0 for
embedding on an external website; `lightning-out.md`), the `- Donation Site` / `- Checkout Site`
Experience Bundles (each with a Payment Link page), and the source-deployed `lwc-procode` package.

> ⚠️ **Which packages can share an org.** Checkout and the three donation variants all bundle the
> same shared components (`getUserAgentInfo` and its Apex class `UserAgentInfo`; the donation
> variants also `amountAndFrequency`, `currencyPicker`, …), so only **one** of those four can be
> installed per org — Checkout and a donation variant can **not** be installed side by side. The
> Donation Site and Checkout Site packages share `FinDock_External`, `findockAssets` and `favicon`,
> so also only one of those. Payment Link and Lightning Out Flow contain no shared components and
> install next to any of them. For an org that needs several (a demo org, or checkout plus
> donations), deploy the templates from **source** instead; a source deploy can also go over
> components a package already installed.

**Site templates.** Install (or deploy) the Flow packages first: a site deploys without its Flows but
can't be published until they exist. The donation and checkout sites each include a **Payment Link
page** (`/paylink?id=<GUID>`), so they also need the Payment Link package. Deploying a site template
**replaces the site's pages**: never redeploy it over a site someone has customised in Builder, and
a site with published **mobile page versions** fails to deploy ("Unpublish these versions and try
again") until those are unpublished or the bundle includes an empty `{"children":[]}` mobile
override. Branding goes through the Theme panel; the sites' CSS (`canopyStyles` /
`checkoutStyles`) reads the `--dxp-*` hooks. Pages are slow on the first visit after a publish (see
`lightning-out.md` → *First load is slow*).

**Changing a page that was installed from these packages** — which Flow input or file holds each
knob, how to edit without breaking package upgrades (clone the Flow / LWC, never edit
package-owned metadata in place), and the post-change checklist — is covered in
`adjusting-existing-pages.md`. Use that file in adjust mode instead of re-running the build intake.

---

---

## REQUIRED for public sites — ProcessingHub connected + guest user permission set

For any **public** (guest-user) Experience Cloud page, these prerequisites MUST be in place or the
payment will fail at runtime for unauthenticated payers:

1. **The FinDock | ProcessingHub must be installed AND connected.** Install it from **FinDock
   Setup**, then complete the connection step — installing alone is not enough. Connecting the
   ProcessingHub designates an **integration user** that the hub runs as. When a Site Guest User
   makes the Payment Intent call, FinDock hands the asynchronous part of processing to this
   ProcessingHub integration user (via a callout/callback) so processing is allowed to continue.
   Without ProcessingHub connected, guest-user payments cannot complete.
2. **The ProcessingHub integration user must have the FinDock Integration User permission set
   group assigned.** This is the user the ProcessingHub connects with; without this permission set
   group, the handed-off async processing is rejected and guest payments fail. (Setup → Users →
   [the integration user] → Permission Set Group Assignments → add **FinDock Integration User**.)
3. **The FinDock Payer permission set group must be assigned to the site's Guest User.** FinDock
   ships persona-based permission set **groups**; the Payer group includes **FinDock Core
   Experience Cloud Run**, which grants the Apex class access the FinDock payment components need
   (Pay Button, Payment Method Selector). FinDock creates the payment records in system context,
   so the Guest User doesn't need access to FinDock objects. Assign the group, not the individual
   sets.

   If the page calls the Payment API **REST** endpoint (`/services/apexrest/cpm/v2/PaymentIntent`)
   as the Guest User instead of using the components or Apex, the Guest User also needs access to
   the `cpm.API_PaymentIntent_V2` Apex class through your own permission set (class access only).

   FinDock's *Getting started with Payment Experiences* also lists three Salesforce settings for
   guest access: **Flow access** (Setup → Flows → [flow] → Edit Access → override and enable the
   guest profile / permission set), **site access** (Experience Builder → Settings → General →
   guests can see and interact without logging in; Guest User Profile → Enabled Flow Access), and
   **API access** (Experience Builder → Administration → Preferences → *Allow guest users to
   access public APIs*; `Network.enableGuestChatter` in metadata). The Payment Link page answers
   guests with a **401** without it, and the site templates don't set it — it's a manual step.

4. **Guest User language and locale.** `LanguageLocaleKey` must be a language the org supports
   (`en_GB` is rejected; use `en_US`). Set `LocaleSidKey` (e.g. `en_GB`) for the payer-facing date
   and number formats.

**Always throw a warning when generating a public Experience Cloud / guest-user payment page**,
e.g.:

> ⚠️ Public site prerequisite: This page is for unauthenticated (guest) payers. For it to work,
> the **FinDock | ProcessingHub** must be installed *and connected* (from FinDock Setup), the
> **FinDock Integration User** permission set group must be assigned to the integration user the
> ProcessingHub is connected with, and the **FinDock Payer** permission set group must be assigned to
> the site's Guest User. Without all three, guest-user payments
> will fail. Private/authenticated pages do not require ProcessingHub for this reason, but still
> need the appropriate FinDock permissions.

This applies to both the managed Pay Button route and the custom LWC + Apex route whenever the
page is public.

---

## Security & permissions

- Payment Experiences runs entirely within Salesforce's enterprise security model and uses
  FinDock's existing permissions/compliance framework.
- The solution ships **dedicated permission sets** that must be assigned to user profiles for
  access to the managed LWCs. For a public site, assign the relevant set to the **Guest User**
  (standard Salesforce practice) so the Pay Button works for unauthenticated payers.
- PII captured through Payment Experiences is **not stored** by FinDock in any component,
  template, or external system.
- Experience Cloud specifics: needs Digital Experiences enabled and a site created; check user
  licenses (Customer Community (Plus) for B2C, Partner Community for B2B); SuccessURL/FailureURL
  should point to pages within the Experience Cloud site.

---

## Choosing a route (guidance for the intake)

- Low-code, admin will maintain it, standard donation/checkout -> **Route A + Flow builder**
  (use templates).
- Need custom UX but want managed payment plumbing -> **Route A + build in LWC** (embed
  `<cpm-payment-method-selector>` + `<cpm-pay-button>`; see the worked example above).
- Full control / complex interleaved logic -> **Route B (custom LWC + Apex)**.
