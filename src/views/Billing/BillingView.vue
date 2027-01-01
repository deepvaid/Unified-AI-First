<script setup lang="ts">
import { useAccountRecords } from '@/composables/useAccountRecords'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import BillingPlanRow from '@/components/billing/BillingPlanRow.vue'
import MaropayMethodMark from '@/components/maropay/MaropayMethodMark.vue'
import PlgTalkToSalesDialog from '@/components/plg/PlgTalkToSalesDialog.vue'
import { usePlgLinks } from '@/composables/usePlgLinks'
import { useAccountsStore } from '@/stores/useAccounts'
import {
  usePlgStore,
  PLAN_CATALOG,
  ADD_ON_CATALOG,
  addOnPrice,
  planPrice,
  tierRank,
  type BillingCycle,
  type PlgCloud,
  type PlanTier,
  type AddOnDef,
  type AddOnKey,
} from '@/stores/usePlg'
import { TRIAL_CLOUDS, cloudRenewals, listed, packageEnds, paidClouds, renewals, termOf } from '@/plg/plan'
import { MERCH_PLAN_NAMES, MERCH_SESSIONS, includes, type MerchTier } from '@/plg/merchandising'
import { PACKAGE_LINES, PACKAGE_TIERS, packageDef, pausesOn } from '@/plg/merchPlans'
import { merchandisingChannels } from '@/utils/merchandisingChannels'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { cardFrom, cardProblems } from '@/plg/card'
import { formatMoney } from '@/plg/currency'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/stores/useCommerce'
import { localDateKey, localDayOf } from '@/utils/localDate'
import { useTicketsStore } from '@/stores/useTickets'
import { useChatbotStore } from '@/stores/useChatbot'

const route = useRoute()
const router = useRouter()
const accountsStore = useAccountsStore()
const links = usePlgLinks()
const plg = usePlgStore()
const commerce = useCommerceStore()
const { contacts: ownContacts } = useAccountRecords(() => useAccountsStore().activeId)
const tickets = useTicketsStore()
const toast = useToast()
const accountId = computed(() => {
  const id = Array.isArray(route.params.accountId) ? route.params.accountId[0] : route.params.accountId
  return id ?? '2000290'
})

type BillingTab = 'overview' | 'usage' | 'company' | 'transactions' | 'documents' | 'cancel'

const tabs: { key: BillingTab; label: string }[] = [
  { key: 'overview',     label: 'Overview' },
  { key: 'usage',        label: 'Usage & Limits' },
  { key: 'company',      label: 'Company Info' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'documents',    label: 'Documents' },
  { key: 'cancel',       label: 'Cancel Subscription' },
]

// MpFilterTabs models a string; the section keys are the BillingTab union.
const activeTab = ref<string>('overview')

// The person who signed up for this account. A demo account has none, and keeps its sample company and documents.
const owner = computed(() => accountsStore.activeAccount.owner)

/** The clouds the plan gives, as the route gate has them; a trial's while it runs. */
const openClouds = computed<readonly PlgCloud[]>(() => {
  if (!plg.isTrial) return [...paidClouds(plg.active), ...plg.trialClouds]
  return plg.isExpired ? [] : TRIAL_CLOUDS
})

const company = computed(() => owner.value
  ? [
      { label: 'Billing company', value: accountsStore.activeAccount.name },
      { label: 'Billing email',   value: plg.active.billingEmail ?? owner.value.email },
      { label: 'Tax ID / ABN',    value: 'Not added yet' },
      { label: 'Billing address', value: 'Not added yet' },
    ]
  : [
      { label: 'Billing company', value: 'Texo Commerce Pty Ltd' },
      { label: 'Billing email',   value: 'billing@texo.com' },
      { label: 'Tax ID / ABN',    value: 'AU 84 142 339 071' },
      { label: 'Billing address', value: '120 Spencer St, Melbourne VIC 3000, Australia' },
    ])

const invoices = computed(() => (plg.active.payments ?? []).map(p => ({
  date: formatDate(p.date),
  desc: p.description,
  amt: formatMoney(p.amount, p.currency),
})))

const documents = computed(() => {
  if (owner.value) return []
  const signed = formatDate(plg.active.startedAt)
  return [
    { name: 'Master Service Agreement', meta: `PDF · Signed ${signed}` },
    { name: 'Order Form',               meta: `PDF · ${signed}` },
    { name: 'W-9 / Tax Form',           meta: `PDF · ${signed}` },
    { name: 'Data Processing Addendum', meta: `PDF · ${signed}` },
  ]
})

// ─── Shared helpers ──────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatUsageNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  return n.toLocaleString('en-US')
}

/** In the currency the plan was bought in: "$899.00/mo". */
function priceLabel(amount: number, cycle: BillingCycle): string {
  return `${formatMoney(amount, plg.active.currency)}/${cycle === 'annual' ? 'yr' : 'mo'}`
}

function notify(text: string) {
  toast.info(text)
}

function goToPlans(tab?: PlgCloud) {
  router.push(links.plans(accountId.value, tab && { tab }))
}

// ─── Overview: status strip ──────────────────────────────────────────────────

const GRACE_PERIOD_DAYS = 7
function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
}

// ─── Card on file ────────────────────────────────────────────────────────────

const cardDialogOpen = ref(false)
const cardForm = ref({ number: '', expiry: '' })
const cardSubmitted = ref(false)
const cardErrors = computed(() => cardProblems(cardForm.value.number, cardForm.value.expiry))
const cardMessages = (error: string | null) => (cardSubmitted.value && error ? [error] : [])

function openCardDialog() {
  cardForm.value = { number: '', expiry: '' }
  cardSubmitted.value = false
  cardDialogOpen.value = true
}

function saveCard() {
  cardSubmitted.value = true
  if (cardErrors.value.number || cardErrors.value.expiry) return
  plg.updateCard(cardFrom(cardForm.value.number, cardForm.value.expiry))
  cardDialogOpen.value = false
  toast.success(`Card ending in ${plg.active.card!.last4} is now your payment method`)
}

function resumeSubscription() {
  plg.resumeSubscription()
  toast.success('Your subscription is active again')
}

const statusStrip = computed(() => {
  const s = plg.active
  if (s.status === 'grace') {
    const daysLeft = Math.max(0, GRACE_PERIOD_DAYS - (s.gracePaymentFailedAt ? daysSince(s.gracePaymentFailedAt) : 0))
    return {
      tone: 'error' as const,
      icon: 'circle-alert',
      text: `Your last payment failed. Update your payment method within ${daysLeft} days to keep access.`,
      actionLabel: 'Update payment',
      action: openCardDialog,
    }
  }
  if (s.status === 'cancelled_pending' && !openClouds.value.length) {
    return {
      tone: 'warning' as const,
      icon: 'triangle-alert',
      text: `Your subscription ended on ${formatDate(s.cancelAt ?? s.trialEndsAt)}.`,
      actionLabel: 'Choose a plan',
      action: () => goToPlans(),
    }
  }
  if (s.status === 'cancelled_pending') {
    return {
      tone: 'warning' as const,
      icon: 'triangle-alert',
      text: new Set(cloudRenewals(s)).size > 1 || plg.trialClouds.length
        ? `Your subscription is cancelled. Each cloud stays open until the date on its card, the last until ${formatDate(s.cancelAt ?? s.trialEndsAt)}.`
        : `Your subscription is cancelled. You keep full access until ${formatDate(s.cancelAt ?? s.renewsAt ?? s.trialEndsAt)}.`,
      actionLabel: 'Resume subscription',
      action: resumeSubscription,
    }
  }
  // A trial, running or ended, is what the first of the three facts below says.
  return null
})

// ─── Overview: plan banner (slim summary strip) ──────────────────────────────

/** What the clouds and add-ons come to, per cycle: some can be billed monthly and others annually. */
const totals = computed(() => {
  const s = plg.active
  const sums: Record<BillingCycle, number> = { monthly: 0, annual: 0 }
  for (const cloud of paidClouds(s)) {
    const { cycle } = termOf(s, cloud)
    sums[cycle] += planPrice(PLAN_CATALOG.find(c => c.cloud === cloud)!.plans.find(p => p.tier === s.tiers[cloud])!, cycle)
  }
  for (const { key, monthly } of ADD_ON_CATALOG) {
    const cycle = addOnCycle(key)
    if (s.addOns.includes(key)) sums[cycle] += addOnPrice(monthly ?? 0, cycle)
  }
  for (const { tier, cycle } of Object.values(s.merchandising ?? {})) sums[cycle] += planPrice(packageDef(tier), cycle)
  return (['monthly', 'annual'] as const).filter(cycle => sums[cycle]).map(cycle => ({ cycle, amount: sums[cycle] }))
})

function addOnCycle(key: AddOnKey): BillingCycle {
  return plg.active.annualAddOns?.includes(key) ? 'annual' : 'monthly'
}

/** What is charged on the first renewal day. None on a trial, or once a payment failed or the plan is cancelled. */
const nextBill = computed(() => {
  const s = plg.active
  if (plg.isTrial || s.status !== 'active' || !s.renewsAt) return null
  const first = s.renewsAt
  const isThatDay = (renewsAt = first) => localDayOf(renewsAt) === localDayOf(first)
  const clouds = paidClouds(s)
  const dueClouds = clouds.filter(cloud => isThatDay(termOf(s, cloud).renewsAt))
  const packages = Object.values(s.merchandising ?? {})
  const duePackages = packages.filter(({ renewsAt }) => isThatDay(renewsAt))
  const amount = dueClouds.reduce((sum, cloud) => sum + planPrice(PLAN_CATALOG.find(c => c.cloud === cloud)!.plans.find(p => p.tier === s.tiers[cloud])!, termOf(s, cloud).cycle), 0)
    + ADD_ON_CATALOG.filter(a => s.addOns.includes(a.key)).reduce((sum, a) => sum + addOnPrice(a.monthly ?? 0, addOnCycle(a.key)), 0)
    + duePackages.reduce((sum, { tier, cycle }) => sum + planPrice(packageDef(tier), cycle), 0)
  if (!amount) return null
  const days = Math.max(0, Math.ceil((new Date(s.renewsAt).getTime() - Date.now()) / 86_400_000))
  const when = `${formatDate(s.renewsAt)}, ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}`
  return {
    total: formatMoney(amount, s.currency),
    // Clouds and packages bought on different days renew on different days: then the whole plan is said too.
    note: dueClouds.length === clouds.length && duePackages.length === packages.length ? when : `${when}. ${bannerMeta.value}`,
  }
})

const bannerChipText = computed(() => {
  if (plg.isTrial) return plg.isExpired ? 'No plan' : 'Free trial'
  if (!totals.value.length) return 'No plan'
  return totals.value.length > 1 ? 'Monthly and annual billing' : totals.value[0]!.cycle === 'annual' ? 'Annual billing' : 'Monthly billing'
})

const bannerHeadline = computed(() => {
  const s = plg.active
  if (plg.isTrial) return plg.isExpired ? 'Your free trial has ended' : `${plg.daysLeft} ${plg.daysLeft === 1 ? 'day' : 'days'} left`
  if (s.status === 'grace') return 'Payment failed'
  if (s.status === 'cancelled_pending') return openClouds.value.length ? 'Subscription cancelled' : 'Subscription ended'
  return 'Active subscription'
})

const bannerMeta = computed(() => {
  const s = plg.active
  const cloudCount = Object.keys(s.tiers).length
  if (plg.isTrial) return plg.isExpired ? 'Choose a plan to carry on. What you made is kept.' : 'Marketing · Commerce · Merchandising · Service'
  const packageCount = Object.keys(s.merchandising ?? {}).length
  const parts = [`${cloudCount} cloud${cloudCount === 1 ? '' : 's'} subscribed`]
  if (packageCount) parts.push(`${packageCount} Merchandising package${packageCount === 1 ? '' : 's'}`)
  if (totals.value.length) parts.push(totals.value.map(t => priceLabel(t.amount, t.cycle)).join(' and '))
  if (s.status === 'active' && s.renewsAt) {
    parts.push(`${new Set(renewals(s)).size > 1 ? 'Next renewal' : 'Renews'} ${formatDate(s.renewsAt)}`)
  }
  if (plg.trialClouds.length) parts.push(`${plg.trialClouds.length === 1 ? '1 cloud' : `${plg.trialClouds.length} clouds`} on trial until ${formatDate(s.trialEndsAt)}`)
  return parts.join(' · ')
})

// ─── Overview: current subscriptions ─────────────────────────────────────────

const DAYS_COUNTED = 30
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

const recentOrders = computed(() => {
  const from = localDateKey(new Date(Date.now() - (DAYS_COUNTED - 1) * 86_400_000))
  return commerce.orders.filter(order => order.date >= from).length
})

/** An account someone signed up for has the chatbots in its list, as the Chatbots page counts them. */
const chatbotMeter = computed(() => ({
  ...plg.usage.chatbots,
  ...(owner.value && { used: useChatbotStore().usage.used }),
}))

/** What a cloud did for the business, and how much of its limit that is. An account someone signed up for has no orders of its own here. */
function workOf(cloud: PlgCloud): { text: string; percent?: number } | null {
  const of = (meter: { used: number; limit: number }, what: string) => (meter.limit > 0
    ? { text: `${compact.format(meter.used)} of ${compact.format(meter.limit)} ${what}`, percent: Math.min(100, (meter.used / meter.limit) * 100) }
    : null)
  switch (cloud) {
    case 'marketing': return of(plg.usage.emailSends, 'emails sent this month')
    case 'retail':    return of(plg.usage.registers, 'registers in use')
    case 'service':   return of(chatbotMeter.value, chatbotMeter.value.limit === 1 ? 'chatbot live' : 'chatbots live')
    case 'commerce':  return owner.value ? null : { text: `${compact.format(recentOrders.value)} orders in the last ${DAYS_COUNTED} days` }
  }
}

/** Every cloud on one term is said once, over the list. Bought on different days, each says its own. */
const sharedTerm = computed(() => {
  const s = plg.active
  if (plg.isTrial) return `Free trial since ${formatDate(s.startedAt)}`
  if (plg.trialClouds.length) return null
  const terms = new Set(paidClouds(s).map(cloud => termText(cloud)))
  return terms.size === 1 ? [...terms][0]! : null
})

function termText(cloud: PlgCloud): string {
  const { cycle, startedAt, renewsAt } = termOf(plg.active, cloud)
  const renews = plg.active.status === 'active' && renewsAt ? `, renews ${formatDate(renewsAt)}` : ''
  return `Billed ${cycle === 'annual' ? 'annually' : 'monthly'} since ${formatDate(startedAt)}${renews}`
}

const planRows = computed(() => {
  const s = plg.active
  const clouds = plg.isTrial ? TRIAL_CLOUDS : [...paidClouds(s), ...plg.trialClouds]
  return clouds.map((cloud) => {
    const onTrial = plg.isTrial || !s.tiers[cloud]
    const catalog = PLAN_CATALOG.find(c => c.cloud === cloud)!
    const tier = s.tiers[cloud]
    const planDef = tier ? catalog.plans.find(p => p.tier === tier) : undefined
    const term = termOf(s, cloud)
    const work = workOf(cloud)

    // Only what is this cloud's own needs a chip. A trial, or a failed payment, is the headline above.
    let chipText = ''
    let chipColor = 'primary'
    if (!plg.isTrial && onTrial) {
      chipText = `Trial until ${formatDate(s.trialEndsAt)}`
    } else if (s.status === 'cancelled_pending') {
      chipText = `Ends ${formatDate((plg.isTrial ? undefined : term.renewsAt) ?? s.cancelAt ?? s.trialEndsAt)}`
      chipColor = 'warning'
    }

    return {
      cloud,
      name: catalog.name,
      icon: catalog.icon,
      detail: [onTrial ? (plg.isExpired ? 'Free trial, ended' : 'Free trial') : (planDef?.name ?? 'Free trial'), work?.text, sharedTerm.value || onTrial ? '' : termText(cloud)].filter(Boolean).join(' · '),
      percent: work?.percent,
      price: planDef ? formatMoney(planPrice(planDef, term.cycle), s.currency) : undefined,
      per: planDef ? (term.cycle === 'annual' ? '/yr' : '/mo') : undefined,
      chipText,
      chipColor,
      canDowngrade: !plg.isTrial && !!tier && tierRank(tier) > 0,
    }
  })
})

/** What works across the clouds, and comes with the plan. */
const platform = computed(() => [
  { name: 'Da Vinci AI',   icon: 'sparkles', active: accountsStore.hasSubscription('davinci') && plg.entitlements.davinciAi },
  { name: 'Data Platform', icon: 'database', active: accountsStore.hasSubscription('analytics') },
])

// ─── Overview: Merchandising, a store at a time ──────────────────────────────

const merch = useMerchandisingStore()
const salesChannels = useSalesChannelsStore()

/**
 * The stores of an account someone signed up for, and any store a package was bought for. The stores
 * that came with the prototype have every feature and no price, so they are not listed.
 */
const storePackages = computed(() => {
  const s = plg.active
  if (plg.isTrial ? plg.isExpired : !s.tiers.commerce) return []
  return merchandisingChannels(salesChannels.channels, accountId.value)
    .filter((store) => plg.signedUp(accountId.value) || s.merchandising?.[store.id])
    .map((store) => {
      const plan = merch.planFor(store.id)
      const bought = s.merchandising?.[store.id]
      const [used, allowed] = [merch.sessionsUsed(store.id), MERCH_SESSIONS[plan]]
      const ending = !!bought && s.status === 'cancelled_pending'
      return {
        id: store.id,
        name: store.name,
        detail: [
          MERCH_PLAN_NAMES[plan],
          `${compact.format(used)} of ${compact.format(allowed)} sessions ${plan === 'trial' ? 'in your trial' : 'this month'}`,
          bought ? (ending ? '' : `Renews ${formatDate(bought.renewsAt ?? s.renewsAt ?? s.trialEndsAt)}`) : plan === 'trial' ? '' : 'Included with your store',
        ].filter(Boolean).join(' · '),
        percent: allowed > 0 ? Math.min(100, (used / allowed) * 100) : undefined,
        price: bought ? formatMoney(planPrice(packageDef(bought.tier), bought.cycle), s.currency) : undefined,
        per: bought ? (bought.cycle === 'annual' ? '/yr' : '/mo') : undefined,
        chipText: ending ? `Ends ${formatDate(packageEnds(s, store.id) ?? s.cancelAt ?? s.trialEndsAt)}` : '',
        change: bought ? 'Change package' : 'See packages',
        canDowngrade: !!bought && !ending,
      }
    })
})

const packagesRoute = (storeId: string) => links.plans(accountId.value, { tab: 'merchandising', store: storeId, return: route.fullPath })

const packageDowngrade = ref<{ storeId: string; store: string; to: MerchTier; loses: string[]; message: string } | null>(null)
const packageDowngradeOpen = ref(false)

const sessions = (tier: MerchTier) => formatUsageNumber(MERCH_SESSIONS[tier])

/** One package down, or to the Basic every store has: what goes, and what the store made that would pause. */
function openPackageDowngrade(storeId: string, store: string) {
  const from = plg.active.merchandising?.[storeId]?.tier
  if (!from) return
  const to: MerchTier = PACKAGE_TIERS[PACKAGE_TIERS.indexOf(from) - 1] ?? 'basic'
  const paused = pausesOn(to, merch.inUseOf(storeId)).map(({ text }) => text)
  packageDowngrade.value = {
    storeId,
    store,
    to,
    // The package's own lines, which are what the merchant chose it by.
    loses: [
      ...(MERCH_SESSIONS[to] < MERCH_SESSIONS[from] ? [`${sessions(from)} sessions a month: it has ${sessions(to)}`] : []),
      ...PACKAGE_LINES[from].filter((line) => line.features.some((key) => includes(from, key) && !includes(to, key))).map((line) => line.label),
    ],
    message: `${paused.length ? `Paused, and kept for when you move back up: ${listed(paused)}.` : 'Nothing you have set up on this store stops.'} ${MERCH_PLAN_NAMES[to]} leaves out:`,
  }
  packageDowngradeOpen.value = true
}

function confirmPackageDowngrade() {
  const target = packageDowngrade.value
  if (!target) return
  plg.changePackage(target.storeId, target.to)
  toast.success(`${target.store} is on Merchandising ${MERCH_PLAN_NAMES[target.to]}`)
}

// ─── Overview: downgrade flow ─────────────────────────────────────────────────

interface DowngradeTarget {
  cloud: PlgCloud
  cloudName: string
  targetTier: PlanTier
  targetTierName: string
  lostFeatures: string[]
}

const downgradeDialogOpen = ref(false)
const downgradeTarget = ref<DowngradeTarget | null>(null)

function openDowngrade(cloud: PlgCloud) {
  const tier = plg.active.tiers[cloud]
  if (!tier) return
  const catalog = PLAN_CATALOG.find(c => c.cloud === cloud)!
  const idx = catalog.plans.findIndex(p => p.tier === tier)
  const targetPlan = catalog.plans[idx - 1]
  if (!targetPlan) return
  const currentPlan = catalog.plans[idx]!
  const lostFeatures = currentPlan.features
    .filter(f => f.included && !targetPlan.features.find(tf => tf.label === f.label)?.included)
    .map(f => f.label)
    .slice(0, 4)

  downgradeTarget.value = {
    cloud,
    cloudName: catalog.name,
    targetTier: targetPlan.tier,
    targetTierName: targetPlan.name,
    lostFeatures,
  }
  downgradeDialogOpen.value = true
}

const downgradeTitle = computed(() => (downgradeTarget.value ? `Downgrade ${downgradeTarget.value.cloudName}?` : ''))

const downgradeMessage = computed(() => {
  const t = downgradeTarget.value
  if (!t) return ''
  if (!t.lostFeatures.length) return `Switch to ${t.targetTierName}?`
  return `Downgrading to ${t.targetTierName} removes: ${t.lostFeatures.join(', ')}.`
})

function confirmDowngrade() {
  if (!downgradeTarget.value) return
  plg.changeTier(downgradeTarget.value.cloud, downgradeTarget.value.targetTier)
  notify('Plan updated')
}

// ─── Overview: add-ons ────────────────────────────────────────────────────────

const addOnRows = computed(() =>
  ADD_ON_CATALOG.map(a => ({
    ...a,
    owned: plg.active.addOns.includes(a.key),
    price: a.monthly === null ? 'Custom pricing' : formatMoney(addOnPrice(a.monthly, addOnCycle(a.key)), plg.active.currency),
    per: a.monthly === null ? '' : addOnCycle(a.key) === 'annual' ? '/yr' : '/mo',
  })),
)

const included = computed(() => platform.value.filter(p => p.active).map(p => p.name).join(' and '))

/** Everything the plan does not have yet: clouds first, then add-ons. */
const offers = computed(() => [
  ...PLAN_CATALOG.filter(({ cloud }) => !planRows.value.some(row => row.cloud === cloud))
    .map(({ name, icon, plans }) => ({ name, icon, price: `From ${priceLabel(plans[0]!.monthly, 'monthly')}`, label: 'See plans', act: () => goToPlans() })),
  ...platform.value.filter(p => !p.active).map(({ name, icon }) => ({ name, icon, price: 'Comes with higher plans', label: 'See plans', act: () => goToPlans() })),
  ...addOnRows.value.filter(a => !a.owned).map(a => ({
    name: a.name,
    icon: a.icon,
    price: `${a.price}${a.per}`,
    label: a.monthly === null ? 'Talk to sales' : 'Add',
    act: () => { if (a.monthly === null) salesOpen.value = true; else openAddonDrawer(a) },
  })),
])

const addonDrawerOpen = ref(false)
const selectedAddon = ref<AddOnDef | null>(null)

function openAddonDrawer(addon: AddOnDef) {
  selectedAddon.value = addon
  addonDrawerOpen.value = true
}

function confirmPurchase() {
  if (!selectedAddon.value) return
  plg.purchaseAddOn(selectedAddon.value.key)
  notify(`${selectedAddon.value.name} added`)
  addonDrawerOpen.value = false
}

const salesOpen = ref(false)

// ─── Overview: cancel flow ────────────────────────────────────────────────────

const cancelDrawerOpen = ref(false)
const cancelReason = ref('')
const cancelComment = ref('')
const cancelReasons = ['Too expensive', 'Missing features', 'Switching provider', 'Just exploring', 'Other']

const cancelSubmitted = ref(false)

function openCancelDrawer() {
  cancelReason.value = ''
  cancelComment.value = ''
  cancelSubmitted.value = false
  cancelDrawerOpen.value = true
}

function confirmCancel() {
  cancelSubmitted.value = true
  if (!cancelReason.value) return
  plg.cancelSubscription({ reason: cancelReason.value, comment: cancelComment.value || undefined })
  notify('Subscription cancelled')
  cancelDrawerOpen.value = false
}

// ─── Usage & Limits ───────────────────────────────────────────────────────────

function usageRow(label: string, meter: { used: number; limit: number }) {
  const unlimited = meter.limit === -1
  const pct = unlimited || meter.limit <= 0 ? 0 : Math.min(100, Math.round((meter.used / meter.limit) * 100))
  return {
    label,
    used: formatUsageNumber(meter.used),
    limit: unlimited ? 'Unlimited' : formatUsageNumber(meter.limit),
    pct,
    unlimited,
    included: meter.limit !== 0,
  }
}

const usageRows = computed(() => {
  const u = plg.usage
  return [
    usageRow('Emails Sent', u.emailSends),
    usageRow('SMS Sent', u.sms),
    usageRow('AI Tokens', u.aiTokens),
    usageRow('Chatbots', chatbotMeter.value),
    // The contact and ticket lists are the demo business's, so a signed-up account has no count of its own here.
    ...(owner.value
      ? []
      : [
          usageRow('Contacts', { used: ownContacts.value.length, limit: -1 }),
          usageRow('Support Tickets', { used: tickets.tickets.length, limit: -1 }),
        ]),
  ]
})
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Account & Billing"
      subtitle="Manage your subscription, products, usage, and invoices."
      :back-to="links.dashboard(accountId)"
    >
      <template #actions>
        <v-btn variant="flat" color="primary" prepend-icon="circle-arrow-up" @click="goToPlans()">Upgrade Plan</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="activeTab" :tabs="tabs" aria-label="Billing sections" controls-id="billing-section" />
      </template>
    </MpPageHeader>

    <!-- Overview -->
    <section v-if="activeTab === 'overview'" id="billing-section" class="d-flex flex-column gap-5">
      <MpAlert v-if="statusStrip" :tone="statusStrip.tone" :icon="statusStrip.icon">
        {{ statusStrip.text }}
        <template #actions>
          <v-btn
            variant="flat"
            size="small"
            :color="statusStrip.tone"
            @click="statusStrip.action()"
          >
            {{ statusStrip.actionLabel }}
          </v-btn>
        </template>
      </MpAlert>

      <!-- What a merchant opens this page for: how much and when, from which card, and the last bill. -->
      <v-card flat border rounded="lg" class="billing-card billing-facts">
        <div class="billing-fact">
          <h2>{{ nextBill ? 'Next bill' : bannerChipText }}</h2>
          <strong>{{ nextBill?.total ?? bannerHeadline }}</strong>
          <span>{{ nextBill?.note ?? bannerMeta }}</span>
        </div>
        <div class="billing-fact">
          <h2>Payment method</h2>
          <template v-if="plg.active.card">
            <strong class="billing-fact__card"><MaropayMethodMark mark="card" size="md" decorative /><span class="d-sr-only">Card ending in </span><span aria-hidden="true">••••</span> {{ plg.active.card.last4 }}</strong>
            <span>Expires {{ plg.active.card.expiry }} <v-btn variant="text" size="small" color="primary" @click="openCardDialog">Change Card</v-btn></span>
          </template>
          <template v-else>
            <strong>No card yet</strong>
            <span>You add one when you choose a plan.</span>
          </template>
        </div>
        <div class="billing-fact">
          <h2>Last bill</h2>
          <template v-if="invoices.length">
            <strong>{{ invoices[0]!.amt }}</strong>
            <span>Paid {{ invoices[0]!.date }} <v-btn variant="text" size="small" color="primary" @click="activeTab = 'transactions'">All bills</v-btn></span>
          </template>
          <template v-else>
            <strong>None yet</strong>
            <span>Your payments are listed here.</span>
          </template>
        </div>
      </v-card>

      <v-card flat border rounded="lg" class="billing-card">
        <MpSectionHeader title="In your plan" :description="sharedTerm ?? undefined" :heading-level="2">
          <template #actions><v-btn variant="text" size="small" @click="openCancelDrawer">Change or cancel plan</v-btn></template>
        </MpSectionHeader>
        <BillingPlanRow
          v-for="row in planRows"
          :key="row.cloud"
          :cloud="row.cloud"
          :name="row.name"
          :icon="row.icon"
          :detail="row.detail"
          :price="row.price"
          :per="row.per"
          :chip-text="row.chipText"
          :chip-color="row.chipColor"
          :percent="row.percent"
        >
          <template #menu>
            <MpRowActionsMenu ariaLabel="Plan actions" :item-label="row.name">
              <MpMenuItem title="Change plan" icon="circle-arrow-up" @click="goToPlans(row.cloud)" />
              <MpMenuItem v-if="row.canDowngrade" title="Downgrade" icon="circle-arrow-down" @click="openDowngrade(row.cloud)" />
            </MpRowActionsMenu>
          </template>
        </BillingPlanRow>
        <BillingPlanRow v-for="a in addOnRows.filter((row) => row.owned)" :key="a.key" :name="a.name" :icon="a.icon" :detail="a.description" :price="a.price" :per="a.per" />
        <p v-if="included" class="plan-included"><v-icon size="16">check</v-icon>Also included: {{ included }}</p>
      </v-card>

      <v-card v-if="storePackages.length" flat border rounded="lg" class="billing-card">
        <MpSectionHeader title="Merchandising" description="Each store has its own package" :heading-level="2" />
        <BillingPlanRow
          v-for="store in storePackages"
          :key="store.id"
          cloud="commerce"
          icon="store"
          :name="store.name"
          :detail="store.detail"
          :price="store.price"
          :per="store.per"
          :chip-text="store.chipText"
          chip-color="warning"
          :percent="store.percent"
        >
          <template #menu>
            <MpRowActionsMenu ariaLabel="Package actions" :item-label="store.name">
              <MpMenuItem :title="store.change" icon="circle-arrow-up" :to="packagesRoute(store.id)" />
              <MpMenuItem v-if="store.canDowngrade" title="Downgrade" icon="circle-arrow-down" @click="openPackageDowngrade(store.id, store.name)" />
            </MpRowActionsMenu>
          </template>
        </BillingPlanRow>
      </v-card>

      <section v-if="offers.length" aria-labelledby="billing-more">
        <div class="billing-card__head">
          <h2 id="billing-more" class="mp-section-title">Add more</h2>
          <v-btn variant="text" size="small" color="primary" @click="goToPlans()">See all features</v-btn>
        </div>
        <div class="offer-grid">
          <v-card v-for="offer in offers" :key="offer.name" flat border rounded="lg" class="offer mp-card-inset">
            <v-icon size="20" class="offer__icon">{{ offer.icon }}</v-icon>
            <div class="offer__text">
              <h3>{{ offer.name }}</h3>
              <span>{{ offer.price }}</span>
            </div>
            <v-btn variant="tonal" size="small" color="primary" :aria-label="`${offer.label}: ${offer.name}`" @click="offer.act">{{ offer.label }}</v-btn>
          </v-card>
        </div>
      </section>
    </section>

    <!-- Usage & Limits -->
    <section v-else-if="activeTab === 'usage'" id="billing-section" class="d-flex flex-column gap-5">
      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Usage This Month</h2>
        </div>
        <div class="usage-grid">
          <div v-for="u in usageRows" :key="u.label" class="usage-card">
            <div class="usage-card__head">
              <span class="billing-row__name">{{ u.label }}</span>
              <span v-if="u.included" class="billing-row__meta tabular">{{ u.used }} / {{ u.limit }}</span>
            </div>
            <div v-if="!u.included" class="billing-row__meta">Not in your plan</div>
            <v-progress-linear v-else-if="!u.unlimited" :aria-label="`${u.label}: ${u.used} of ${u.limit}`" :model-value="u.pct" color="primary" rounded height="6" />
            <div v-else class="usage-card__unlimited">Unlimited</div>
          </div>
        </div>
      </v-card>
    </section>

    <!-- Company Info -->
    <section v-else-if="activeTab === 'company'" id="billing-section" class="d-flex flex-column gap-5">
      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Company Information</h2>
        </div>
        <dl class="mp-label-value company-info">
          <div v-for="c in company" :key="c.label">
            <dt class="text-medium-emphasis">{{ c.label }}</dt>
            <dd>{{ c.value }}</dd>
          </div>
        </dl>
      </v-card>
    </section>

    <!-- Transactions -->
    <section v-else-if="activeTab === 'transactions'" id="billing-section" class="d-flex flex-column gap-5">
      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Recent Transactions</h2>
        </div>
        <MpEmptyState
          v-if="!invoices.length"
          icon="receipt"
          title="No transactions yet"
          description="Your payments are listed here once you choose a plan."
        />
        <v-table v-else density="comfortable" class="invoice-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th class="text-right">Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(inv, i) in invoices" :key="i">
              <td class="tabular">{{ inv.date }}</td>
              <td>{{ inv.desc }}</td>
              <td class="text-right tabular x-strong">{{ inv.amt }}</td>
              <td><MpStatusChip status="Paid" type="payment" size="sm" /></td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </section>

    <!-- Documents -->
    <section v-else-if="activeTab === 'documents'" id="billing-section" class="d-flex flex-column gap-5">
      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Documents</h2>
        </div>
        <MpEmptyState
          v-if="!documents.length"
          icon="file-text"
          title="No documents yet"
          description="Agreements and tax forms for this account are listed here."
        />
        <div v-else class="d-flex flex-column">
          <MpListRow v-for="d in documents" :key="d.name" variant="divided">
            <template #lead>
              <v-icon size="16" color="primary">file-text</v-icon>
            </template>
            <span class="billing-row__name">{{ d.name }}</span>
            <span class="billing-row__meta">{{ d.meta }}</span>
          </MpListRow>
        </div>
      </v-card>
    </section>

    <!-- Cancel subscription -->
    <section v-else id="billing-section" class="d-flex flex-column gap-5">
      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title text-error">Cancel subscription</h2>
        </div>
        <p class="danger-card__copy">
          Cancelling stops billing at the end of your current cycle and downgrades you to read-only access.
        </p>
        <v-btn variant="outlined" color="error" @click="openCancelDrawer">Cancel subscription</v-btn>
      </v-card>
    </section>

    <!-- Add-on purchase drawer -->
    <MpDrawerWrapper v-model="addonDrawerOpen" title="Add add-on">
      <!-- Direct body children: the drawer shell's gap owns the rhythm. -->
      <template v-if="selectedAddon">
        <div class="billing-disc">
          <v-icon size="20">{{ selectedAddon.icon }}</v-icon>
        </div>
        <h3 class="mp-section-title">{{ selectedAddon.name }}</h3>
        <p class="addon-drawer__desc">{{ selectedAddon.description }}</p>
        <div class="addon-drawer__price">
          {{ selectedAddon.monthly !== null ? formatMoney(selectedAddon.monthly, plg.active.currency) : 'Custom' }}<span v-if="selectedAddon.monthly !== null"> / month</span>
        </div>
      </template>
      <template #footer>
        <v-btn variant="text" @click="addonDrawerOpen = false">Cancel</v-btn>
        <v-btn variant="flat" color="primary" @click="confirmPurchase">Confirm purchase</v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- Cancel subscription drawer (exit survey) -->
    <MpDrawerWrapper v-model="cancelDrawerOpen" title="Cancel subscription" subtitle="We're sorry to see you go.">
      <MpFormField
        label="Why are you cancelling?"
        required
        :error="cancelSubmitted && !cancelReason ? 'Choose a reason so we know how to improve' : undefined"
      >
        <template #default="{ labelId }">
          <v-radio-group v-model="cancelReason" :aria-labelledby="labelId">
            <v-radio v-for="r in cancelReasons" :key="r" :label="r" :value="r" />
          </v-radio-group>
        </template>
      </MpFormField>
      <v-textarea v-model="cancelComment" label="Anything else? (optional)" rows="3" />
      <p class="cancel-drawer__notice">
        <v-icon size="16">info</v-icon>
        You'll keep access until the end of your billing period. Your data is retained for 30 days after.
      </p>
      <template #footer>
        <v-btn variant="text" @click="cancelDrawerOpen = false">Keep my plan</v-btn>
        <v-btn variant="flat" color="error" @click="confirmCancel">Cancel subscription</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpDialog v-model="cardDialogOpen" title="Change card" size="sm">
      <MpFormGrid>
        <v-text-field
          v-model="cardForm.number"
          label="Card number *"
          placeholder="5555 5555 5555 4444"
          hint="This is a demo: use a sample number, not your own card."
          persistent-hint
          inputmode="numeric"
          autocomplete="off"
          :error-messages="cardMessages(cardErrors.number)"
        />
        <v-text-field v-model="cardForm.expiry" label="Expiry *" placeholder="MM/YY" autocomplete="off" :error-messages="cardMessages(cardErrors.expiry)" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" @click="cardDialogOpen = false">Cancel</v-btn>
        <v-btn variant="flat" color="primary" @click="saveCard">Save card</v-btn>
      </template>
    </MpDialog>

    <PlgTalkToSalesDialog v-model="salesOpen" />

    <MpConfirmDialog
      v-model="downgradeDialogOpen"
      :title="downgradeTitle"
      :message="downgradeMessage"
      confirm-label="Downgrade"
      danger
      @confirm="confirmDowngrade"
    />

    <MpConfirmDialog
      v-model="packageDowngradeOpen"
      :title="`Move ${packageDowngrade?.store ?? 'this store'} to ${packageDowngrade ? MERCH_PLAN_NAMES[packageDowngrade.to] : ''}?`"
      :message="packageDowngrade?.message ?? ''"
      :consequences="packageDowngrade?.loses"
      confirm-label="Downgrade"
      cancel-label="Keep the package"
      danger
      @confirm="confirmPackageDowngrade"
    />

  </div>
</template>

<style scoped lang="scss">
.billing-card {
  padding: var(--mp-component-card-padding);
}

.billing-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  /* One height with or without a button, so cards side by side start their rows on one line. */
  min-height: var(--mp-space-32);
  margin-bottom: var(--mp-component-card-paddingCompact);
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.x-strong {
  font-weight: var(--mp-fontWeight-semibold);
}

/* Shared row copy for MpListRow bodies, the payment row and usage cards. */
.billing-row__name {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--text-primary);
}

.billing-row__meta {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

/* Icon disc — the same 40px accent disc the App Directory cards use. */
.billing-disc {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-12);
  background: var(--accent-soft);
  color: var(--accent-on-container);
}

/* A tonal tile inside the bordered card: tint separates, no second hairline. */
.usage-card {
  padding: var(--mp-space-14) var(--mp-space-16);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

/* ─── The three facts ─────────────────────────────────────── */
.billing-facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: var(--mp-space-24);
}

.billing-fact {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
  min-width: 0;
}

.billing-fact h2,
.billing-fact > span {
  margin: 0;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
  line-height: var(--mp-lineHeight-normal);
  color: var(--on-surface-muted);
}

/* One height with or without a button, so the three facts read across on one line. */
.billing-fact > span {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  min-height: var(--mp-space-28);
}

.billing-fact strong {
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-bold);
  line-height: var(--mp-space-32);
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}

.billing-fact__card {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

/* The rows are lines of the bill; this costs nothing extra, so it is a note under them. */
.plan-included {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  margin: var(--mp-space-16) 0 0;
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

.plan-included .v-icon {
  color: var(--pos);
}

/* ─── Add more ────────────────────────────────────────────── */
.offer-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: var(--mp-space-16);
}

.offer {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

.offer__icon {
  color: var(--accent-default);
}

.offer__text {
  flex: 1;
  min-width: 0;
}

.offer__text h3 {
  margin: 0;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
}

.offer__text span {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}

/* ─── Add-on drawer ───────────────────────────────────────── */
.addon-drawer__desc {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
  /* The drawer body owns the space between its children. */
  margin: 0;
}

.addon-drawer__price {
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.addon-drawer__price span {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--on-surface-muted);
}

/* ─── Cancel drawer ───────────────────────────────────────── */
.cancel-drawer__notice {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-6);
  /* The drawer body owns the space between its children. */
  margin: 0;
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

/* ─── Usage ───────────────────────────────────────────────── */
.usage-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--mp-space-12);
}

.usage-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--mp-space-8);
}

.usage-card__unlimited {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--pos);
}

/* ─── Company info ────────────────────────────────────────── */
.company-info {
  grid-template-columns: 1fr;
}

/* ─── Invoices ────────────────────────────────────────────── */
.invoice-table {
  background: transparent;
}

/* ─── Danger zone ─────────────────────────────────────────── */
.danger-card__copy {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
  margin: 0 0 var(--mp-space-16);
  max-width: var(--mp-component-state-measureWide);
}
</style>
