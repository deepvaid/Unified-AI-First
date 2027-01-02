<script setup lang="ts">
import { computed, inject, nextTick, reactive, ref, watch } from 'vue'
import { BUSINESS_TYPES, DOCUMENT_ACCEPT, applicationErrors, applicationNumber, applyProblem, businessName, documentProblem, fileSizeLabel, taxIdLabel } from '@/b2b/applications'
import type { ApplicationDocument, ApplicationField, ApplicationInput, BusinessType, TradeAddress } from '@/b2b/applications'
import { fieldProblems } from '@/b2b/ownFields'
import { documentsAsked } from '@/b2b/settings'
import { addressProblems, regionRequired } from '@/storefront/addressRules'
import type { OptionalTradeField, TradeDocumentKind } from '@/b2b/settings'
import { localDateKey } from '@/maropay/model'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useTradeReplay } from '@/stores/useTradeReplay'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontFileField from './StorefrontFileField.vue'
import StorefrontOwnFields from './StorefrontOwnFields.vue'
import { STOREFRONT } from './storefrontContext'

// A store's business account application (/trade/apply): who is applying, their
// business, its addresses, the documents the store asks for (a resale certificate,
// say) and the store's trade terms to accept. Which of the optional details and
// documents a store insists on comes from its trade settings; the rules are
// src/b2b/applications.ts. No password (the store signs shoppers in with a code).
// Sending it signs this tab in as the applicant, the way a checkout signs its
// shopper in, and gives them the application's number and the page that always
// shows where it stands (/trade/applications/:id). A shopper already signed in applies with that email, or signs out beside
// it to use another. A store that takes no business accounts says so; an email that cannot apply
// now (an application in review, a business account already, a re-apply date not
// reached) is told why instead of being shown the form.

const storefront = inject(STOREFRONT)!
const shopper = useStorefrontShopperStore()
const tradeAccounts = useTradeAccountsStore()

const channelId = computed(() => storefront.channel.value.id)
const settings = computed(() => storefront.trade.settings.value)
const storeName = computed(() => storefront.chrome.value.wordmark)
/** The countries the store's checkout delivers to, home first, and what it calls a state. */
const places = computed(() => storefront.checkout.value)
const signedIn = computed(() => shopper.emailFor(channelId.value))

const blankAddress = (): TradeAddress => ({ line1: '', city: '', region: '', postalCode: '', country: places.value.countries[0] ?? '' })

const blankForm = () => ({
  applicant: { email: '', firstName: '', lastName: '', phone: '' },
  business: { legalName: '', tradingName: '', type: '' as BusinessType | '', industry: '', website: '', taxId: '' },
  address: blankAddress(),
  billingSame: true,
  billingAddress: blankAddress(),
  shipElsewhere: false,
  shippingAddress: blankAddress(),
  expectedMonthlySpend: '',
  notes: '',
  termsAccepted: false,
  marketingConsent: false,
})
const form = reactive(blankForm())
/** The documents the store asks for, and the file chosen for each so far. */
const documentKinds = computed(() => documentsAsked(settings.value))
const documents = reactive<Partial<Record<TradeDocumentKind, ApplicationDocument>>>({})
const sample = tradeAccounts.replayDraft
if (sample?.channelId === channelId.value) {
  Object.assign(form.applicant, sample.applicant)
  Object.assign(form.business, sample.business)
  Object.assign(form.address, sample.address)
  form.expectedMonthlySpend = sample.expectedMonthlySpend ?? ''
  form.notes = sample.notes ?? ''
  for (const doc of sample.documents ?? []) documents[doc.kind] = doc
}
const pickDocument = (kind: TradeDocumentKind, file: File): void => { documents[kind] = tradeAccounts.documentFromFile(kind, file) }
const removeDocument = (kind: TradeDocumentKind): void => { delete documents[kind] }
const chosenDocument = (kind: TradeDocumentKind): { name: string; size: string } | null => {
  const document = documents[kind]
  return document ? { name: document.name, size: fileSizeLabel(document.size) } : null
}

// Signed in: the application is for that email, and the field cannot be changed here.
watch(signedIn, (email) => {
  if (email) form.applicant.email = email
}, { immediate: true })

// Someone else is signed in on this tab (a checkout signs its shopper in): "Not you?" signs
// them out, so the form is for an email of the applicant's own.
const emailInput = ref<HTMLInputElement | null>(null)
async function signOut(): Promise<void> {
  shopper.signOut(channelId.value)
  form.applicant.email = ''
  await nextTick()
  emailInput.value?.focus()
}

/** The three addresses the form can hold; the business address is always asked for. */
const ADDRESSES = [
  { key: 'address', title: 'Business address', autocomplete: '' },
  { key: 'billingAddress', title: 'Billing address', autocomplete: 'billing ' },
  { key: 'shippingAddress', title: 'Shipping address', autocomplete: 'shipping ' },
] as const
type AddressKey = (typeof ADDRESSES)[number]['key']
const asked = (key: AddressKey): boolean => key === 'address' || (key === 'billingAddress' ? !form.billingSame : form.shipElsewhere)

function input(): ApplicationInput {
  return {
    applicant: { ...form.applicant },
    // An unchosen type is caught by applicationErrors before anything is sent.
    business: { ...form.business, type: form.business.type as BusinessType },
    address: { ...form.address },
    ...(form.billingSame ? {} : { billingAddress: { ...form.billingAddress } }),
    ...(form.shipElsewhere ? { shippingAddress: { ...form.shippingAddress } } : {}),
    ...(form.expectedMonthlySpend.trim() ? { expectedMonthlySpend: form.expectedMonthlySpend.trim() } : {}),
    ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
    documents: documentKinds.value.flatMap((asked) => documents[asked.kind] ?? []),
    ...(ownFields.value.length && { own: Object.fromEntries(ownFields.value.flatMap(({ id }) => (own.value[id]?.trim() ? [[id, own.value[id]!.trim()]] : []))) }),
    termsAccepted: form.termsAccepted,
    marketingConsent: form.marketingConsent,
  }
}

// ── What stops it being sent ─────────────────────────────────────────
// By the id of the field it belongs to. The rules name the business address's
// fields on their own; a billing or shipping address that was asked for needs the same.

const FIELD_IDS: Record<ApplicationField, string> = {
  email: 'email', firstName: 'firstName', lastName: 'lastName', phone: 'phone',
  legalName: 'legalName', tradingName: 'tradingName', businessType: 'businessType', industry: 'industry', website: 'website', taxId: 'taxId',
  addressLine1: 'address-line1', city: 'address-city', region: 'address-region', postalCode: 'address-postalCode', country: 'address-country',
  terms: 'terms',
  'resale-certificate': 'doc-resale-certificate', 'business-licence': 'doc-business-licence',
}

/** The store's own fields a buyer fills in about the company (src/b2b/ownFields.ts). */
const desk = useTradeDeskStore()
const ownFields = computed(() => desk.fieldsFor(channelId.value, 'company', true))
const own = ref<Record<string, string>>({})
const attempted = ref(false)
const errors = computed<Record<string, string>>(() => {
  const found: Record<string, string> = {}
  for (const [field, message] of Object.entries(applicationErrors(input(), settings.value))) found[FIELD_IDS[field as ApplicationField]] = message
  for (const key of ['billingAddress', 'shippingAddress'] as const) {
    if (!asked(key)) continue
    for (const [field, message] of Object.entries(addressProblems(form[key]))) found[`${key}-${field}`] = message
  }
  for (const [field, message] of Object.entries(fieldProblems(ownFields.value, own.value))) found[`own-${field}`] = message
  return found
})
const errorFor = (id: string): string | null => (attempted.value ? errors.value[id] ?? null : null)
/** A document's error: a file that cannot be sent says so as soon as it is chosen; a missing one once the form was tried. */
const documentError = (kind: TradeDocumentKind): string | null => {
  const document = documents[kind]
  return errorFor(`doc-${kind}`) ?? (document ? documentProblem(document) : null)
}
/** The id of a field's error line, for `aria-describedby`, while it has one. */
const errorId = (id: string): string | undefined => (errorFor(id) ? `sf-ta-${id}-err` : undefined)
const required = (field: OptionalTradeField): boolean => settings.value.requiredFields.includes(field)
/** " (optional)" after the label of a detail this store does not insist on. */
const optional = (field: OptionalTradeField): string => (required(field) ? '' : ' (optional)')

// ── Who cannot apply now ─────────────────────────────────────────────

const today = (): string => localDateKey(Date.now())
/** Why the signed-in email cannot apply today; null when it can. */
const blocked = computed(() => (signedIn.value
  ? applyProblem(tradeAccounts.applicationsFor(channelId.value), settings.value, channelId.value, signedIn.value, today())
  : null))

// ── Sending ──────────────────────────────────────────────────────────

/** Why the store did not take it (the email already has an application, say). */
const problem = ref('')
/** Set once it is sent: the confirmation takes the form's place. */
const sent = ref<{ business: string; email: string; number: string; id: string } | null>(null)
const root = ref<HTMLElement | null>(null)
const alertLine = ref<HTMLElement | null>(null)
const sentTitle = ref<HTMLElement | null>(null)

const verifying = ref(false)
const code = ref('')
const codeInput = ref<HTMLInputElement>()
const invalidCode = ref(false)
const submitting = ref(false)
function editDetails() {
  verifying.value = false
  invalidCode.value = false
  code.value = ''
}
watch([signedIn, channelId, () => form.applicant.email], editDetails)

async function send(): Promise<void> {
  attempted.value = true
  problem.value = ''
  if (Object.keys(errors.value).length) {
    await nextTick()
    return void root.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }
  verifying.value = true
  await nextTick()
  root.value?.scrollIntoView()
  codeInput.value?.focus()
}

// The same route serves all three form stops. Exercise the real validation
// without submitting a sample application or accepting terms outside the replay.
const replay = useTradeReplay()
watch(() => replay.reviewStage, async stage => {
  if (!sample || sample.channelId !== channelId.value) return
  if (!replay.draft) {
    if (!stage) {
      editDetails()
      sent.value = null
      attempted.value = false
      Object.assign(form, blankForm())
      for (const kind of Object.keys(documents)) delete documents[kind as TradeDocumentKind]
    }
    return
  }
  editDetails()
  sent.value = null
  attempted.value = false
  form.termsAccepted = stage === 'verify'
  await nextTick()
  if (stage !== replay.reviewStage) return
  if (stage === 'validation' || stage === 'verify') await send()
  else root.value?.scrollIntoView()
}, { immediate: true, flush: 'post' })

async function confirmEmail() {
  if (submitting.value || !verifying.value || sent.value) return
  invalidCode.value = !/^\d{6}$/.test(code.value)
  if (invalidCode.value) {
    codeInput.value?.focus()
    return
  }
  submitting.value = true
  const id = channelId.value
  const submit = () => {
    if (!verifying.value || id !== channelId.value) return
    return tradeAccounts.submitVerified(id, input(), code.value)
  }
  const result = await (navigator.locks
    ? navigator.locks.request('trade-apply-' + id, submit)
    : Promise.resolve(submit())).finally(() => { submitting.value = false })
  if (!result) return
  editDetails()
  if (!result.ok) {
    problem.value = result.message
    await nextTick()
    return void alertLine.value?.focus()
  }
  const application = result.application
  // As a checkout does for whoever just paid: the account page then shows the application without asking who they are.
  shopper.signIn(channelId.value, application.applicant.email)
  sent.value = { business: businessName(application), email: application.applicant.email, number: applicationNumber(application), id: application.id }
  await nextTick()
  root.value?.scrollIntoView()
  sentTitle.value?.focus()
}
</script>

<template>
  <div ref="root" class="sf-ta">
    <!-- ── Sent ─────────────────────────────────────────────────── -->
    <section v-if="sent" class="sf-ta__state" aria-labelledby="sf-ta-sent">
      <h1 id="sf-ta-sent" ref="sentTitle" class="sf-page-title" tabindex="-1">Application sent</h1>
      <p>
        Thank you. We have the business account application for <strong>{{ sent.business }}</strong>.
        Its number is <strong>{{ sent.number }}</strong>.
      </p>
      <p>
        We review applications within {{ settings.reviewDays }} working {{ settings.reviewDays === 1 ? 'day' : 'days' }} and email you our answer.
        <StorefrontAnchor :href="`/trade/applications/${sent.id}`">The application’s page</StorefrontAnchor>
        always shows where it stands: keep its link. You are signed in as {{ sent.email }}, and your account page shows it too.
      </p>
      <StorefrontAnchor href="/account" class="sf-button">Go to your account</StorefrontAnchor>
    </section>

    <!-- ── This store takes no business accounts ───────────────────── -->
    <section v-else-if="!settings.enabled" class="sf-ta__state" aria-labelledby="sf-ta-off">
      <h1 id="sf-ta-off" class="sf-page-title">Business accounts</h1>
      <p>{{ storeName }} doesn’t offer business accounts.</p>
      <StorefrontAnchor href="/" class="sf-button">Back to the store</StorefrontAnchor>
    </section>

    <!-- ── This email cannot apply now ──────────────────────────── -->
    <section v-else-if="blocked" class="sf-ta__state" aria-labelledby="sf-ta-blocked">
      <h1 id="sf-ta-blocked" class="sf-page-title">Business account</h1>
      <p>{{ blocked }}</p>
      <p class="sf-muted">You are signed in as {{ signedIn }}. Your account page shows where your application stands.</p>
      <StorefrontAnchor href="/account" class="sf-button">Go to your account</StorefrontAnchor>
    </section>

    <section v-else-if="verifying" class="sf-ta__state">
      <h1 class="sf-page-title">Verify your email</h1>
      <p>Confirm <strong>{{ form.applicant.email }}</strong> before sending your application to {{ storeName }}.</p>
      <form class="sf-ta__verify" @submit.prevent="confirmEmail" novalidate>
        <div class="sf-field">
          <label for="trade-code">Verification code</label>
          <input id="trade-code" ref="codeInput" v-model.trim="code" class="sf-input" inputmode="numeric"
            autocomplete="one-time-code" :aria-invalid="invalidCode" aria-describedby="code-help" @input="invalidCode = false">
          <span id="code-help" class="sf-muted">Demo only. Enter any six digits. No email is sent.</span>
          <span v-if="invalidCode" role="alert" class="sf-field__error">Enter exactly six digits.</span>
        </div>
        <button class="sf-button" :disabled="submitting" type="submit">Verify and submit</button>
        <button class="sf-ta__link" type="button" :disabled="submitting" @click="editDetails">Edit application</button>
      </form>
    </section>

    <!-- ── The form ─────────────────────────────────────────────── -->
    <template v-else>
      <div class="sf-ta__head">
        <h1 class="sf-page-title">Apply for a business account</h1>
        <p class="sf-muted">
          For businesses that buy from {{ storeName }}. Tell us about yours and we’ll review it.
          You’ll confirm your email before the store receives your application.
        </p>
      </div>

      <form class="sf-ta__form" novalidate @submit.prevent="send">
        <p v-if="attempted && Object.keys(errors).length" class="sf-ta__alert" role="alert">
          <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
          <span>Some details are missing or need another look. Each one is marked below.</span>
        </p>
        <p v-if="problem" ref="alertLine" class="sf-ta__alert" role="alert" tabindex="-1">
          <v-icon size="18" aria-hidden="true">circle-alert</v-icon>
          <span>
            {{ problem }}
            <StorefrontAnchor v-if="!signedIn" href="/account">Sign in to see it</StorefrontAnchor>
          </span>
        </p>

        <section class="sf-ta__section" aria-labelledby="sf-ta-you">
          <h2 id="sf-ta-you" class="sf-ta__section-title">Your details</h2>
          <div class="sf-ta__grid">
            <div class="sf-field sf-ta__full">
              <label for="sf-ta-email">Email</label>
              <input
                id="sf-ta-email"
                ref="emailInput"
                v-model="form.applicant.email"
                class="sf-input"
                type="email"
                autocomplete="email"
                :readonly="!!signedIn || sample?.channelId === channelId"
                :aria-invalid="!!errorFor('email')"
                :aria-describedby="errorId('email') ?? (signedIn ? 'sf-ta-email-note' : undefined)"
              >
              <span v-if="errorFor('email')" id="sf-ta-email-err" class="sf-field__error">{{ errorFor('email') }}</span>
              <span v-else-if="signedIn" class="sf-ta__hint sf-muted">
                <span id="sf-ta-email-note">The email you are signed in with.</span>
                Not you? <button type="button" class="sf-ta__link" @click="signOut">Sign out</button>
              </span>
            </div>
            <div class="sf-field">
              <label for="sf-ta-firstName">First name</label>
              <input id="sf-ta-firstName" v-model="form.applicant.firstName" class="sf-input" autocomplete="given-name" :aria-invalid="!!errorFor('firstName')" :aria-describedby="errorId('firstName')">
              <span v-if="errorFor('firstName')" id="sf-ta-firstName-err" class="sf-field__error">{{ errorFor('firstName') }}</span>
            </div>
            <div class="sf-field">
              <label for="sf-ta-lastName">Last name</label>
              <input id="sf-ta-lastName" v-model="form.applicant.lastName" class="sf-input" autocomplete="family-name" :aria-invalid="!!errorFor('lastName')" :aria-describedby="errorId('lastName')">
              <span v-if="errorFor('lastName')" id="sf-ta-lastName-err" class="sf-field__error">{{ errorFor('lastName') }}</span>
            </div>
            <div class="sf-field sf-ta__full">
              <label for="sf-ta-phone">Phone{{ optional('phone') }}</label>
              <input id="sf-ta-phone" v-model="form.applicant.phone" class="sf-input" type="tel" autocomplete="tel" :aria-invalid="!!errorFor('phone')" :aria-describedby="errorId('phone')">
              <span v-if="errorFor('phone')" id="sf-ta-phone-err" class="sf-field__error">{{ errorFor('phone') }}</span>
            </div>
          </div>
        </section>

        <section class="sf-ta__section" aria-labelledby="sf-ta-business">
          <h2 id="sf-ta-business" class="sf-ta__section-title">Your business</h2>
          <div class="sf-ta__grid">
            <div class="sf-field sf-ta__full">
              <label for="sf-ta-legalName">Legal name</label>
              <input id="sf-ta-legalName" v-model="form.business.legalName" class="sf-input" autocomplete="organization" :aria-invalid="!!errorFor('legalName')" :aria-describedby="errorId('legalName')">
              <span v-if="errorFor('legalName')" id="sf-ta-legalName-err" class="sf-field__error">{{ errorFor('legalName') }}</span>
            </div>
            <div class="sf-field">
              <label for="sf-ta-tradingName">Trading name{{ optional('tradingName') }}</label>
              <input id="sf-ta-tradingName" v-model="form.business.tradingName" class="sf-input" autocomplete="off" :aria-invalid="!!errorFor('tradingName')" :aria-describedby="errorId('tradingName')">
              <span v-if="errorFor('tradingName')" id="sf-ta-tradingName-err" class="sf-field__error">{{ errorFor('tradingName') }}</span>
            </div>
            <div class="sf-field">
              <label for="sf-ta-businessType">Business type</label>
              <select id="sf-ta-businessType" v-model="form.business.type" class="sf-input" :aria-invalid="!!errorFor('businessType')" :aria-describedby="errorId('businessType')">
                <option value="" disabled>Choose one</option>
                <option v-for="type in BUSINESS_TYPES" :key="type.value" :value="type.value">{{ type.label }}</option>
              </select>
              <span v-if="errorFor('businessType')" id="sf-ta-businessType-err" class="sf-field__error">{{ errorFor('businessType') }}</span>
            </div>
            <div class="sf-field">
              <label for="sf-ta-industry">Industry{{ optional('industry') }}</label>
              <input id="sf-ta-industry" v-model="form.business.industry" class="sf-input" autocomplete="off" :aria-invalid="!!errorFor('industry')" :aria-describedby="errorId('industry')">
              <span v-if="errorFor('industry')" id="sf-ta-industry-err" class="sf-field__error">{{ errorFor('industry') }}</span>
            </div>
            <div class="sf-field">
              <label for="sf-ta-taxId">{{ taxIdLabel(form.address.country) }}{{ optional('taxId') }}</label>
              <input id="sf-ta-taxId" v-model="form.business.taxId" class="sf-input" autocomplete="off" :aria-invalid="!!errorFor('taxId')" :aria-describedby="errorId('taxId')">
              <span v-if="errorFor('taxId')" id="sf-ta-taxId-err" class="sf-field__error">{{ errorFor('taxId') }}</span>
            </div>
            <div class="sf-field sf-ta__full">
              <label for="sf-ta-website">Website{{ optional('website') }}</label>
              <input id="sf-ta-website" v-model="form.business.website" class="sf-input" type="url" autocomplete="url" :aria-invalid="!!errorFor('website')" :aria-describedby="errorId('website')">
              <span v-if="errorFor('website')" id="sf-ta-website-err" class="sf-field__error">{{ errorFor('website') }}</span>
            </div>
          </div>
        </section>

        <section class="sf-ta__section" aria-labelledby="sf-ta-addresses">
          <h2 id="sf-ta-addresses" class="sf-ta__section-title">Addresses</h2>
          <template v-for="group in ADDRESSES" :key="group.key">
            <label v-if="group.key === 'billingAddress'" class="sf-ta__check">
              <input v-model="form.billingSame" type="checkbox">
              Billing address is the same as the business address
            </label>
            <label v-else-if="group.key === 'shippingAddress'" class="sf-ta__check">
              <input v-model="form.shipElsewhere" type="checkbox">
              Deliver to a different address
            </label>
            <fieldset v-if="asked(group.key)" class="sf-ta__address">
              <legend class="sf-ta__legend">{{ group.title }}</legend>
              <div class="sf-ta__grid">
                <div class="sf-field sf-ta__full">
                  <label :for="`sf-ta-${group.key}-line1`">Street address</label>
                  <input
                    :id="`sf-ta-${group.key}-line1`"
                    v-model="form[group.key].line1"
                    class="sf-input"
                    :autocomplete="`${group.autocomplete}address-line1`"
                    :aria-invalid="!!errorFor(`${group.key}-line1`)"
                    :aria-describedby="errorId(`${group.key}-line1`)"
                  >
                  <span v-if="errorFor(`${group.key}-line1`)" :id="`sf-ta-${group.key}-line1-err`" class="sf-field__error">{{ errorFor(`${group.key}-line1`) }}</span>
                </div>
                <div class="sf-field">
                  <label :for="`sf-ta-${group.key}-city`">City</label>
                  <input
                    :id="`sf-ta-${group.key}-city`"
                    v-model="form[group.key].city"
                    class="sf-input"
                    :autocomplete="`${group.autocomplete}address-level2`"
                    :aria-invalid="!!errorFor(`${group.key}-city`)"
                    :aria-describedby="errorId(`${group.key}-city`)"
                  >
                  <span v-if="errorFor(`${group.key}-city`)" :id="`sf-ta-${group.key}-city-err`" class="sf-field__error">{{ errorFor(`${group.key}-city`) }}</span>
                </div>
                <div :class="{ 'sf-ta__pair': places.regionLabel }">
                  <div v-if="places.regionLabel" class="sf-field">
                    <label :for="`sf-ta-${group.key}-region`">{{ places.regionLabel }}{{ regionRequired(form[group.key].country) ? '' : ' (optional)' }}</label>
                    <input
                      :id="`sf-ta-${group.key}-region`"
                      v-model="form[group.key].region"
                      class="sf-input"
                      :autocomplete="`${group.autocomplete}address-level1`"
                      :aria-invalid="!!errorFor(`${group.key}-region`)"
                      :aria-describedby="errorId(`${group.key}-region`)"
                    >
                    <span v-if="errorFor(`${group.key}-region`)" :id="`sf-ta-${group.key}-region-err`" class="sf-field__error">{{ errorFor(`${group.key}-region`) }}</span>
                  </div>
                  <div class="sf-field">
                    <label :for="`sf-ta-${group.key}-postalCode`">ZIP or postal code</label>
                    <input
                      :id="`sf-ta-${group.key}-postalCode`"
                      v-model="form[group.key].postalCode"
                      class="sf-input"
                      :autocomplete="`${group.autocomplete}postal-code`"
                      :aria-invalid="!!errorFor(`${group.key}-postalCode`)"
                      :aria-describedby="errorId(`${group.key}-postalCode`)"
                    >
                    <span v-if="errorFor(`${group.key}-postalCode`)" :id="`sf-ta-${group.key}-postalCode-err`" class="sf-field__error">{{ errorFor(`${group.key}-postalCode`) }}</span>
                  </div>
                </div>
                <div class="sf-field sf-ta__full">
                  <label :for="`sf-ta-${group.key}-country`">Country</label>
                  <select
                    :id="`sf-ta-${group.key}-country`"
                    v-model="form[group.key].country"
                    class="sf-input"
                    :autocomplete="`${group.autocomplete}country-name`"
                    :aria-invalid="!!errorFor(`${group.key}-country`)"
                    :aria-describedby="errorId(`${group.key}-country`)"
                  >
                    <option v-for="country in places.countries" :key="country">{{ country }}</option>
                  </select>
                  <span v-if="errorFor(`${group.key}-country`)" :id="`sf-ta-${group.key}-country-err`" class="sf-field__error">{{ errorFor(`${group.key}-country`) }}</span>
                </div>
              </div>
            </fieldset>
          </template>
        </section>

        <section v-if="ownFields.length" class="sf-ta__section" aria-labelledby="sf-ta-own">
          <h2 id="sf-ta-own" class="sf-ta__section-title">About your business</h2>
          <div class="sf-ta__grid"><StorefrontOwnFields v-model="own" :fields="ownFields" :problems="attempted ? fieldProblems(ownFields, own) : {}" id-prefix="sf-ta-own" /></div>
        </section>

        <section v-if="documentKinds.length" class="sf-ta__section" aria-labelledby="sf-ta-documents">
          <h2 id="sf-ta-documents" class="sf-ta__section-title">Documents</h2>
          <p class="sf-muted sf-ta__lead">We check these before we approve a business account. Only {{ storeName }}’s team sees them.</p>
          <StorefrontFileField
            v-for="asked in documentKinds"
            :id="`sf-ta-doc-${asked.kind}`"
            :key="asked.kind"
            :label="`${asked.label}${asked.required ? '' : ' (optional)'}`"
            :chosen="chosenDocument(asked.kind)"
            :accept="DOCUMENT_ACCEPT"
            :hint="`${asked.kind === 'resale-certificate' && storefront.channel.value.webStore?.tax && !storefront.channel.value.webStore.tax.included ? 'With it you can buy without tax, once we have checked it. ' : ''}A PDF, JPG or PNG of 10 MB or less.`"
            :error="documentError(asked.kind)"
            @pick="(file: File) => pickDocument(asked.kind, file)"
            @remove="removeDocument(asked.kind)"
          />
        </section>

        <section class="sf-ta__section" aria-labelledby="sf-ta-more">
          <h2 id="sf-ta-more" class="sf-ta__section-title">Anything else</h2>
          <div class="sf-field">
            <label for="sf-ta-spend">Expected monthly spend (optional)</label>
            <input id="sf-ta-spend" v-model="form.expectedMonthlySpend" class="sf-input" autocomplete="off">
          </div>
          <div class="sf-field">
            <label for="sf-ta-notes">Notes (optional)</label>
            <textarea id="sf-ta-notes" v-model="form.notes" class="sf-input sf-ta__notes" rows="4" aria-describedby="sf-ta-notes-hint" />
            <span id="sf-ta-notes-hint" class="sf-ta__hint sf-muted">What you would like to buy, or how you sell.</span>
          </div>
        </section>

        <section class="sf-ta__section" aria-labelledby="sf-ta-terms-title">
          <h2 id="sf-ta-terms-title" class="sf-ta__section-title">Trade terms</h2>
          <p v-if="settings.terms.text" class="sf-ta__terms">{{ settings.terms.text }}</p>
          <div class="sf-ta__consent">
            <label class="sf-ta__check sf-ta__check--top">
              <input id="sf-ta-terms" v-model="form.termsAccepted" type="checkbox" :aria-invalid="!!errorFor('terms')" :aria-describedby="errorId('terms')">
              <span>I accept {{ storeName }}’s trade terms</span>
            </label>
            <span v-if="errorFor('terms')" id="sf-ta-terms-err" class="sf-field__error">{{ errorFor('terms') }}</span>
          </div>
          <label class="sf-ta__check sf-ta__check--top">
            <input v-model="form.marketingConsent" type="checkbox">
            <span>Email me news and offers for trade customers (optional)</span>
          </label>
        </section>

        <button type="submit" class="sf-button sf-ta__send">Send application</button>
      </form>
    </template>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. A form in the store's
   own controls (storefront-controls.css), laid out like the checkout's: sections
   under headings in the theme's heading type, fields two to a row. */
.sf-ta__verify { display:grid; gap:var(--mp-space-20); max-width:420px; margin:var(--mp-space-24) auto; text-align:start }
.sf-ta__verify input { letter-spacing:.2em }
.sf-ta {
  max-width: 720px;
  margin: 0 auto;
  padding: 40px var(--sf-gutter, 24px) 0;
}

/* A theme on the sections drawing sets its headings' weight and case (a serif at its
   own weight); every other theme keeps the bold title it always had. */
.sf-page-title {
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
}

.sf-page-title:focus {
  outline: none;
}

.sf-ta__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  max-width: 560px;
  margin: 0 auto;
  text-align: center;
}

.sf-ta__state p {
  margin: 0;
}

.sf-ta__head {
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: center;
}

.sf-ta__head p {
  margin: 0;
}

.sf-ta__form {
  display: flex;
  flex-direction: column;
  gap: 40px;
  margin-top: 32px;
}

.sf-ta__section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.sf-ta__section-title {
  margin: 0;
  font-family: var(--sf-heading-font, system-ui), -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 22px;
  font-weight: var(--sf-heading-weight, 700);
  line-height: 1.25;
  text-transform: var(--sf-heading-case, none);
}

.sf-ta__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.sf-ta__full {
  grid-column: 1 / -1;
}

.sf-ta__pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.sf-ta__address {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.sf-ta__legend {
  margin-bottom: 12px;
  padding: 0;
  font-size: 16px;
  font-weight: 600;
}

.sf-ta__lead {
  margin: 0;
  font-size: 14px;
}

.sf-ta__state a:not(.sf-button) {
  color: inherit;
  text-decoration: underline;
}

.sf-ta__hint {
  font-size: 13px;
  font-weight: 400;
}

.sf-input[readonly] {
  background: var(--sf-surface, #f7f7f5);
}

/* "Sign out" beside the signed-in email: a link in the hint's own words, as on the account page. */
.sf-ta__link {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.sf-ta__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-ta__notes {
  height: auto;
  min-height: 112px;
  padding: 12px 14px;
  line-height: 22px;
  resize: vertical;
}

/* The store's own words, on its quiet surface; long terms keep their line breaks. */
.sf-ta__terms {
  margin: 0;
  padding: 16px 20px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #121011);
  font-size: 14px;
  line-height: 22px;
  white-space: pre-line;
}

.sf-ta__consent {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sf-ta__check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

/* A label of several lines keeps its box level with the first one. */
.sf-ta__check--top {
  align-items: flex-start;
}

.sf-ta__check input {
  width: var(--sf-check-size, 18px);
  height: var(--sf-check-size, 18px);
  margin: 1px 0 0;
  flex-shrink: 0;
  accent-color: var(--sf-check, var(--sf-brand, #121011));
}

.sf-ta__check input:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

.sf-ta__check input[aria-invalid='true'] {
  outline: 2px solid #c62828;
  outline-offset: 2px;
}

/* Its own fill and text, so it reads on any theme. */
.sf-ta__alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0;
  padding: 14px 16px;
  border-radius: var(--sf-corner, 8px);
  background: #fdecea;
  color: #8a1c13;
  font-size: 14px;
  line-height: 20px;
}

.sf-ta__alert a {
  color: inherit;
  text-decoration: underline;
}

.sf-ta__alert:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.sf-ta__send {
  align-self: flex-start;
}

@media (max-width: 640px) {
  .sf-ta {
    padding-top: 24px;
  }

  .sf-ta__grid {
    grid-template-columns: 1fr;
  }

  .sf-ta__send {
    align-self: stretch;
  }
}
</style>
