<script setup lang="ts">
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
import PlgTalkToSalesDialog from '@/components/plg/PlgTalkToSalesDialog.vue'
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
import MpUsageMeter from '@/components/MpUsageMeter.vue'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { cardFrom, cardProblems } from '@/plg/card'
import { formatMoney } from '@/plg/currency'
import { useToast } from '@/composables/useToast'
import { useContactsStore } from '@/stores/useContacts'
import { useTicketsStore } from '@/stores/useTickets'

const route = useRoute()
const router = useRouter()
const accountsStore = useAccountsStore()
const plg = usePlgStore()
const contacts = useContactsStore()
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
  if (!plg.isTrial) return paidClouds(plg.active)
  return plg.isExpired ? [] : TRIAL_CLOUDS
})

const products = computed(() => [
  ...PLAN_CATALOG.map(({ cloud, name, icon, plans }) => {
    const plan = plans.find(p => p.tier === plg.active.tiers[cloud])
    const active = openClouds.value.includes(cloud)
    return { name, icon, active, tier: active ? (plan?.name ?? 'Free trial') : 'Not in your plan' }
  }),
  { name: 'Da Vinci AI',      tier: 'Add-on',     icon: 'sparkles',      active: accountsStore.hasSubscription('davinci') && plg.entitlements.davinciAi },
  { name: 'Data Platform',    tier: 'Add-on',     icon: 'database',      active: accountsStore.hasSubscription('analytics') },
])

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
  router.push({ name: 'Plans', params: { accountId: accountId.value }, query: tab && { tab } })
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
      text: new Set(cloudRenewals(s)).size > 1
        ? `Your subscription is cancelled. Each cloud stays open until the date on its card, the last until ${formatDate(s.cancelAt ?? s.trialEndsAt)}.`
        : `Your subscription is cancelled. You keep full access until ${formatDate(s.cancelAt ?? s.renewsAt ?? s.trialEndsAt)}.`,
      actionLabel: 'Resume subscription',
      action: resumeSubscription,
    }
  }
  // A trial, running or ended, is what the plan banner below says.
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

const bannerChipText = computed(() => {
  if (plg.isTrial) return plg.isExpired ? 'NO PLAN' : 'FREE TRIAL'
  return totals.value.length ? `${totals.value.map(t => t.cycle).join(' and ').toUpperCase()} BILLING` : 'NO PLAN'
})

const bannerHeadline = computed(() => {
  const s = plg.active
  if (plg.isTrial) return plg.isExpired ? 'Your free trial has ended' : `${plg.daysLeft} ${plg.daysLeft === 1 ? 'day' : 'days'} left in your free trial`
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
  return parts.join(' · ')
})

// ─── Overview: current subscriptions ─────────────────────────────────────────

const subscriptionCards = computed(() => {
  const s = plg.active
  const clouds = plg.isTrial ? TRIAL_CLOUDS : paidClouds(s)
  return clouds.map((cloud) => {
    const catalog = PLAN_CATALOG.find(c => c.cloud === cloud)!
    const tier = s.tiers[cloud]
    const planDef = tier ? catalog.plans.find(p => p.tier === tier) : undefined
    const term = termOf(s, cloud)

    let chipText = 'Active'
    let chipColor = 'success'
    if (s.status === 'grace') {
      chipText = 'Payment failed'
      chipColor = 'error'
    } else if (s.status === 'cancelled_pending') {
      chipText = `Ends ${formatDate((plg.isTrial ? undefined : term.renewsAt) ?? s.cancelAt ?? s.trialEndsAt)}`
      chipColor = 'warning'
    } else if (plg.isTrial) {
      // The banner above says how long the trial has.
      chipText = ''
    }

    return {
      cloud,
      name: catalog.name,
      icon: catalog.icon,
      planLabel: plg.isTrial ? (plg.isExpired ? 'Free trial, ended' : 'Free trial') : (planDef?.name ?? 'Free trial'),
      price: planDef ? priceLabel(planPrice(planDef, term.cycle), term.cycle) : null,
      startDate: formatDate(term.startedAt),
      cycleLabel: term.cycle === 'annual' ? 'Annual' : 'Monthly',
      renews: !plg.isTrial && s.status === 'active' && term.renewsAt ? formatDate(term.renewsAt) : null,
      chipText,
      chipColor,
      canDowngrade: !plg.isTrial && !!tier && tierRank(tier) > 0,
    }
  })
})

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
      const parts = plan === 'trial'
        ? ['In your free trial']
        : bought
          ? [
              priceLabel(planPrice(packageDef(bought.tier), bought.cycle), bought.cycle),
              s.status === 'cancelled_pending'
                ? `Ends ${formatDate(packageEnds(s, store.id) ?? s.cancelAt ?? s.trialEndsAt)}`
                : `Renews ${formatDate(bought.renewsAt ?? s.renewsAt ?? s.trialEndsAt)}`,
            ]
          : [`Included with your store, ${formatMoney(0, s.currency)}`]
      return {
        id: store.id,
        name: store.name,
        plan: MERCH_PLAN_NAMES[plan],
        meta: parts.join(' · '),
        used: merch.sessionsUsed(store.id),
        allowed: MERCH_SESSIONS[plan],
        meter: plan === 'trial' ? 'Sessions in your trial' : 'Sessions this month',
        change: bought ? 'Change package' : 'See packages',
        canDowngrade: !!bought && s.status !== 'cancelled_pending',
      }
    })
})

const packagesRoute = (storeId: string) => ({
  name: 'Plans',
  params: { accountId: accountId.value },
  query: { tab: 'merchandising', store: storeId, return: route.fullPath },
})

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
    priceLabel: a.monthly === null ? 'Custom pricing' : priceLabel(addOnPrice(a.monthly, addOnCycle(a.key)), addOnCycle(a.key)),
  })),
)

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
  const u = plg.active.usage
  return [
    usageRow('Emails Sent', u.emailSends),
    usageRow('SMS Sent', u.sms),
    usageRow('AI Tokens', u.aiTokens),
    usageRow('Chatbots', u.chatbots),
    // The contact and ticket lists are the demo business's, so a signed-up account has no count of its own here.
    ...(owner.value
      ? []
      : [
          usageRow('Contacts', { used: contacts.contacts.length, limit: -1 }),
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
      :back-to="{ name: 'Dashboard', params: { accountId } }"
    >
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

      <div class="plan-banner">
        <div class="d-flex flex-column">
          <span class="plan-banner__chip mp-meta-label">{{ bannerChipText }}</span>
          <div class="plan-banner__price">{{ bannerHeadline }}</div>
          <div class="plan-banner__meta">{{ bannerMeta }}</div>
        </div>
        <div class="plan-banner__actions">
          <v-btn variant="flat" color="surface" prepend-icon="circle-arrow-up" @click="goToPlans()">Upgrade Plan</v-btn>
          <v-btn variant="text" color="on-primary" size="small" @click="openCancelDrawer">Change or cancel plan</v-btn>
        </div>
      </div>

      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Current Subscriptions</h2>
        </div>
        <div class="subscription-grid">
          <div v-for="card in subscriptionCards" :key="card.cloud" class="subscription-card">
            <div class="billing-disc">
              <v-icon size="20">{{ card.icon }}</v-icon>
            </div>
            <div class="subscription-card__body">
              <div class="subscription-card__top">
                <span class="subscription-card__name">{{ card.name }}</span>
                <v-chip v-if="card.chipText" :color="card.chipColor" size="small" variant="tonal">{{ card.chipText }}</v-chip>
              </div>
              <div class="subscription-card__meta">Plan: {{ card.planLabel }}</div>
              <div v-if="card.price" class="subscription-card__meta">Price: {{ card.price }}</div>
              <div class="subscription-card__meta">Start date: {{ card.startDate }}</div>
              <div v-if="card.price" class="subscription-card__meta">Billing cycle: {{ card.cycleLabel }}</div>
              <div v-if="card.renews" class="subscription-card__meta">Renews: {{ card.renews }}</div>
              <div class="subscription-card__actions">
                <v-btn variant="text" size="small" color="primary" @click="goToPlans(card.cloud)">Change plan</v-btn>
                <v-btn v-if="card.canDowngrade" variant="text" size="small" @click="openDowngrade(card.cloud)">Downgrade</v-btn>
              </div>
            </div>
          </div>
        </div>
      </v-card>

      <v-card v-if="storePackages.length" flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Merchandising</h2>
          <span class="billing-row__meta">Each store has its own package</span>
        </div>
        <div class="d-flex flex-column">
          <MpListRow v-for="store in storePackages" :key="store.id" variant="divided" class="store-package">
            <template #lead>
              <v-icon size="16" color="primary">store</v-icon>
            </template>
            <div class="store-package__body">
              <div class="store-package__name">
                <span class="billing-row__name">{{ store.name }} · {{ store.plan }}</span>
                <span class="billing-row__meta">{{ store.meta }}</span>
              </div>
              <MpUsageMeter class="store-package__meter" :label="store.meter" :used="store.used" :limit="store.allowed" density="compact" />
              <div class="store-package__actions">
              <v-btn variant="text" size="small" color="primary" :aria-label="`${store.change} for ${store.name}`" :to="packagesRoute(store.id)">{{ store.change }}</v-btn>
              <v-btn v-if="store.canDowngrade" variant="text" size="small" :aria-label="`Downgrade ${store.name}`" @click="openPackageDowngrade(store.id, store.name)">Downgrade</v-btn>
              </div>
            </div>
          </MpListRow>
        </div>
      </v-card>

      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Products &amp; Add-ons</h2>
          <v-btn variant="text" size="small" color="primary" @click="goToPlans()">See all features</v-btn>
        </div>
        <div class="d-flex flex-column">
          <MpListRow v-for="p in products" :key="p.name" variant="divided">
            <template #lead>
              <v-icon size="16" color="primary">{{ p.icon }}</v-icon>
            </template>
            <span class="billing-row__name">{{ p.name }}</span>
            <span class="billing-row__meta">{{ p.tier }}</span>
            <template #trailing>
              <MpStatusChip :status="p.active ? 'Active' : 'Available'" size="sm" />
            </template>
          </MpListRow>
        </div>
      </v-card>

      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Add-ons</h2>
        </div>
        <div class="d-flex flex-column">
          <MpListRow v-for="a in addOnRows" :key="a.key" variant="divided">
            <template #lead>
              <v-icon size="16" color="primary">{{ a.icon }}</v-icon>
            </template>
            <span class="billing-row__name">{{ a.name }}</span>
            <span class="billing-row__meta">{{ a.description }} · {{ a.priceLabel }}</span>
            <template #trailing>
              <MpStatusChip v-if="a.owned" status="Active" size="sm" />
              <v-btn v-else-if="a.monthly !== null" variant="text" size="small" color="primary" prepend-icon="plus" @click="openAddonDrawer(a)">Add</v-btn>
              <v-btn v-else variant="outlined" size="small" color="primary" @click="salesOpen = true">Talk to sales</v-btn>
            </template>
          </MpListRow>
        </div>
      </v-card>

      <v-card flat border rounded="lg" class="billing-card">
        <div class="billing-card__head">
          <h2 class="mp-section-title">Payment Method</h2>
        </div>
        <div class="payment-row">
          <div class="billing-disc">
            <v-icon size="20">credit-card</v-icon>
          </div>
          <div v-if="plg.active.card" class="payment-row__copy">
            <div class="billing-row__name">Card ending in {{ plg.active.card.last4 }}</div>
            <div class="billing-row__meta">Expires {{ plg.active.card.expiry }}</div>
          </div>
          <div v-else class="payment-row__copy">
            <div class="billing-row__name">No payment method yet</div>
            <div class="billing-row__meta">You add a card when you choose a plan.</div>
          </div>
          <v-btn v-if="plg.active.card" variant="outlined" size="small" color="primary" @click="openCardDialog">Change Card</v-btn>
        </div>
      </v-card>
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
.store-package__body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-32);
}

.store-package__name {
  display: flex;
  flex: 1 1 var(--mp-component-toolbar-searchMinWidth);
  flex-direction: column;
  min-width: 0;
}

.store-package__actions {
  display: flex;
  flex-wrap: wrap;
}

.store-package__meter {
  flex: 1 1 var(--mp-component-toolbar-searchMinWidth);
  min-width: 0;
}

.billing-card {
  padding: var(--mp-component-card-padding);
}

.billing-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  margin-bottom: var(--mp-component-card-gap);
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

/* ─── Plan banner ─────────────────────────────────────────── */
.plan-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--mp-space-16);
  padding: var(--mp-component-card-padding);
  border-radius: var(--mp-component-card-radius);
  background: linear-gradient(135deg, rgb(var(--v-theme-primary)) 0%, rgb(var(--v-theme-secondary)) 100%);
  color: rgb(var(--v-theme-on-primary));
}

.plan-banner__chip {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  height: var(--mp-component-chip-height-sm);
  padding-inline: var(--mp-component-chip-paddingInline);
  border-radius: var(--mp-radius-full);
  margin-bottom: var(--mp-space-8);
  background: color-mix(in oklch, rgb(var(--v-theme-on-primary)) 18%, transparent);
  color: rgb(var(--v-theme-on-primary));
}

.plan-banner__price {
  font-size: var(--mp-fontSize-28);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1;
}

.plan-banner__meta {
  margin-top: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  color: color-mix(in oklch, rgb(var(--v-theme-on-primary)) 78%, transparent);
}

.plan-banner__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mp-space-4);
}

/* ─── Subscriptions ───────────────────────────────────────── */
.subscription-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--mp-space-12);
}

/* Tonal tile inside the bordered card: tint separates, no second hairline. */
.subscription-card,
.usage-card,
.payment-row {
  padding: var(--mp-space-14) var(--mp-space-16);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.subscription-card {
  display: flex;
  gap: var(--mp-space-12);
}

.subscription-card__body {
  flex: 1;
  min-width: 0;
}

.subscription-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8);
  margin-bottom: var(--mp-space-4);
}

.subscription-card__name {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
}

.subscription-card__meta {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
  line-height: 1.6;
}

.subscription-card__actions {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
  margin-top: var(--mp-space-6);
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

/* ─── Payment / invoices ──────────────────────────────────── */
.payment-row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-16);
}

.payment-row__copy {
  flex: 1;
}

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

@media (max-width: $mp-layout-breakpointCompact) {
  .plan-banner__actions {
    align-items: stretch;
    width: 100%;
  }

  .payment-row {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .payment-row .v-btn {
    width: 100%;
  }
}
</style>
