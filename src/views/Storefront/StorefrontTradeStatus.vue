<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { allowedActions, applicationNumber, businessName, canReapply, reapplyFrom, sharedReason, statusLabel } from '@/b2b/applications'
import type { TradeApplication } from '@/b2b/applications'
import { minOrderAmount } from '@/b2b/ordering'
import type { TradeSettings } from '@/b2b/settings'
import { placedOn } from '@/storefront/shopperOrders'
import StorefrontAnchor from './StorefrontAnchor.vue'
import { STOREFRONT } from './storefrontContext'

// A shopper's business account application on a store, on their account page and on
// the application's own page: its number, where it stands, when it was sent, and
// what they can do next. In review: how long the store usually takes, and withdraw
// it. Approved: trade prices are on, the store's minimum order, and Quick order. Not
// approved: the reason only when the store chose to share it, and when they may apply
// again. Closed: trade access was taken back. The rules are src/b2b/applications.ts;
// this only shows them, and says what the shopper asked for with `withdraw`. The
// store and the applicant talk by email, so nothing either wrote is shown here.
// `summary` is for someone who is not signed in as the applicant: the number, the
// status and the dates.

const props = withDefaults(defineProps<{
  application: TradeApplication
  /** The store's trade settings: its minimum order, and when someone it turned down may apply again. */
  settings: TradeSettings
  /** "YYYY-MM-DD": the day the re-apply rule is read on. */
  today: string
  /** The percentage the buyer's price list takes off today. 0: approved, but no price list gives their group a price. */
  discountPct?: number
  /** Only what anyone with the link may know: no reason, nothing to do. */
  summary?: boolean
  /** The number links to the application's own page (on the account page). */
  linked?: boolean
}>(), {
  discountPct: 0,
  summary: false,
  linked: false,
})

const emit = defineEmits<{
  withdraw: []
}>()

const storefront = inject(STOREFRONT)!

type StatusKey = 'pending' | 'approved' | 'rejected' | 'withdrawn' | 'closed'
/** The status in the shopper's words, with an icon: never the colour alone. */
const STATUS: Record<ReturnType<typeof statusLabel>, { key: StatusKey; label: string; icon: string }> = {
  Pending: { key: 'pending', label: 'In review', icon: 'clock' },
  Approved: { key: 'approved', label: 'Approved', icon: 'circle-check' },
  Rejected: { key: 'rejected', label: 'Not approved', icon: 'circle-x' },
  Withdrawn: { key: 'withdrawn', label: 'Withdrawn', icon: 'undo-2' },
  Revoked: { key: 'closed', label: 'Closed', icon: 'ban' },
}
const status = computed(() => STATUS[statusLabel(props.application)])
const day = (date: string): string => placedOn(date, storefront.ownMoneyFormat.value)
const actions = computed(() => (props.summary ? [] : allowedActions(props.application, 'applicant')))
const reviewDays = computed(() => `${props.settings.reviewDays} working ${props.settings.reviewDays === 1 ? 'day' : 'days'}`)

const reason = computed(() => sharedReason(props.application))
const minimum = computed(() => minOrderAmount(props.settings.minOrder, storefront.currency.value))

// Applying again: while the store takes applications, as its re-apply rule allows.
const mayReapply = computed(() => props.settings.enabled && canReapply(props.application, props.settings, props.today))
const reapplyDay = computed(() => reapplyFrom(props.application, props.settings))

// ── Withdraw ─────────────────────────────────────────────────────────
// Asked once more before it happens, as a subscription's cancel is.
const withdrawing = ref(false)
const confirmButton = ref<HTMLButtonElement | null>(null)
const withdrawButton = ref<HTMLButtonElement | null>(null)

async function askWithdraw(): Promise<void> {
  withdrawing.value = true
  await nextTick()
  confirmButton.value?.focus()
}

async function keep(): Promise<void> {
  withdrawing.value = false
  await nextTick()
  withdrawButton.value?.focus()
}

// The application moved on (the store answered, in the admin's tab): an open question goes with the state it was about.
watch(() => props.application.status, () => {
  withdrawing.value = false
})
</script>

<template>
  <div class="sf-trade" :class="{ 'sf-trade--sections': storefront.sectionsDrawing.value }">
    <div class="sf-trade__top">
      <div class="sf-trade__what">
        <h3 class="sf-trade__name">{{ businessName(application) }}</h3>
        <p class="sf-muted">
          <StorefrontAnchor v-if="linked" :href="`/trade/applications/${application.id}`" class="sf-trade__number">Application {{ applicationNumber(application) }}</StorefrontAnchor>
          <template v-else>Application {{ applicationNumber(application) }}</template>
          · Applied {{ day(application.submittedAt) }}
        </p>
      </div>
      <span class="sf-trade__status" :class="`sf-trade__status--${status.key}`">
        <v-icon size="16" aria-hidden="true">{{ status.icon }}</v-icon>
        {{ status.label }}
      </span>
    </div>

    <!-- ── In review ──────────────────────────────────────────── -->
    <p v-if="status.key === 'pending'" class="sf-trade__text">
      We are reviewing your application, and usually answer within {{ reviewDays }}. We’ll email you our answer, and it shows here too.
    </p>

    <!-- ── Approved ───────────────────────────────────────────── -->
    <template v-else-if="status.key === 'approved'">
      <p class="sf-trade__text">
        <template v-if="discountPct > 0">Trade prices are on. The prices you see on this store while signed in are your trade prices.</template>
        <template v-else>Your business account is approved.</template>
        <template v-if="minimum"> Trade orders start at {{ storefront.formatExact(minimum) }}.</template>
      </p>
      <div v-if="!summary" class="sf-trade__actions">
        <StorefrontAnchor href="/quick-order" class="sf-button">Quick order</StorefrontAnchor>
      </div>
    </template>

    <!-- ── Trade access taken back ────────────────────────────── -->
    <template v-else-if="status.key === 'closed'">
      <p class="sf-trade__text">
        <!-- A store that shows prices to approved trade buyers only shows this shopper none now. -->
        <template v-if="settings.access === 'approved'">Your business account was closed on {{ day(application.revoked!.at) }}, so this store no longer shows you its prices.</template>
        <template v-else>Trade prices are off. Your business account was closed on {{ day(application.revoked!.at) }}, so you now see the store’s usual prices.</template>
      </p>
    </template>

    <!-- ── Not approved ───────────────────────────────────────── -->
    <template v-else-if="status.key === 'rejected'">
      <p class="sf-trade__text">We couldn’t approve this application.</p>
      <p v-if="reason && !summary" class="sf-trade__text"><strong>Reason:</strong> {{ reason }}</p>
    </template>

    <!-- ── Withdrawn ──────────────────────────────────────────── -->
    <p v-else class="sf-trade__text">You withdrew this application.</p>

    <!-- Applying again, for an application the store or the applicant closed. -->
    <template v-if="!summary && (status.key === 'rejected' || status.key === 'closed' || status.key === 'withdrawn')">
      <div v-if="mayReapply" class="sf-trade__actions">
        <StorefrontAnchor href="/trade/apply" class="sf-button sf-button--secondary">Apply again</StorefrontAnchor>
      </div>
      <p v-else-if="settings.enabled && reapplyDay" class="sf-trade__text sf-muted">You can apply again from {{ day(reapplyDay) }}.</p>
      <p v-else-if="settings.enabled && status.key !== 'withdrawn'" class="sf-trade__text sf-muted">To have it looked at again, contact the store.</p>
    </template>

    <!-- ── Withdraw ───────────────────────────────────────────── -->
    <template v-if="actions.includes('withdraw')">
      <div v-if="withdrawing" class="sf-trade__ask">
        <p>Withdraw this application? We’ll stop reviewing it.</p>
        <div class="sf-trade__actions">
          <button ref="confirmButton" type="button" class="sf-button" @click="emit('withdraw')">Withdraw application</button>
          <button type="button" class="sf-button sf-button--secondary" @click="keep">Keep it</button>
        </div>
      </div>
      <button v-else ref="withdrawButton" type="button" class="sf-trade__link" @click="askWithdraw">Withdraw application</button>
    </template>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Every painted surface
   here sets its own text colour, so a dark theme cannot put dark text on it. The
   card, its withdraw box and its status follow the account page's subscription card. */
.sf-trade {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 24px;
  border: 1px solid var(--sf-input-border, #c9c9c9);
  border-radius: var(--sf-radius, 8px);
}

.sf-trade p {
  margin: 0;
}

.sf-trade__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 16px;
  width: 100%;
}

.sf-trade__what {
  min-width: 0;
}

.sf-trade__what p {
  margin-top: 4px;
  font-size: 14px;
}

.sf-trade__number {
  color: inherit;
  text-decoration: underline;
}

.sf-trade__name {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.sf-trade__status {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  padding: 4px 12px 4px 10px;
  border-radius: 999px;
  background: #ececec;
  color: #3d3d3d;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.sf-trade__status--pending {
  background: #eef1f6;
  color: #23364f;
}

.sf-trade__status--approved {
  background: #e3f2e6;
  color: #1b4d20;
}

.sf-trade__status--rejected {
  background: #fde4e4;
  color: #8f1414;
}

.sf-trade__text {
  font-size: 15px;
  line-height: 22px;
}

.sf-trade__ask {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-self: stretch;
  padding: 20px;
  border-radius: var(--sf-corner, 8px);
  background: var(--sf-surface, #f7f7f5);
  color: #121011;
}

/* The box sits on its own light surface, so its secondary button takes this surface's text colour. */
.sf-trade__ask .sf-button--secondary {
  color: #121011 !important;
}

.sf-trade__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.sf-trade__actions .sf-button {
  height: 44px;
  padding: 0 18px;
  font-size: 14px;
}

.sf-trade__link {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  text-decoration: underline;
  cursor: pointer;
}

.sf-trade__link:focus-visible {
  outline: 2px solid var(--sf-focus, var(--sf-accent, #2563eb));
  outline-offset: 2px;
}

/* ── The sections drawing ─────────────────────────────────────────
   The card's heading in the theme's heading type, and the status on the theme's quiet
   surface in its text colour, with only the icon in the status's colour. */
.sf-trade--sections .sf-trade__name {
  font-family: var(--sf-heading-font, system-ui), Georgia, serif;
  font-size: 24px;
  font-weight: var(--sf-heading-weight, 600);
  line-height: 1.2;
  text-transform: var(--sf-heading-case, none);
}

.sf-trade--sections .sf-trade__status {
  --sf-status-tone: var(--sf-muted, #5f5f5f);
  padding: 3px 10px 3px 8px;
  border: 1px solid var(--sf-divider, #e3e3e0);
  border-radius: var(--sf-corner, 0px);
  background: var(--sf-surface, #f7f7f5);
  color: var(--sf-text, #121011);
  font-weight: 500;
}

.sf-trade--sections .sf-trade__status :deep(.v-icon) {
  color: var(--sf-status-tone);
}

.sf-trade--sections .sf-trade__status--pending { --sf-status-tone: #2f5d8a; }
.sf-trade--sections .sf-trade__status--approved { --sf-status-tone: #2e6b34; }
.sf-trade--sections .sf-trade__status--rejected { --sf-status-tone: #b3261e; }

.sf-trade--sections .sf-trade__ask {
  color: var(--sf-text, #121011);
}

.sf-trade--sections .sf-trade__ask .sf-button--secondary {
  color: var(--sf-text, #121011) !important;
}

@media (max-width: 640px) {
  .sf-trade {
    padding: 16px;
  }

  .sf-trade__top {
    flex-direction: column;
  }
}
</style>
