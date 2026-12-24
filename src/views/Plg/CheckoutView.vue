<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { RouterLink, useRoute, useRouter, type RouteLocation, type RouteLocationRaw } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import Plg3dsDialog from '@/components/plg/Plg3dsDialog.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useDaVinciSetupStore } from '@/stores/useDaVinciSetup'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useToast } from '@/composables/useToast'
import { merchandisingChannels } from '@/utils/merchandisingChannels'
import { includes, MERCH_FEATURES, MERCH_PLAN_NAMES, PAGE_FEATURES, type MerchFeature } from '@/plg/merchandising'
import { routeAccess } from '@/router/access'
import { packageLines, readPackageCart, type PackageCart } from '@/plg/merchPlans'
import { canBuy, canBuyPackage, cartNotes, listed, needsCommerce } from '@/plg/plan'
import { activePromo, promoSaving, validateCoupon } from '@/plg/promo'
import { formatMoney, resolveCurrency } from '@/plg/currency'
import {
  usePlgStore,
  PLAN_CATALOG,
  ADD_ON_CATALOG,
  addOnPrice,
  planPrice,
  type PlgCloud,
  type PlanTier,
  type BillingCycle,
  type AddOnKey,
} from '@/stores/usePlg'

const route = useRoute()
const router = useRouter()
const plg = usePlgStore()
const accountsStore = useAccountsStore()
const salesChannels = useSalesChannelsStore()
const toast = useToast()

const accountId = computed(() => {
  const id = Array.isArray(route.params.accountId) ? route.params.accountId[0] : route.params.accountId
  return id ?? accountsStore.activeId
})

const queryText = (key: string) => {
  const raw = route.query[key]
  return (Array.isArray(raw) ? raw[0] : raw) ?? undefined
}
/** A page the address names, when it is one of this account's own: nothing else is followed. */
function ownPage(key: string): string | null {
  const path = queryText(key)
  if (!path?.startsWith('/') || path.startsWith('//')) return null
  const page = router.resolve(path)
  if (!page.matched.length || page.params.accountId !== accountId.value) return null
  // `?plg=` puts a demo state on the account: going back with it would undo the purchase.
  const { plg: _preset, ...query } = page.query
  return router.resolve({ path: page.path, query, hash: page.hash }).fullPath
}

// Back to plans carries the cart with it, so the Plans page can restore it.
// Opened from the replica of the current app, the order says where its plans page is (usePlgLinks).
const plansRoute = computed<RouteLocationRaw>(() => {
  const { coupon: _coupon, back: _back, landing: _landing, ...query } = route.query
  const back = ownPage('back')
  return back ? { path: back, query } : { name: 'Plans', params: { accountId: accountId.value }, query }
})

// The Plans page hands over the display currency; amounts stay in USD underneath.
const currencyCode = computed(() => (Array.isArray(route.query.currency) ? route.query.currency[0] : route.query.currency) ?? plg.active.currency)
function money(n: number) {
  return formatMoney(n, currencyCode.value)
}

// ── Parse + validate the Plans → Checkout query contract ──────────────────
// cycle: 'monthly' | 'annual'; one query param per cloud (marketing/commerce/
// service) whose value is a PlanTier; addons: comma-separated AddOnKey list.
const cycleParam = computed<BillingCycle>(() => (route.query.cycle === 'annual' ? 'annual' : 'monthly'))

/** What was just paid for, which stays on the page until it is left. */
const paid = ref<{ selections: Partial<Record<PlgCloud, PlanTier>>; packages: PackageCart } | null>(null)
// A plan the account has is left out, so a refresh or Back after paying cannot buy it again.
const asked = computed<Partial<Record<PlgCloud, PlanTier>>>(() => {
  const out: Partial<Record<PlgCloud, PlanTier>> = {}
  for (const catalog of PLAN_CATALOG) {
    const raw = route.query[catalog.cloud]
    const tier = Array.isArray(raw) ? raw[0] : raw
    if (tier && catalog.plans.some(p => p.tier === tier)) {
      out[catalog.cloud] = tier as PlanTier
    }
  }
  return out
})
const selections = computed<Partial<Record<PlgCloud, PlanTier>>>(() =>
  paid.value ? paid.value.selections : Object.fromEntries((Object.entries(asked.value) as [PlgCloud, PlanTier][]).filter(([cloud, tier]) => canBuy(plg.active, cloud, tier, cycleParam.value))))

// Merchandising packages, one per store: `merchandising=<channel>:<tier>,…`.
const stores = computed(() => merchandisingChannels(salesChannels.channels, accountId.value))
const storeName = (id: string) => stores.value.find((store) => store.id === id)?.name ?? 'your store'
/** A store that came with the prototype has every feature with no package: there is none to sell it. */
const hasEverything = (id: string) => plg.merchPlanFor(accountId.value, id) === 'enterprise' && !plg.active.merchandising?.[id]
const askedPackages = computed(() => readPackageCart(queryText('merchandising'), stores.value.map((store) => store.id)))
const packages = computed<PackageCart>(() =>
  paid.value ? paid.value.packages : Object.fromEntries(Object.entries(askedPackages.value).filter(([id, tier]) => canBuyPackage(plg.active, id, tier, cycleParam.value) && !hasEverything(id))))
const packageItems = computed(() => packageLines(packages.value, cycleParam.value, storeName))

const addOns = computed<AddOnKey[]>(() => {
  const raw = route.query.addons
  const str = Array.isArray(raw) ? raw[0] : raw
  if (!str) return []
  return str
    .split(',')
    .filter((k): k is AddOnKey => ADD_ON_CATALOG.some(a => a.key === k && a.monthly !== null))
})

const cartSize = computed(() => Object.keys(selections.value).length + packageItems.value.length)
const hasValidSelections = computed(() => cartSize.value > 0 && !needsCommerce(plg.active, selections.value, packages.value))
/** Why there is nothing to pay for, and where to go instead. */
const nothingToPay = computed(() => {
  if (cartSize.value > 0) return { title: 'Add a Commerce plan', description: 'A Merchandising package runs on a Commerce store. Go back and add a Commerce plan.', held: false }
  if (Object.keys(asked.value).length + Object.keys(askedPackages.value).length) return { title: 'You already have this plan', description: 'There is nothing left to pay. Your plan and payments are in Account & Billing.', held: true }
  return { title: 'No plan selected', description: 'Choose a plan to continue to checkout.', held: false }
})

const cloudLineItems = computed(() =>
  (Object.entries(selections.value) as [PlgCloud, PlanTier][]).map(([cloud, tier]) => {
    const catalog = PLAN_CATALOG.find(c => c.cloud === cloud)!
    const plan = catalog.plans.find(p => p.tier === tier)!
    return {
      cloud,
      tier,
      label: `${catalog.name} — ${plan.name}`,
      price: planPrice(plan, cycleParam.value),
    }
  }),
)

const addOnLineItems = computed(() =>
  addOns.value.map((key) => {
    const def = ADD_ON_CATALOG.find(a => a.key === key)!
    return { key, label: def.name, price: addOnPrice(def.monthly ?? 0, cycleParam.value) }
  }),
)

const total = computed(
  () =>
    cloudLineItems.value.reduce((sum, i) => sum + i.price, 0) +
    packageItems.value.reduce((sum, i) => sum + i.price, 0) +
    addOnLineItems.value.reduce((sum, i) => sum + i.price, 0),
)

// ── Coupon (mirrors Chargebee's hosted checkout) ───────────────────────────
// The real page hides the field behind an "Apply coupon" link and answers a
// wrong code with a bare "Invalid coupon code" — kept as-is here so the mock
// is honest about the paste step. A `coupon` query param is the automatic
// path: Chargebee opens with the code already applied. A code typed here goes
// into the address too, so a refresh keeps the price the customer was shown.
const promo = activePromo()

function resolveCoupon(code: string) {
  return promo ? validateCoupon(promo, code, cycleParam.value, cloudLineItems.value) : null
}

const appliedCoupon = computed(() => {
  const code = Array.isArray(route.query.coupon) ? route.query.coupon[0] : route.query.coupon
  return resolveCoupon(code ?? '')
})
const couponOpen = ref(false)
const couponInput = ref('')
const couponInvalid = ref(false)

// Apply and Remove each take the place of the other, so the keyboard moves on to the one now shown.
const couponButton = ref<HTMLButtonElement | null>(null)
async function setCoupon(code: string | undefined) {
  await router.replace({ query: { ...route.query, coupon: code } })
  await nextTick()
  couponButton.value?.focus()
}

function applyCoupon() {
  const coupon = resolveCoupon(couponInput.value)
  couponInvalid.value = !coupon
  if (!coupon) return
  couponOpen.value = false
  couponInput.value = ''
  void setCoupon(coupon.code)
}

const discount = computed(() =>
  promo && appliedCoupon.value ? promoSaving(promo, cloudLineItems.value, cycleParam.value) : 0,
)
const totalDue = computed(() => total.value - discount.value)
/** For a paying customer: what this order changes, and what it leaves alone. */
const changeNotes = computed(() => (paid.value ? [] : cartNotes(plg.active, selections.value, cycleParam.value, packages.value, storeName)))

// ── Mock payment fields (display only — nothing is submitted anywhere) ────
const owner = accountsStore.activeAccount.owner
const cardholderName = ref(owner?.name ?? 'Alex Merchant')
const cardNumber = ref('4242 4242 4242 4242')
const expiry = ref('12/28')
const cvv = ref('•••')
const country = ref('United States')
const billingEmail = ref(owner?.email ?? 'billing@company.com')

// ── 3DS confirmation + provisioning ────────────────────────────────────────
const dialogOpen = ref(false)
const provisioning = ref(false)
const provisioningDone = ref(0)
const provisioningSteps = [
  'Confirming payment with Chargebee',
  'Updating your subscription',
  'Unlocking your new limits',
]

// Every payment field is required; the checks are presence only (this form is display-only).
const paySubmitted = ref(false)
const payFieldMissing = computed(() => ({
  cardholderName: cardholderName.value.trim() === '',
  cardNumber: cardNumber.value.trim() === '',
  expiry: expiry.value.trim() === '',
  cvv: cvv.value.trim() === '',
  billingEmail: billingEmail.value.trim() === '',
}))
const payFormValid = computed(() => !Object.values(payFieldMissing.value).some(Boolean))
const payInvalid = (key: keyof typeof payFieldMissing.value) => paySubmitted.value && payFieldMissing.value[key]

function pay() {
  if (!hasValidSelections.value) return
  paySubmitted.value = true
  if (!payFormValid.value) return
  dialogOpen.value = true
}

// ── Where paying leads ─────────────────────────────────────────────────────
/** The page the customer came from. */
const returnTo = computed(() => {
  const path = ownPage('return')
  return path ? router.resolve(path) : null
})

/** Whether what was bought opens the page the customer came from: its cloud, and on its store the feature it is. */
function isOpen(page: RouteLocation): boolean {
  if (!routeAccess(router, accountsStore, page.fullPath).open) return false
  const store = String(page.params.channelId ?? page.params.storeId ?? '')
  if (!store) return true
  const asked = queryText('feature')
  const needs = [asked && asked in MERCH_FEATURES ? (asked as MerchFeature) : undefined, PAGE_FEATURES[String(page.name)]]
  const plan = plg.merchPlanFor(accountId.value, store)
  return needs.every((key) => !key || includes(plan, key))
}

/** Back to what was locked, now open; to the store's Merchandising for a package bought on its own; else null, for the usual welcome. */
function landingAfter(bought: PackageCart, withCloud: boolean): { to: RouteLocationRaw; message: string } | null {
  const [store, tier] = Object.entries(bought)[0] ?? []
  const message = store && tier
    ? `${listed(Object.entries(bought).map(([id, name]) => `${storeName(id)} is on ${MERCH_PLAN_NAMES[name]}`))}.`
    : 'Your plan is active.'
  const page = returnTo.value
  if (page && isOpen(page)) return { to: page.fullPath, message: `${message} You’re back where you left off.` }
  const landing = ownPage('landing')
  if (landing) return { to: landing, message }
  if (store && (page || !withCloud)) return { to: { name: 'MerchandisingChannelOverview', params: { accountId: accountId.value, channelId: store } }, message }
  return null
}

async function onApproved() {
  provisioning.value = true
  provisioningDone.value = 0
  for (let i = 0; i < provisioningSteps.length; i++) {
    await new Promise(resolve => setTimeout(resolve, 700))
    provisioningDone.value = i + 1
  }
  const order = { selections: selections.value, packages: packages.value }
  // Read before the plan changes: what the account has now leaves the order.
  const payment = {
      description: [
        ...cloudLineItems.value.map((item) => item.label),
        ...packageItems.value.map((item) => `${item.label} (${item.store})`),
        ...addOnLineItems.value.map((item) => item.label),
      ].join(', '),
      amount: totalDue.value,
      currency: resolveCurrency(currencyCode.value).code,
      card: { last4: cardNumber.value.replace(/\D/g, '').slice(-4), expiry: expiry.value },
      billingEmail: billingEmail.value.trim(),
    }
  // The page keeps showing what was bought until it is left.
  paid.value = order
  plg.activatePaidPlan({ ...order, cycle: cycleParam.value, addOns: addOns.value, payment })
  const landing = landingAfter(order.packages, Object.keys(order.selections).length > 0)
  if (landing) {
    toast.success(landing.message)
    router.replace(landing.to)
    return
  }
  // Hand the fresh plan to Da Vinci guided setup — the plan derives from the
  // purchased clouds, so there is no goal question on this path.
  const setup = useDaVinciSetupStore()
  setup.begin(accountId.value, { restart: true, entry: 'checkout' })
  router.push({
    name: 'DaVinciExperience',
    params: { accountId: accountId.value },
    query: { onboarding: 'setup', entry: 'checkout' },
  })
}
</script>

<template>
  <div class="plg-checkout">
    <header class="plg-checkout__topbar">
      <div class="d-flex align-center">
        <span class="plg-checkout__wordmark">Maropost</span>
        <v-divider vertical class="mx-3 plg-checkout__divider" />
        <v-icon size="15" class="mr-1">lock</v-icon>
        <span class="text-body-2 text-medium-emphasis">Secure checkout</span>
      </div>
      <div class="text-caption text-medium-emphasis">Powered by Chargebee</div>
    </header>

    <!-- A div, not <main>: v-main is already the page's main landmark (WCAG W-18). -->
    <div class="plg-checkout__main">
      <MpEmptyState
        v-if="!hasValidSelections"
        emphasis="prominent"
        illustration="empty-orders"
        :title="nothingToPay.title"
        :description="nothingToPay.description"
        :action-label="!nothingToPay.held ? 'Back to plans' : ownPage('landing') ? 'Continue' : 'Go to Account & Billing'"
        @action="router.push(nothingToPay.held ? (ownPage('landing') ?? { name: 'Billing', params: { accountId } }) : plansRoute)"
      />

      <div v-else class="plg-checkout__grid">
        <v-card flat border rounded="lg" class="pa-5 plg-checkout__payment">
          <div class="text-body-1 font-weight-bold mb-4">Payment details</div>

          <MpFormGrid :cols="2">
            <v-text-field
              v-model="cardholderName"
              label="Cardholder name *"
              class="mp-form-grid__full"
              :error="payInvalid('cardholderName')"
              :error-messages="payInvalid('cardholderName') ? ['Enter the name on the card'] : []"
            />
            <v-text-field
              v-model="cardNumber"
              label="Card number *"
              prepend-inner-icon="credit-card"
              class="mp-form-grid__full"
              :error="payInvalid('cardNumber')"
              :error-messages="payInvalid('cardNumber') ? ['Enter the card number'] : []"
            />
            <v-text-field
              v-model="expiry"
              label="Expiry *"
              :error="payInvalid('expiry')"
              :error-messages="payInvalid('expiry') ? ['Enter the expiry date'] : []"
            />
            <v-text-field
              v-model="cvv"
              label="CVV *"
              :error="payInvalid('cvv')"
              :error-messages="payInvalid('cvv') ? ['Enter the security code'] : []"
            />
            <v-select v-model="country" :items="['United States']" label="Country" />
            <v-text-field
              v-model="billingEmail"
              label="Billing email *"
              :error="payInvalid('billingEmail')"
              :error-messages="payInvalid('billingEmail') ? ['Enter an email for the receipt'] : []"
            />
          </MpFormGrid>

          <div class="plg-checkout__secure-note text-caption text-medium-emphasis d-flex align-center ga-2">
            <v-icon size="15">shield-check</v-icon>
            <span>Payments are processed securely by Chargebee. This is a demo — no charge will be made.</span>
          </div>

          <v-btn block color="primary" variant="flat" size="large" class="text-none mt-4" @click="pay">
            Pay {{ money(totalDue) }}
          </v-btn>
        </v-card>

        <v-card flat border rounded="lg" class="pa-5 plg-checkout__summary">
          <div class="text-body-1 font-weight-bold mb-4">Order summary</div>

          <div v-for="item in cloudLineItems" :key="item.cloud" class="summary-line">
            <span>{{ item.label }}</span>
            <span class="num">{{ money(item.price) }}</span>
          </div>
          <div v-for="item in packageItems" :key="item.channelId" class="summary-line">
            <span class="summary-line__label">
              <span>{{ item.label }}</span>
              <span class="text-caption text-medium-emphasis">{{ item.store }}</span>
            </span>
            <span class="num">{{ money(item.price) }}</span>
          </div>
          <div v-for="item in addOnLineItems" :key="item.key" class="summary-line">
            <span>{{ item.label }}</span>
            <span class="num">{{ money(item.price) }}</span>
          </div>

          <div v-if="appliedCoupon" class="summary-line">
            <span class="summary-line__label">
              <span>{{ appliedCoupon.code }}</span>
              <span class="text-caption text-medium-emphasis">{{ appliedCoupon.description }}</span>
              <button ref="couponButton" type="button" class="mp-link plg-checkout__link" @click="setCoupon(undefined)">Remove coupon</button>
            </span>
            <span class="num">−{{ money(discount) }}</span>
          </div>
          <form v-else-if="couponOpen" class="plg-checkout__coupon" @submit.prevent="applyCoupon">
            <!-- Chrome, not a form field: placeholder + aria-label keep it flush with the Apply button. -->
            <v-text-field
              v-model="couponInput"
              placeholder="Coupon code"
              aria-label="Coupon code"
              autofocus
              :error-messages="couponInvalid ? 'Invalid coupon code' : ''"
              @update:model-value="couponInvalid = false"
            />
            <v-btn type="submit" variant="outlined" color="primary" class="text-none">Apply</v-btn>
          </form>
          <button v-else ref="couponButton" type="button" class="mp-link plg-checkout__link" @click="couponOpen = true">Apply coupon</button>

          <v-divider class="my-3" />

          <div class="summary-line summary-line--total">
            <span>Total due</span>
            <span class="num">{{ money(totalDue) }}</span>
          </div>

          <div class="text-caption text-medium-emphasis mt-2">
            {{ cycleParam === 'annual' ? 'Billed annually until cancelled.' : 'Billed monthly until cancelled.' }}
          </div>
          <div v-for="note in changeNotes" :key="note" class="text-caption text-medium-emphasis mt-2">{{ note }}</div>

          <RouterLink :to="plansRoute" class="plg-checkout__back mt-4 d-inline-flex align-center text-body-2">
            &larr; Back to plans
          </RouterLink>
        </v-card>
      </div>
    </div>

    <div v-if="provisioning" class="plg-checkout__provisioning">
      <v-card flat border rounded="lg" class="pa-6 provisioning-card">
        <div v-for="(step, i) in provisioningSteps" :key="step" class="provisioning-step">
          <v-progress-circular v-if="provisioningDone <= i" aria-label="In progress" indeterminate size="20" width="2" color="primary" />
          <v-icon v-else color="success" size="20">circle-check</v-icon>
          <span :class="{ 'text-medium-emphasis': provisioningDone <= i }">{{ step }}</span>
        </div>
      </v-card>
    </div>

    <Plg3dsDialog
      v-model="dialogOpen"
      :amount-label="`Maropost purchase — ${money(totalDue)}`"
      @approved="onApproved"
    />
  </div>
</template>

<style scoped>
.plg-checkout {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: rgb(var(--v-theme-background));
  border-top: 3px solid rgb(var(--v-theme-primary));
}

.plg-checkout__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  background: rgb(var(--v-theme-surface));
}

.plg-checkout__wordmark {
  font-size: 15px;
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
}

.plg-checkout__divider {
  height: 16px;
}

.plg-checkout__main {
  flex: 1;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 48px 24px;
}

.plg-checkout__grid {
  width: 100%;
  max-width: 960px;
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 20px;
  align-items: start;
}

@media (max-width: 800px) {
  .plg-checkout__grid {
    grid-template-columns: 1fr;
  }
}

.plg-checkout__secure-note {
  margin-top: 8px;
  line-height: 1.4;
}

.summary-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  font-size: 13.5px;
  color: rgb(var(--v-theme-on-surface));
}

.summary-line--total {
  font-size: 15px;
  font-weight: 700;
}

.summary-line__label {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-2);
  min-width: 0;
}

.plg-checkout__link {
  appearance: none;
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  font-size: var(--mp-fontSize-13);
  cursor: pointer;
}

.plg-checkout__coupon {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-6);
}

.plg-checkout__coupon .v-text-field {
  flex: 1 1 auto;
  min-width: 0;
}

.plg-checkout__back {
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
  text-decoration: none;
}

.plg-checkout__back:hover {
  text-decoration: underline;
}

.plg-checkout__provisioning {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(var(--v-theme-on-surface), 0.4);
  z-index: var(--mp-zIndex-modal);
}

.provisioning-card {
  width: 100%;
  max-width: 360px;
  background: rgb(var(--v-theme-surface));
}

.provisioning-step {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  font-size: 13.5px;
}

.provisioning-step + .provisioning-step {
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
</style>
