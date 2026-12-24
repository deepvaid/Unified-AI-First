<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpPageHeader from '@/components/MpPageHeader.vue'
import PlgPlanCard from '@/components/plg/PlgPlanCard.vue'
import PlgTalkToSalesDialog from '@/components/plg/PlgTalkToSalesDialog.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useToast } from '@/composables/useToast'
import { usePlgLinks } from '@/composables/usePlgLinks'
import { useAccountsStore } from '@/stores/useAccounts'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { merchandisingChannels } from '@/utils/merchandisingChannels'
import { includes, MERCH_FEATURES, MERCH_PLAN_NAMES, type MerchFeature } from '@/plg/merchandising'
import {
  MERCH_PLANS, PACKAGE_TIERS, packageCartParam, packageLines, pausesOn, readPackageCart, SALES_LED, suggestionReason, suggestPackage, yours, type PackageCart,
} from '@/plg/merchPlans'
import { canBuy, canBuyPackage, cartNotes, needsCommerce } from '@/plg/plan'
import { activePromo, isEligible, promoSaving } from '@/plg/promo'
import { PLG_CURRENCIES, formatMoney, resolveCurrency } from '@/plg/currency'
import {
  usePlgStore,
  PLAN_CATALOG,
  ADD_ON_CATALOG,
  ANNUAL_DISCOUNT,
  addOnPrice,
  monthlyOn,
  planPrice,
  storesIn,
  type PlgCloud,
  type PlanTier,
  type PlanDef,
  type BillingCycle,
  type AddOnKey,
} from '@/stores/usePlg'

const route = useRoute()
const router = useRouter()
const plg = usePlgStore()
const accountsStore = useAccountsStore()
const links = usePlgLinks()

const accountId = computed(() => {
  const id = Array.isArray(route.params.accountId) ? route.params.accountId[0] : route.params.accountId
  return id ?? accountsStore.activeId
})

function queryValue(key: string) {
  const raw = route.query[key]
  return (Array.isArray(raw) ? raw[0] : raw) ?? undefined
}

// Prices live in USD; the chosen currency only changes how they are shown.
// A customer keeps the currency they are billed in.
const currencyCode = ref(resolveCurrency(queryValue('currency') ?? plg.active.currency).code)
const currencyItems = PLG_CURRENCIES.map(c => ({ title: c.label, value: c.code }))
function money(n: number) {
  return formatMoney(n, currencyCode.value)
}

// ── Cycle + cloud selection ────────────────────────────────────────────────
// Checkout's "Back to plans" hands the cart back in the query, so a customer
// who returns (wrong coupon, second thoughts) finds it as they left it.
// Otherwise annual leads — it is the better deal — except for a paying customer,
// who opens on the cycle they are already billed on rather than being switched.
function initialCycle(): BillingCycle {
  const fromQuery = queryValue('cycle')
  if (fromQuery === 'annual' || fromQuery === 'monthly') return fromQuery
  return plg.active.mode === 'paid' ? plg.active.cycle : 'annual'
}
const cycle = ref<BillingCycle>(initialCycle())
// The tab is in the address: a page that is closed to the account opens the plans on its own cloud (?cloud=service),
// a store's limits the packages (?tab=merchandising&store=). Without one, the first cloud that has a plan in the cart:
// "Back to plans" from checkout.
const asked = computed(() => queryValue('tab') ?? queryValue('cloud'))
const cloudKey = computed<PlgCloud>(() => (PLAN_CATALOG.find(c => c.cloud === asked.value) ?? PLAN_CATALOG.find(c => queryValue(c.cloud)) ?? PLAN_CATALOG[0]!).cloud)

// Merchandising packages are bought for a store, so they are a tab of their own beside the clouds.
const MERCH_TAB = 'merchandising'
const merchTab = computed(() => asked.value === MERCH_TAB)
const tabs = computed(() => PLAN_CATALOG.flatMap(c => [
  { label: c.name, key: c.cloud as string },
  ...(c.cloud === 'commerce' ? [{ label: 'Merchandising', key: MERCH_TAB }] : []),
]))
const activeTab = computed({
  get: () => (merchTab.value ? MERCH_TAB : cloudKey.value),
  set: (tab: string) => {
    const { cloud: _cloud, ...query } = route.query
    void router.replace({ query: { ...query, tab } })
  },
})
const activeCatalog = computed(() => merchTab.value
  ? { name: 'Merchandising', tagline: 'Search, collections and recommendations for one store. Each store has its own package.', icon: 'layout-grid' }
  : PLAN_CATALOG.find(c => c.cloud === cloudKey.value)!)
const cloudPlans = computed(() => PLAN_CATALOG.find(c => c.cloud === cloudKey.value)!.plans)

function currentTierFor(cloud: PlgCloud): PlanTier | undefined {
  return plg.active.mode === 'paid' ? plg.active.tiers[cloud] : undefined
}

/** The recommended tier carries the page's one accent — unless the customer already has it. */
function isFeatured(cloud: PlgCloud, plan: PlanDef) {
  return plan.badge === 'Most popular' && currentTierFor(cloud) !== plan.tier
}

const annualPercent = Math.round(ANNUAL_DISCOUNT * 100)

function effectiveMonthly(plan: PlanDef) {
  return monthlyOn(plan, cycle.value)
}

/** A plan with no yearly price of its own says so, or the switch to Annual looks broken on it. */
function priceCaption(plan: PlanDef) {
  if (cycle.value !== 'annual') return ''
  return monthlyOn(plan, 'annual') === plan.monthly ? 'billed annually, same price as monthly' : 'billed annually'
}

/** Any tier but the one the customer is already on can go in the cart, and that one to move it to annual. */
function canSelect(cloud: PlgCloud, tier: PlanTier) {
  return canBuy(plg.active, cloud, tier, cycle.value)
}

function selectLabel(cloud: PlgCloud, tier: PlanTier) {
  if (selections[cloud] === tier) return 'Selected'
  return currentTierFor(cloud) === tier ? 'Switch to annual' : 'Select plan'
}

// ── Cart state (local — nothing persisted until checkout) ─────────────────
const selections = reactive<Partial<Record<PlgCloud, PlanTier>>>({})
const selectedAddOns = reactive<Set<AddOnKey>>(new Set())

for (const catalog of PLAN_CATALOG) {
  const plan = catalog.plans.find(p => p.tier === queryValue(catalog.cloud))
  if (plan && canSelect(catalog.cloud, plan.tier)) selections[catalog.cloud] = plan.tier
}
// ── Merchandising packages, a store at a time ──────────────────────────────
const merch = useMerchandisingStore()
const salesChannels = useSalesChannelsStore()
const stores = computed(() => merchandisingChannels(salesChannels.channels, accountId.value))
const storeItems = computed(() => stores.value.map(s => ({ title: s.name, value: s.id })))
const storeName = (id: string) => stores.value.find(s => s.id === id)?.name ?? 'your store'
const askedStore = queryValue('store')
const storeId = ref(stores.value.some(s => s.id === askedStore) ? askedStore! : (stores.value[0]?.id ?? ''))
const storePlan = computed(() => merch.planFor(storeId.value))
const boughtPackage = computed(() => plg.active.merchandising?.[storeId.value])
/** The stores that came with the prototype have every feature with no package, so there is none to sell them. */
const hasEverything = computed(() => !!storeId.value && storePlan.value === 'enterprise' && !boughtPackage.value)

const packages = reactive<PackageCart>(readPackageCart(queryValue('merchandising'), stores.value.map(s => s.id)))
for (const [id, tier] of Object.entries(packages)) if (!canBuyPackage(plg.active, id, tier, cycle.value) || (merch.planFor(id) === 'enterprise' && !plg.active.merchandising?.[id])) delete packages[id]

function togglePackage(tier: PlanTier) {
  if (packages[storeId.value] === tier) delete packages[storeId.value]
  else packages[storeId.value] = tier
}

// What the merchant came here for, and what the store on show has set up, decide the package suggested.
const wanted = queryValue('feature')
const want = computed<MerchFeature | undefined>(() =>
  storeId.value === askedStore && wanted && wanted in MERCH_FEATURES ? (wanted as MerchFeature) : undefined)
const inUse = computed(() => (plg.signedUp(accountId.value) ? merch.inUseOf(storeId.value) : []))
const needs = computed(() => ({
  used: inUse.value,
  want: want.value,
  sessionsOver: merch.trialRanOut(storeId.value),
}))
const suggested = computed(() => {
  const tier = suggestPackage(needs.value)
  // A store on a package is not told to buy the same one, or a lower one.
  const has = boughtPackage.value ? PACKAGE_TIERS.indexOf(boughtPackage.value.tier) : -1
  return tier && PACKAGE_TIERS.indexOf(tier) > has ? tier : null
})

const packageCards = computed(() => MERCH_PLANS.map((plan) => {
  const lost = pausesOn(plan.tier, inUse.value)
  return {
    plan,
    current: boughtPackage.value?.tier === plan.tier,
    featured: suggested.value ? suggested.value === plan.tier : plan.badge === 'Most popular' && !boughtPackage.value && !hasEverything.value,
    badge: suggested.value === plan.tier ? 'Suggested for this store' : plan.badge,
    note: suggested.value === plan.tier ? suggestionReason(needs.value) : lost.length ? (lost.every(({ feature }) => !includes(storePlan.value, feature)) ? `Your ${yours(lost)} would stay paused.` : `Would pause your ${yours(lost)}.`) : '',
    salesLed: SALES_LED.includes(plan.tier),
    canSelect: !!storeId.value && !hasEverything.value && canBuyPackage(plg.active, storeId.value, plan.tier, cycle.value),
  }
}))

function packageLabel(card: { plan: PlanDef; current: boolean }) {
  if (hasEverything.value) return 'Included'
  if (packages[storeId.value] === card.plan.tier) return 'Selected'
  return card.current ? 'Switch to annual' : 'Select package'
}

/** Where the store stands now, in words, above the packages. */
const storeStands = computed(() => {
  if (hasEverything.value) return 'This demo store has every Merchandising feature, so there is nothing to buy. Sign up for a free trial to choose a package.'
  if (storePlan.value === 'trial') return 'On your free trial. Choose a package to keep it running when the trial ends.'
  if (plg.isExpired) return 'Your free trial has ended, so this store runs on Basic.'
  if (storePlan.value === 'basic') return 'On Basic, which comes with every Commerce store.'
  return `On ${MERCH_PLAN_NAMES[storePlan.value]}.`
})

const packageItems = computed(() => packageLines(packages, cycle.value, storeName))
const commerceMissing = computed(() => needsCommerce(plg.active, selections, packages))
/** The lowest Commerce plan with room for the stores in the order. */
const commerceToAdd = computed(() => {
  const plans = PLAN_CATALOG.find(c => c.cloud === 'commerce')!.plans
  return plans.find(p => storesIn(p.tier) >= Object.keys(packages).length) ?? plans[plans.length - 1]!
})
async function addCommerce() {
  selections.commerce = commerceToAdd.value.tier
  // Its own button is gone: the keyboard goes on from the order's title, not from the first Remove.
  await nextTick()
  summary.value?.querySelector<HTMLElement>('.plans-summary__title')?.focus()
}

/** Commerce with no package in the order: what the stores get, and what would pause on it. */
const basicLine = computed(() => {
  if (!selections.commerce || !plg.signedUp(accountId.value) || packageItems.value.length || Object.keys(plg.active.merchandising ?? {}).length) return null
  const lost = stores.value.flatMap(s => pausesOn('basic', merch.inUseOf(s.id)))
  return { lost: lost.length ? `Basic pauses your ${yours(lost)}, kept for when you upgrade.` : '' }
})

for (const key of (queryValue('addons') ?? '').split(',')) {
  const def = ADD_ON_CATALOG.find(a => a.key === key && a.monthly !== null)
  if (def && !plg.active.addOns.includes(def.key)) selectedAddOns.add(def.key)
}

function selectTier(cloud: PlgCloud, tier: PlanTier) {
  if (selections[cloud] === tier) delete selections[cloud]
  else selections[cloud] = tier
}

// Back on Monthly, a plan picked only to move it to annual is the plan the customer has.
watch(cycle, () => {
  for (const [cloud, tier] of Object.entries(selections) as [PlgCloud, PlanTier][]) {
    if (!canSelect(cloud, tier)) delete selections[cloud]
  }
  for (const [id, tier] of Object.entries(packages)) if (!canBuyPackage(plg.active, id, tier, cycle.value)) delete packages[id]
})

function toggleAddOn(key: AddOnKey) {
  if (selectedAddOns.has(key)) selectedAddOns.delete(key)
  else selectedAddOns.add(key)
}

// ── Order summary ───────────────────────────────────────────────────────────
const cloudLineItems = computed(() =>
  (Object.entries(selections) as [PlgCloud, PlanTier][]).map(([cloud, tier]) => {
    const catalog = PLAN_CATALOG.find(c => c.cloud === cloud)!
    const plan = catalog.plans.find(p => p.tier === tier)!
    return {
      cloud,
      tier,
      label: `${catalog.name} — ${plan.name}`,
      price: planPrice(plan, cycle.value),
    }
  }),
)

const addOnLineItems = computed(() =>
  [...selectedAddOns].map((key) => {
    const def = ADD_ON_CATALOG.find(a => a.key === key)!
    return {
      key,
      label: def.name,
      price: addOnPrice(def.monthly ?? 0, cycle.value),
    }
  }),
)

const hasSelections = computed(() => cloudLineItems.value.length > 0 || packageItems.value.length > 0)
/** For a paying customer: what this order changes, and what it leaves alone. */
const changeNotes = computed(() => cartNotes(plg.active, selections, cycle.value, packages, storeName))

const total = computed(
  () =>
    cloudLineItems.value.reduce((sum, i) => sum + i.price, 0) +
    packageItems.value.reduce((sum, i) => sum + i.price, 0) +
    addOnLineItems.value.reduce((sum, i) => sum + i.price, 0),
)

// ── Black Friday offer ──────────────────────────────────────────────────────
// Two Chargebee coupons, one per billing cycle. The page picks the one that
// matches the cart, so the customer never chooses between two codes — a wrong
// one only earns Chargebee's bare "Invalid coupon code".
// `?promo=auto` previews the target: Chargebee applies the code itself.
const toast = useToast()
const promo = activePromo()
const autoApply = computed(() => queryValue('promo') === 'auto')
const coupon = computed(() => promo?.coupons[cycle.value] ?? null)

function hasOffer(cloud: PlgCloud, plan: PlanDef) {
  return !!promo && isEligible(promo, { cloud, tier: plan.tier }) && canSelect(cloud, plan.tier)
}

// The exclusions are said where the customer is looking: on the tab of a cloud
// the codes don't cover, and on the one tier they skip in a cloud they do.
const cloudInOffer = computed(() => !!promo && !merchTab.value && promo.eligibleClouds.includes(cloudKey.value))
function isExcludedTier(cloud: PlgCloud, plan: PlanDef) {
  return cloudInOffer.value && !!promo && promo.excludedTiers.includes(plan.tier) && canSelect(cloud, plan.tier)
}

// Both codes are on show from arrival, each on its own period's line. Only the
// selected period's code is emphasised and copyable, so there is still exactly
// one code to act on.
const bandTerms = computed(() =>
  promo
    ? [
        { cycle: 'annual', label: 'Annual', term: '12 months', aside: `usually ${annualPercent}%`, code: promo.coupons.annual.code },
        { cycle: 'monthly', label: 'Monthly', term: `${promo.coupons.monthly.invoices} invoices`, aside: '', code: promo.coupons.monthly.code },
      ]
    : [],
)

function offerMonthly(plan: PlanDef) {
  return effectiveMonthly(plan) * (1 - (coupon.value?.percentOff ?? 0))
}

// The main price on a card is always what checkout charges by default: the
// regular price while the code is manual, the offer price once it is automatic.
function offerLine(plan: PlanDef) {
  if (!coupon.value) return ''
  const annual = cycle.value === 'annual'
  const invoices = coupon.value.invoices
  if (autoApply.value) {
    return `${annual ? 'First year' : `First ${invoices} invoices`} · then ${money(effectiveMonthly(plan))}/mo`
  }
  return `${money(offerMonthly(plan))}/mo with code · ${annual ? 'first year' : `${invoices} invoices`}`
}

const saving = computed(() => (promo ? promoSaving(promo, cloudLineItems.value, cycle.value) : 0))
const offerApplies = computed(() => saving.value > 0)
const offerTotal = computed(() => total.value - saving.value)
const offerMissed = computed(() => !!promo && hasSelections.value && !offerApplies.value)
const hasUndiscounted = computed(
  () => !!promo && (cloudLineItems.value.some(i => !isEligible(promo, i)) || packageItems.value.length > 0 || addOnLineItems.value.length > 0),
)
const showCode = computed(() => offerApplies.value && !autoApply.value)

// The offer in numbers: what it costs now, what it costs afterwards, what it saves.
const offerHeadline = computed(() => {
  if (!coupon.value) return ''
  return cycle.value === 'annual'
    ? `${money(offerTotal.value)} for your first year`
    : `${money(offerTotal.value)} × first ${coupon.value.invoices} invoices`
})
const afterLabel = computed(() =>
  cycle.value === 'annual' ? 'Renews at' : `Then, from invoice ${(coupon.value?.invoices ?? 0) + 1}`,
)
const afterValue = computed(() => `${money(total.value)}/${cycle.value === 'annual' ? 'yr' : 'mo'}`)
const saveAmount = computed(() => money(saving.value * (coupon.value?.invoices ?? 1)))
const EXCLUDED_NOTE = 'Build, Retail, Merchandising and add-ons excluded'
const summaryFootnote = computed(() =>
  [
    'Excl. taxes',
    autoApply.value && offerApplies.value && 'Discount applied at checkout',
    autoApply.value && offerApplies.value && hasUndiscounted.value && EXCLUDED_NOTE,
  ]
    .filter(Boolean)
    .join(' · '),
)
const pasteNote = computed(() =>
  ['Paste in Apply coupon at checkout', hasUndiscounted.value && EXCLUDED_NOTE].filter(Boolean).join(' · '),
)

// The switcher says what each cycle is worth, so the choice is made on the deal.
// On a phone the badges drop to the figure alone; the band above has the terms.
const { smAndDown } = useDisplay()
const cycleItems = computed(() => {
  // The offer is not for Merchandising, whose yearly prices are its own.
  if (merchTab.value) {
    return [
      { value: 'annual', label: 'Annual', badge: `up to −${annualPercent}%` },
      { value: 'monthly', label: 'Monthly' },
    ]
  }
  if (!promo) {
    return [
      { value: 'annual', label: 'Annual', badge: `−${annualPercent}%` },
      { value: 'monthly', label: 'Monthly' },
    ]
  }
  const off = `−${promo.headlinePercent}%`
  return [
    { value: 'annual', label: 'Annual', badge: smAndDown.value ? off : `${off} · 12 mo` },
    {
      value: 'monthly',
      label: 'Monthly',
      badge: smAndDown.value ? off : `${off} · ${promo.coupons.monthly.invoices} invoices`,
    },
  ]
})

function setCycle(value: string | null) {
  if (value === 'annual' || value === 'monthly') cycle.value = value
}

const dueNow = computed(() => (autoApply.value ? offerTotal.value : total.value))
const copied = ref(false)
const copyFailed = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

// A code copied before the customer switched billing cycle is the wrong code.
watch(coupon, () => {
  copied.value = false
  copyFailed.value = false
})

async function copyCode() {
  if (!coupon.value) return false
  try {
    await navigator.clipboard.writeText(coupon.value.code)
  } catch {
    copyFailed.value = true
    toast.error("Couldn't copy the code. Select it and copy it, then continue.")
    return false
  }
  copied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => (copied.value = false), 2000)
  return true
}

async function copyFromBlock() {
  if (await copyCode()) toast.success('Code copied')
}

// A removed line takes its Remove button with it: the keyboard goes to the next one, or to the summary's title.
const summary = ref<HTMLElement | null>(null)
async function focusSummary() {
  await nextTick()
  const next = summary.value?.querySelector<HTMLElement>('.summary-line__remove')
  ;(next ?? summary.value?.querySelector<HTMLElement>('.plans-summary__title'))?.focus()
}

function removeCloud(cloud: PlgCloud) {
  delete selections[cloud]
  void focusSummary()
}

function removePackage(id: string) {
  delete packages[id]
  void focusSummary()
}

function removeAddOn(key: AddOnKey) {
  selectedAddOns.delete(key)
  void focusSummary()
}

/** What the discount line takes off. On annual it comes on top of the annual price, so it is not the headline figure. */
const discountLabel = computed(() => {
  if (!promo || !coupon.value) return ''
  return cycle.value === 'annual' ? `Black Friday, extra ${coupon.value.percentOff * 100}% off` : `Black Friday −${promo.headlinePercent}%`
})

const checkoutLabel = computed(() => {
  if (showCode.value && !copyFailed.value) return 'Copy code and continue'
  return hasSelections.value ? `Continue to checkout · ${money(dueNow.value)}` : 'Continue to checkout'
})

// Leaving is the moment the clipboard has to be right, so the button copies the
// current code itself. If the browser refuses, the customer stays here with the
// code on screen and the next click simply continues.
async function onCheckout() {
  if (!hasSelections.value || commerceMissing.value) return
  if (showCode.value && coupon.value && !copyFailed.value) {
    if (!(await copyCode())) return
    toast.success(`${coupon.value.code} copied. Paste it into Apply coupon at checkout.`)
  }
  continueToCheckout()
}

async function continueToCheckout() {
  const query: Record<string, string> = { cycle: cycle.value }
  if (currencyCode.value !== resolveCurrency(plg.active.currency).code) query.currency = currencyCode.value
  for (const [cloud, tier] of Object.entries(selections)) {
    if (tier) query[cloud] = tier
  }
  if (selectedAddOns.size) query.addons = [...selectedAddOns].join(',')
  if (packageItems.value.length) query.merchandising = packageCartParam(packages)
  // Back to plans opens on the same tab and store, and paying returns to the page the merchant came from.
  query.tab = activeTab.value
  if (merchTab.value && storeId.value) query.store = storeId.value
  for (const key of ['feature', 'return'] as const) {
    const value = queryValue(key)
    if (value) query[key] = value
  }
  if (autoApply.value) {
    query.promo = 'auto'
    if (offerApplies.value && coupon.value) query.coupon = coupon.value.code
  }
  // The order goes in this page's address too, so the browser's Back finds it as it was left.
  const { coupon: _coupon, ...order } = query
  await router.replace({ query: order })
  router.push(links.checkout(accountId.value, query))
}

const salesOpen = ref(false)
</script>

<template>
  <div class="plans-view">
    <MpPageHeader
      title="Subscription plans"
      subtitle="Pick the plan that fits. Upgrade anytime."
    />

    <section v-if="promo" class="promo-band" :aria-label="promo.name">
      <div class="promo-band__lead">
        <div class="promo-band__eyebrow">{{ promo.name }}</div>
        <div class="promo-band__figure">{{ promo.headlinePercent }}% off</div>
      </div>
      <ul class="promo-band__terms">
        <li
          v-for="t in bandTerms"
          :key="t.cycle"
          class="promo-band__term"
          :class="{ 'promo-band__term--active': t.cycle === cycle }"
        >
          <div class="promo-band__term-text">
            <div>
              <strong>{{ t.label }}</strong> · {{ t.term }}
              <span v-if="t.aside" class="promo-band__aside">· {{ t.aside }}</span>
            </div>
            <div v-if="!autoApply">
              <span class="d-sr-only">{{ t.label }} code: </span>
              <code>{{ t.code }}</code>
            </div>
          </div>
          <v-btn
            v-if="!autoApply && t.cycle === cycle"
            variant="flat"
            class="text-none promo-band__copy"
            :prepend-icon="copied ? 'check' : 'copy'"
            :aria-label="copied ? `Code ${t.code} copied` : `Copy code ${t.code}`"
            @click="copyFromBlock"
          >
            {{ copied ? 'Copied' : 'Copy' }}
          </v-btn>
        </li>
      </ul>
      <div class="promo-band__meta">
        <span class="promo-band__deadline">
          <v-icon size="14">clock</v-icon>
          Ends {{ promo.endsLabel }}
        </span>
        <span>Not on Build, Retail Cloud, Merchandising or add-ons</span>
        <span v-if="autoApply">Applied at checkout</span>
      </div>
    </section>

    <div class="plans-controls">
      <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Plan clouds" class="plans-controls__tabs" />
      <!-- Chrome, not a form field: aria-label and no visible label keep it flush
           with the switcher, so hide-details is deliberate (nothing to validate). -->
      <v-select
        v-model="currencyCode"
        :items="currencyItems"
        aria-label="Currency"
        hide-details
        class="plans-controls__currency"
      />
      <MpSegmentedControl
        :model-value="cycle"
        :items="cycleItems"
        ariaLabel="Billing period"
        @update:model-value="setCycle"
      />
    </div>

    <v-row>
      <!-- Main column -->
      <v-col cols="12" lg="8">
        <div class="cloud-header d-flex align-center ga-3 mb-4">
          <v-avatar color="primary" variant="tonal" size="44" rounded="lg" class="flex-shrink-0">
            <v-icon size="22">{{ activeCatalog.icon }}</v-icon>
          </v-avatar>
          <div class="min-width-0">
            <div class="cloud-header__name">{{ activeCatalog.name }}</div>
            <div class="text-body-2 text-medium-emphasis">{{ activeCatalog.tagline }}</div>
          </div>
        </div>

        <div v-if="promo && !cloudInOffer" class="text-body-2 text-medium-emphasis mb-4">
          The {{ promo.name }} doesn't apply to {{ activeCatalog.name }}.
        </div>

        <template v-if="merchTab">
          <MpAlert v-if="!stores.length" tone="info" class="mb-4">
            A package is for a store, and this account has none yet. Merchandising Basic comes with every Commerce store.
            <template #actions>
              <v-btn v-if="plg.active.mode === 'paid' && plg.active.tiers.commerce" variant="text" size="small" class="text-none" :to="links.newStore(accountId)">Create a store</v-btn>
              <v-btn v-else variant="text" size="small" class="text-none" @click="activeTab = 'commerce'">See Commerce plans</v-btn>
            </template>
          </MpAlert>
          <div v-else class="plans-store mb-4">
            <v-select v-if="stores.length > 1" v-model="storeId" :items="storeItems" label="Store" class="plans-store__select" />
            <div class="min-width-0">
              <div v-if="stores.length === 1" class="text-body-2 font-weight-bold">{{ stores[0]!.name }}</div>
              <div class="text-body-2 text-medium-emphasis">{{ storeStands }}</div>
            </div>
          </div>
        </template>

        <MpSectionHeader :title="merchTab ? 'Choose a package' : 'Choose a plan'" :heading-level="3" class="mb-3" />

        <div class="plan-grid-room">
        <div v-if="merchTab" class="plan-grid">
          <PlgPlanCard
            v-for="card in packageCards"
            :key="card.plan.tier"
            :name="card.plan.name"
            :badge="card.badge"
            :price="money(effectiveMonthly(card.plan))"
            :caption="priceCaption(card.plan)"
            :features="card.plan.features"
            :current="card.current"
            :featured="card.featured"
          >
            <template v-if="card.note" #note>
              <div class="plan-card__note">{{ card.note }}</div>
            </template>
            <template #action>
              <v-btn v-if="card.current && !card.canSelect" variant="tonal" color="primary" block disabled class="text-none">Current plan</v-btn>
              <v-btn v-else-if="card.salesLed" variant="outlined" color="primary" block class="text-none" :aria-label="`Talk to sales about ${card.plan.name}`" @click="salesOpen = true">
                Talk to sales
              </v-btn>
              <v-btn
                v-else
                :variant="packages[storeId] === card.plan.tier ? 'tonal' : 'flat'"
                color="primary"
                block
                class="text-none"
                :disabled="!card.canSelect"
                :aria-pressed="packages[storeId] === card.plan.tier"
                :aria-label="`${packageLabel(card)}: ${card.plan.name}`"
                @click="togglePackage(card.plan.tier)"
              >
                {{ packageLabel(card) }}
              </v-btn>
            </template>
          </PlgPlanCard>
        </div>

        <div v-else class="plan-grid">
          <PlgPlanCard
            v-for="plan in cloudPlans"
            :key="plan.tier"
            :name="plan.name"
            :badge="plan.badge"
            :price="money(effectiveMonthly(plan))"
            :caption="priceCaption(plan)"
            :features="plan.features"
            :current="currentTierFor(cloudKey) === plan.tier"
            :featured="isFeatured(cloudKey, plan)"
          >
            <template v-if="autoApply && hasOffer(cloudKey, plan)" #price>
              <s class="plan-card__was"><span class="d-sr-only">Regular price </span>{{ money(plan.monthly) }}</s>
              {{ money(offerMonthly(plan)) }}<span class="plan-card__unit">/mo</span>
              <v-chip v-if="promo" size="small" color="success" variant="tonal" class="ml-2">Save {{ promo.headlinePercent }}%</v-chip>
            </template>
            <template #note>
              <div
                v-if="hasOffer(cloudKey, plan)"
                class="plan-card__offer"
                :class="autoApply ? 'text-medium-emphasis' : 'text-primary'"
              >
                <v-icon v-if="!autoApply" size="14">tag</v-icon>
                <span>{{ offerLine(plan) }}</span>
              </div>
              <div v-else-if="isExcludedTier(cloudKey, plan)" class="plan-card__offer text-medium-emphasis">
                <span>Offer not included</span>
              </div>
            </template>
            <template #action>
              <v-btn v-if="!canSelect(cloudKey, plan.tier)" variant="tonal" color="primary" block disabled class="text-none">Current plan</v-btn>
              <v-btn
                v-else
                :variant="selections[cloudKey] === plan.tier ? 'tonal' : 'flat'"
                color="primary"
                block
                class="text-none"
                :aria-label="`${selectLabel(cloudKey, plan.tier)}: ${plan.name}`"
                @click="selectTier(cloudKey, plan.tier)"
              >
                {{ selectLabel(cloudKey, plan.tier) }}
              </v-btn>
            </template>
          </PlgPlanCard>
        </div>
        </div>

        <v-card flat border rounded="lg" class="pa-4 mt-6">
          <MpSectionHeader title="Add-ons" />
          <div class="addon-list">
            <div v-for="addOn in ADD_ON_CATALOG" :key="addOn.key" class="addon-row">
              <v-avatar color="primary" variant="tonal" size="38" rounded="lg" class="flex-shrink-0">
                <v-icon size="18">{{ addOn.icon }}</v-icon>
              </v-avatar>
              <div class="addon-row__copy min-width-0 flex-grow-1">
                <div class="addon-row__name">{{ addOn.name }}</div>
                <div class="text-caption text-medium-emphasis">{{ addOn.description }}</div>
              </div>
              <div class="addon-row__action flex-shrink-0">
                <v-btn
                  v-if="addOn.monthly === null"
                  variant="outlined"
                  size="small"
                  color="primary"
                  class="text-none"
                  @click="salesOpen = true"
                >
                  Talk to sales
                </v-btn>
                <v-chip v-else-if="plg.active.addOns.includes(addOn.key)" size="small" color="success" variant="tonal">
                  Active
                </v-chip>
                <div v-else class="d-flex align-center ga-3">
                  <span class="text-caption text-medium-emphasis">{{ money(addOn.monthly) }}/mo</span>
                  <v-btn
                    :variant="selectedAddOns.has(addOn.key) ? 'tonal' : 'outlined'"
                    :color="selectedAddOns.has(addOn.key) ? 'primary' : undefined"
                    size="small"
                    class="text-none"
                    @click="toggleAddOn(addOn.key)"
                  >
                    {{ selectedAddOns.has(addOn.key) ? 'Added' : '+ Add' }}
                  </v-btn>
                </div>
              </div>
            </div>
          </div>
        </v-card>
      </v-col>

      <!-- Order summary rail -->
      <v-col cols="12" lg="4">
        <div ref="summary" class="plans-rail">
          <v-card flat border rounded="lg" class="pa-4 mb-4">
            <div class="d-flex align-center justify-space-between mb-3">
              <div class="plans-summary__title text-body-2 font-weight-bold" tabindex="-1">Order summary</div>
              <v-chip size="small" variant="tonal">
                {{ cycle === 'annual' ? 'Billed annually' : 'Billed monthly' }}
              </v-chip>
            </div>

            <div v-if="!hasSelections" class="plans-summary__empty text-medium-emphasis text-body-2">
              Your plan appears here.
            </div>

            <template v-else>
              <div v-for="item in cloudLineItems" :key="item.cloud" class="summary-line">
                <span class="summary-line__label">
                  <span>{{ item.label }}</span>
                  <button
                    type="button"
                    class="mp-link summary-line__remove"
                    :aria-label="`Remove ${item.label}`"
                    @click="removeCloud(item.cloud)"
                  >
                    Remove
                  </button>
                </span>
                <span class="num">{{ money(item.price) }}</span>
              </div>
              <div v-for="item in packageItems" :key="item.channelId" class="summary-line">
                <span class="summary-line__label">
                  <span>{{ item.label }}</span>
                  <span class="text-caption text-medium-emphasis">{{ item.store }}</span>
                  <button
                    type="button"
                    class="mp-link summary-line__remove"
                    :aria-label="`Remove ${item.label}, ${item.store}`"
                    @click="removePackage(item.channelId)"
                  >
                    Remove
                  </button>
                </span>
                <span class="num">{{ money(item.price) }}</span>
              </div>
              <div v-if="basicLine" class="summary-line">
                <span class="summary-line__label">
                  <span>Merchandising — Basic</span>
                  <span class="text-caption text-medium-emphasis">Included with every store. {{ basicLine.lost }}</span>
                </span>
                <span class="num">{{ money(0) }}</span>
              </div>
              <div v-for="item in addOnLineItems" :key="item.key" class="summary-line">
                <span class="summary-line__label">
                  <span>{{ item.label }}</span>
                  <button
                    type="button"
                    class="mp-link summary-line__remove"
                    :aria-label="`Remove ${item.label}`"
                    @click="removeAddOn(item.key)"
                  >
                    Remove
                  </button>
                </span>
                <span class="num">{{ money(item.price) }}</span>
              </div>
              <div v-if="promo && offerApplies && autoApply" class="summary-line text-primary">
                <span>{{ discountLabel }}</span>
                <span class="num">−{{ money(saving) }}</span>
              </div>
              <v-divider class="my-3" />
              <div class="summary-line summary-line--total">
                <span>Due today</span>
                <span class="num">{{ money(dueNow) }}</span>
              </div>
              <div v-if="cycle === 'annual'" class="summary-line summary-line--meta">
                <span>Per month</span>
                <span class="num">{{ money(dueNow / 12) }}</span>
              </div>
              <template v-if="offerApplies && autoApply">
                <div class="summary-line summary-line--meta">
                  <span>{{ afterLabel }}</span>
                  <span class="num">{{ afterValue }}</span>
                </div>
                <div class="summary-line summary-line--meta text-success">
                  <span>You save</span>
                  <span class="num">{{ saveAmount }}</span>
                </div>
              </template>
              <div class="text-caption text-medium-emphasis mt-2">{{ summaryFootnote }}</div>
              <div v-for="note in changeNotes" :key="note" class="text-caption text-medium-emphasis mt-2">{{ note }}</div>
              <div v-if="offerMissed" class="text-caption text-medium-emphasis mt-2">
                Offer applies to Essential and above on Marketing, Commerce and Service Cloud.
              </div>

              <div v-if="promo && coupon && showCode" class="offer-block">
                <div class="offer-block__eyebrow">{{ promo.name }}</div>
                <div class="offer-block__headline">{{ offerHeadline }}</div>
                <div class="offer-block__row">
                  <span>You save</span>
                  <span>{{ saveAmount }}</span>
                </div>
                <div class="offer-block__row">
                  <span>{{ afterLabel }}</span>
                  <span>{{ afterValue }}</span>
                </div>
                <div class="offer-block__code">
                  <code>{{ coupon.code }}</code>
                  <v-btn
                    variant="text"
                    color="primary"
                    class="text-none"
                    :prepend-icon="copied ? 'check' : 'copy'"
                    :aria-label="copied ? `Code ${coupon.code} copied` : `Copy code ${coupon.code}`"
                    @click="copyFromBlock"
                  >
                    {{ copied ? 'Copied' : 'Copy' }}
                  </v-btn>
                </div>
                <div class="offer-block__note">
                  <span>{{ pasteNote }}</span>
                  <v-tooltip
                    v-if="cycle === 'monthly'"
                    text="Your first invoice may cover only part of a month."
                    location="top"
                  >
                    <template #activator="{ props: tip }">
                      <button
                        v-bind="tip"
                        type="button"
                        class="offer-block__info"
                        aria-label="Your first invoice may cover only part of a month."
                      >
                        <v-icon size="14">info</v-icon>
                      </button>
                    </template>
                  </v-tooltip>
                </div>
              </div>
            </template>

            <MpAlert v-if="commerceMissing" tone="warning" class="mt-4">
              A Merchandising package runs on a Commerce store. Add a Commerce plan to continue.
              <template #actions>
                <v-btn variant="text" size="small" class="text-none" @click="addCommerce">
                  Add Commerce {{ commerceToAdd.name }}, {{ money(planPrice(commerceToAdd, cycle)) }}/{{ cycle === 'annual' ? 'yr' : 'mo' }}
                </v-btn>
              </template>
            </MpAlert>

            <v-btn
              block
              color="primary"
              variant="flat"
              class="text-none mt-4"
              :disabled="!hasSelections || commerceMissing"
              @click="onCheckout"
            >
              {{ checkoutLabel }}
            </v-btn>
            <div class="plans-secure text-caption text-medium-emphasis">
              <v-icon size="14">lock</v-icon>
              Secure payment via Chargebee
            </div>
          </v-card>

          <v-card flat border rounded="lg" class="pa-4">
            <div class="text-body-2 font-weight-bold mb-3">What happens next?</div>
            <ol v-if="coupon && showCode" class="next-steps">
              <li>Continue to checkout.</li>
              <li>Paste <strong>{{ coupon.code }}</strong> in Apply coupon.</li>
              <li>Pay securely via Chargebee.</li>
            </ol>
            <ul v-else class="next-steps">
              <li>Review billing details.</li>
              <li>Pay securely via Chargebee.</li>
              <li>New limits apply instantly.</li>
            </ul>
          </v-card>
        </div>
      </v-col>
    </v-row>

    <v-card flat border rounded="lg" class="need-help-card mt-6 pa-4 d-flex align-center ga-4">
      <v-avatar color="primary" variant="tonal" size="44" rounded="lg" class="flex-shrink-0">
        <v-icon size="22">circle-help</v-icon>
      </v-avatar>
      <div class="flex-grow-1 min-width-0">
        <div class="need-help-card__title">Need help?</div>
        <div class="text-body-2 text-medium-emphasis">Have questions about our plans? Our team is here to help.</div>
      </div>
      <div class="d-flex ga-2 flex-shrink-0">
        <v-btn color="primary" variant="flat" class="text-none" @click="salesOpen = true">Talk to sales</v-btn>
      </div>
    </v-card>

    <PlgTalkToSalesDialog v-model="salesOpen" />
  </div>
</template>

<style scoped>
.plans-view {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

/* ── Promo band ─────────────────────────────────────────────── */
/* A promotion, not a notice: the ink panel pair, one accent for the figure. */
.promo-band {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-16) var(--mp-space-32);
  margin-bottom: var(--mp-space-20);
  padding: var(--mp-space-20) var(--mp-space-24);
  border-radius: var(--mp-component-card-radius);
  background: var(--ink-panel-bg);
  color: var(--ink-panel-fg);
}

.promo-band__eyebrow {
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-eyebrow);
  text-transform: uppercase;
  color: var(--ink-panel-muted-fg);
}

.promo-band__figure {
  font-size: var(--mp-fontSize-40);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.05;
  letter-spacing: var(--mp-letterSpacing-tight);
  color: var(--ink-panel-accent);
}

/* One tile per billing period, side by side. The selected period's tile is
   outlined in the accent and carries Copy; the other stays readable but quiet,
   so there is one code to act on. Tiles are tints of the panel's own ink, so
   they follow the panel in either theme. */
.promo-band__terms {
  flex: 1 1 480px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-12);
  margin: 0;
  padding: 0;
  list-style: none;
}

.promo-band__term {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  min-height: var(--mp-space-64);
  padding: var(--mp-space-10) var(--mp-space-12) var(--mp-space-10) var(--mp-space-16);
  border: 1px solid var(--ink-panel-border);
  border-radius: var(--mp-radius-12);
  background: color-mix(in srgb, var(--ink-panel-fg) 4%, transparent);
  color: var(--ink-panel-muted-fg);
  font-size: var(--mp-fontSize-13);
}

.promo-band__term--active {
  border-color: var(--ink-panel-accent);
  background: color-mix(in srgb, var(--ink-panel-fg) 10%, transparent);
  color: var(--ink-panel-fg);
}

.promo-band__term-text {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
  min-width: 0;
}

.promo-band__term strong {
  font-weight: var(--mp-fontWeight-semibold);
}

.promo-band__term code {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-wide);
  user-select: all;
}

/* The one filled control on the panel: the accent as surface, the panel's own
   ground as its ink. */
.promo-band__copy {
  flex-shrink: 0;
  background: var(--ink-panel-accent);
  color: var(--ink-panel-bg);
}

@media (max-width: 720px) {
  .promo-band__terms {
    grid-template-columns: minmax(0, 1fr);
  }
}

.promo-band__aside {
  color: var(--ink-panel-muted-fg);
}

.promo-band__meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  color: var(--ink-panel-muted-fg);
}

.promo-band__deadline {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  padding: var(--mp-space-4) var(--mp-space-10);
  border: 1px solid var(--ink-panel-border);
  border-radius: var(--mp-radius-full);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--ink-panel-fg);
}

/* ── Cloud tabs + billing period ────────────────────────────── */
/* The period applies to every cloud, so it shares the tab row and sits right
   above the prices it changes. */
.plans-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12) var(--mp-space-24);
  margin-bottom: var(--mp-space-16);
}

.plans-controls__currency {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) + var(--mp-space-32));
  /* Hugs the billing switcher rather than floating mid-row. */
  margin-left: auto;
}

.plans-controls__tabs {
  flex: 1 1 auto;
  min-width: 0;
}

.plans-secure {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-6);
  margin-top: var(--mp-space-12);
}

.cloud-header__name {
  font-size: 16px;
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
}

/* ── Tier cards ─────────────────────────────────────────────── */
/* Four tiers in a row where there is room for them, else two by two, else one: never three and one. */
.plan-grid-room {
  container: plan-grid / inline-size;
}

.plan-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--mp-space-12);
}

@container plan-grid (min-width: 460px) {
  .plan-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container plan-grid (min-width: 820px) {
  .plan-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.plan-card__unit {
  font-size: 13px;
  font-weight: 500;
  color: rgb(var(--v-theme-on-surface-variant));
}

.plan-card__was {
  margin-right: var(--mp-space-4);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  color: rgb(var(--v-theme-on-surface-variant));
}

.plan-card__offer {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-6);
  margin-top: var(--mp-space-8);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.4;
}

/* What a package would mean for the store: the reason it is suggested, or what it would pause. */
.plan-card__note {
  margin-top: var(--mp-space-8);
  font-size: var(--mp-fontSize-12);
  line-height: 1.4;
  color: rgb(var(--v-theme-on-surface-variant));
}

.plans-store {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--mp-space-8) var(--mp-space-16);
}

.plans-store__select {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
}

.plan-card__offer .v-icon {
  flex-shrink: 0;
  margin-top: var(--mp-space-2);
}

/* ── Add-ons ────────────────────────────────────────────────── */
.addon-list {
  display: flex;
  flex-direction: column;
}

.addon-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 2px;
}

.addon-row + .addon-row {
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.addon-row__name {
  font-size: 13.5px;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

/* ── Order summary rail ─────────────────────────────────────── */
.plans-rail {
  display: flex;
  flex-direction: column;
}

@media (min-width: 1280px) {
  .plans-rail {
    position: sticky;
    top: 80px;
  }
}

.plans-summary__empty {
  padding: 24px 0;
  text-align: center;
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

.summary-line--meta {
  padding: var(--mp-space-2) 0;
  font-size: var(--mp-fontSize-13);
  color: rgb(var(--v-theme-on-surface-variant));
}

.summary-line--meta.text-success {
  font-weight: var(--mp-fontWeight-semibold);
}

.summary-line__label {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--mp-space-2);
  min-width: 0;
}

.summary-line__remove {
  appearance: none;
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  font-size: var(--mp-fontSize-12);
  cursor: pointer;
}

/* ── Offer block ────────────────────────────────────────────── */
/* Sits between the total and the button, so the code is the last thing read
   before leaving. A painted surface declares its foreground — the block on the
   accent container pair, the code well on the surface pair. */
.offer-block {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-6);
  margin-top: var(--mp-space-16);
  padding: var(--mp-component-card-paddingCompact);
  border-radius: var(--mp-radius-12);
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.offer-block__eyebrow {
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-eyebrow);
  text-transform: uppercase;
}

.offer-block__headline {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.4;
}

.offer-block__row,
.offer-block__note {
  display: flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  line-height: 1.5;
}

.offer-block__row {
  justify-content: space-between;
}

.offer-block__info {
  display: inline-flex;
  appearance: none;
  padding: 0;
  border: 0;
  border-radius: var(--mp-radius-full);
  background: transparent;
  color: inherit;
  cursor: help;
}

.offer-block__info:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.offer-block__code {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
  margin-block: var(--mp-space-4);
  padding-inline: var(--mp-space-12) var(--mp-space-4);
  border-radius: var(--mp-component-input-radius);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
}

.offer-block__code code {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: var(--mp-letterSpacing-wide);
  user-select: all;
}

.next-steps {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
  color: rgb(var(--v-theme-on-surface-variant));
}

/* ── Need help ──────────────────────────────────────────────── */
.need-help-card__title {
  font-size: 15px;
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
}

@media (max-width: 600px) {
  .need-help-card {
    flex-wrap: wrap;
  }

  .need-help-card > div:last-child {
    width: 100%;
  }

  .need-help-card .v-btn {
    flex: 1;
  }
}
</style>
