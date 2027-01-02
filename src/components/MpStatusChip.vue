<script setup lang="ts">
import { computed } from 'vue'

type Tone = 'brand' | 'success' | 'warning' | 'danger' | 'neutral'

const props = withDefaults(defineProps<{
  status: string
  type?: 'order' | 'fulfillment' | 'payment' | 'payout' | 'dispute' | 'method' | 'readiness' | 'campaign' | 'contact' | 'ticket' | 'coupon' | 'subscription' | 'invoice' | 'quote' | 'application' | 'priority' | 'connection' | 'stock' | 'report' | 'partner' | 'general'
  size?: 'sm' | 'md' | 'lg'
  variant?: 'flat' | 'tonal' | 'outlined'
  showIcon?: boolean
}>(), {
  type: 'general',
  size: 'md',
  variant: 'tonal',
  showIcon: false,
})

const toneMap: Record<string, Record<string, Tone>> = {
  order: {
    processing: 'brand', completed: 'success', cancelled: 'danger',
    refunded: 'danger', 'on hold': 'warning', archived: 'neutral', pending: 'warning',
  },
  fulfillment: {
    unapproved: 'warning', 'not ready': 'neutral', 'ready for fulfillment': 'brand',
    shipped: 'success', 'return requested': 'danger', cancelled: 'danger', returned: 'neutral',
    fulfilled: 'success', unfulfilled: 'warning', partial: 'brand',
    'awaiting fulfillment': 'warning', picking: 'brand', packed: 'brand', 'ready to ship': 'success',
    // The fulfillment queue's own statuses (src/commerce/fulfillment.ts).
    picked: 'warning', 'label created': 'brand', delivered: 'success',
  },
  payment: {
    paid: 'success', refunded: 'danger', voided: 'neutral', pending: 'warning',
    failed: 'danger', authorised: 'brand', 'partially refunded': 'warning', disputed: 'danger',
    // The live order list's own words (Sales Orders).
    'requires action': 'warning', 'not paid': 'warning',
    // Maropay payment wording (Succeeded / Processing / Cancelled).
    succeeded: 'success', processing: 'warning', cancelled: 'neutral',
  },
  // Maropay payouts. "Sent to bank" is the confirmed event — never "received".
  payout: {
    upcoming: 'brand', 'on hold': 'warning', 'in transit': 'warning', 'sent to bank': 'success', failed: 'danger',
  },
  dispute: {
    'needs response': 'danger', 'under review': 'warning', won: 'success', lost: 'danger', accepted: 'neutral',
  },
  // A payment method's state on one store.
  method: {
    available: 'neutral', 'setup required': 'warning', 'pending approval': 'warning',
    enabled: 'success', unavailable: 'neutral',
  },
  // Maropay's account/store state dimensions — one map, so "submitted", "verified",
  // "ready to activate" and "live" read as distinct steps rather than one "Connected".
  readiness: {
    'not started': 'neutral', 'in progress': 'brand', submitted: 'brand', 'not submitted': 'neutral',
    'under review': 'warning', 'action required': 'danger', verified: 'success', rejected: 'danger', declined: 'danger',
    'not enabled': 'neutral', enabled: 'success', restricted: 'danger', disabled: 'neutral',
    ready: 'success', paused: 'warning', inactive: 'neutral', 'needs setup': 'warning', 'ready to activate': 'brand', live: 'success',
    pending: 'warning',
  },
  campaign: {
    sent: 'success', scheduled: 'brand', draft: 'neutral', sending: 'warning',
    active: 'success', paused: 'warning', completed: 'success', failed: 'danger',
    archived: 'neutral', aborted: 'danger', recurring: 'brand',
    // A collection campaign (Merchandising): Live / Scheduled / Draft / Disabled / Expired.
    live: 'success', disabled: 'neutral', expired: 'neutral',
  },
  contact: {
    active: 'success', subscribed: 'success', unsubscribed: 'neutral', bounced: 'danger',
    pending: 'warning', confirmed: 'success', suspended: 'danger',
    suppressed: 'neutral', spam: 'danger', 'hard bounce': 'danger',
  },
  ticket: {
    open: 'brand', 'in progress': 'warning', 'awaiting reply': 'brand',
    resolved: 'success', closed: 'neutral', 'on hold': 'warning',
    escalated: 'danger', new: 'brand', pending: 'warning',
  },
  // A shopper's subscription: paused is the shopper's choice, on hold waits on the product, payment failed needs someone.
  subscription: {
    active: 'success', paused: 'warning', cancelled: 'neutral', 'on hold': 'warning', 'payment failed': 'danger',
  },
  // A trade account application: pending waits on the merchant, info requested on the applicant.
  invoice: { open: 'brand', 'partly paid': 'warning', overdue: 'danger', paid: 'success', refunded: 'danger', voided: 'neutral' },
  // A quote a company asked for, and an order that came by email: what waits for the store's team first.
  quote: {
    'to answer': 'warning', sent: 'brand', ordered: 'success', expired: 'neutral', declined: 'neutral',
    'needs a contact': 'warning', 'to send': 'neutral', 'not included': 'neutral',
    'to check': 'warning', 'draft order': 'brand', 'set aside': 'neutral',
  },
  application: {
    pending: 'warning', 'info requested': 'brand', approved: 'success', rejected: 'danger',
    withdrawn: 'neutral', revoked: 'neutral',
  },
  coupon: {
    active: 'success', expired: 'neutral', scheduled: 'brand',
    used: 'neutral', disabled: 'neutral',
  },
  priority: {
    critical: 'danger', urgent: 'danger', high: 'danger',
    medium: 'warning', normal: 'neutral', low: 'neutral',
  },
  connection: {
    connected: 'success', disconnected: 'neutral', 'needs setup': 'warning',
    'sync issue': 'danger', 'auth expired': 'danger', syncing: 'warning',
    error: 'danger', healthy: 'success',
    // A store's payment providers: connected and offering, connected but not finished, or switched off.
    active: 'success', 'setup incomplete': 'warning', inactive: 'neutral',
  },
  stock: {
    'in stock': 'success', 'low stock': 'warning', 'out of stock': 'danger',
    backordered: 'warning', discontinued: 'neutral',
  },
  report: {
    // A saved report's Status column shows its schedule mode, not an execution state.
    scheduled: 'warning', recurring: 'brand',
  },
  // The partner portal (src/partners/): an app's and an agency profile's review, and how far a referral has got.
  partner: {
    draft: 'neutral', submitted: 'brand', 'in review': 'warning', 'changes requested': 'danger', approved: 'success', live: 'success', frozen: 'danger', suspended: 'danger', stopped: 'danger',
    // What one person at Maropost asked for and a second one decides.
    'awaiting approval': 'warning', declined: 'neutral', withdrawn: 'neutral',
    'pending approval': 'warning', published: 'success', unpublished: 'neutral', rejected: 'danger',
    'in talks': 'warning', won: 'success', 'not won': 'neutral',
    // Sandbox accounts and handing one over, the team, the agreement, applications.
    'setting up': 'brand', active: 'success', failed: 'danger',
    'not started': 'neutral', 'invitation sent': 'warning', 'signed up': 'brand', 'waiting for payment': 'warning', 'payment failed': 'danger', completed: 'success', expired: 'danger', cancelled: 'neutral',
    invited: 'warning', signed: 'success', 'to sign': 'warning', waiting: 'warning', 'not accepted': 'neutral', replaced: 'neutral',
    // A partner in an account its merchant already has.
    'request sent': 'warning', paused: 'warning', ended: 'neutral',
  },
  general: {
    'in progress': 'brand', 'in review': 'warning', 'awaiting approval': 'warning', cancelled: 'neutral',
    // A stock adjustment somebody else decided on.
    approved: 'success', declined: 'neutral', withdrawn: 'neutral',
    // A goal against its pace (src/profit/goals.ts).
    'on track': 'success', ahead: 'success', reached: 'success', behind: 'warning', missed: 'warning',
    active: 'success', inactive: 'neutral', pending: 'warning', error: 'danger',
    published: 'success', draft: 'neutral', archived: 'neutral', 'unpublished changes': 'warning',
    enabled: 'success', disabled: 'neutral', failed: 'danger', resending: 'warning',
    success: 'success', required: 'brand', optional: 'neutral',
    running: 'brand', paused: 'warning', completed: 'success',
    // Knowledge-source ingestion (chatbot) and catalogue/plan availability (App Store, Billing).
    indexing: 'brand', available: 'neutral', unconfigured: 'neutral',
    // Log levels (LogInspector): error is already danger above.
    info: 'brand', warning: 'warning',
    connected: 'success', disconnected: 'neutral',
    'needs setup': 'warning', 'sync issue': 'danger', 'auth expired': 'danger',
    healthy: 'success', 'needs attention': 'warning', incomplete: 'warning',
    open: 'success', closed: 'neutral', online: 'success', offline: 'danger',
    syncing: 'warning', invited: 'warning', deactivated: 'neutral',
    // Domain verification (landing pages): unverified is a to-do, not a failure.
    verified: 'success', unverified: 'warning',
    // Data journey runs.
    finished: 'success',
    // A marketplace listing, and the tracking sent back to the marketplace (src/marketplace/).
    live: 'success', confirmed: 'success',
  },
}

const iconMap: Record<string, Record<string, string>> = {
  campaign: {
    sent: 'check', scheduled: 'calendar-clock',
    draft: 'pencil', sending: 'send',
    active: 'play-circle', paused: 'pause-circle',
    failed: 'alert-circle', archived: 'archive',
    recurring: 'repeat',
  },
  fulfillment: {
    unapproved: 'alert-circle', 'not ready': 'package',
    'ready for fulfillment': 'package-check', shipped: 'truck',
    'return requested': 'corner-down-left', cancelled: 'circle-x',
    fulfilled: 'check-circle', unfulfilled: 'clock',
  },
  ticket: {
    open: 'alert-circle', 'in progress': 'clock',
    'awaiting reply': 'reply', resolved: 'circle-check',
    closed: 'circle-x', escalated: 'alert-triangle',
    new: 'bell', pending: 'clock', 'on hold': 'pause-circle',
  },
  order: {
    completed: 'check-circle', cancelled: 'x-circle',
    refunded: 'corner-down-left', 'on hold': 'pause-circle',
  },
  payment: {
    paid: 'check-circle', refunded: 'corner-down-left',
    failed: 'alert-circle',
    succeeded: 'check-circle', processing: 'clock', authorised: 'shield-check',
    'partially refunded': 'corner-down-left', disputed: 'shield-alert', cancelled: 'circle-x',
  },
  payout: {
    upcoming: 'calendar-clock', 'on hold': 'circle-pause', 'in transit': 'clock', 'sent to bank': 'check-circle', failed: 'alert-circle',
  },
  dispute: {
    'needs response': 'alert-circle', 'under review': 'clock', won: 'check-circle', lost: 'x-circle', accepted: 'corner-down-left',
  },
  method: {
    'setup required': 'wrench', 'pending approval': 'clock', enabled: 'check-circle', unavailable: 'ban',
  },
  readiness: {
    'not started': 'circle-dashed', 'in progress': 'loader', submitted: 'send', 'not submitted': 'circle-dashed',
    'under review': 'clock', 'action required': 'alert-circle', verified: 'check-circle', rejected: 'x-circle', declined: 'x-circle',
    'not enabled': 'circle-dashed', enabled: 'check-circle', restricted: 'ban', disabled: 'ban',
    ready: 'check-circle', paused: 'pause-circle', inactive: 'circle-dashed', 'needs setup': 'list-checks', 'ready to activate': 'rocket', live: 'check-circle',
    pending: 'clock',
  },
  priority: {
    critical: 'alert-octagon', urgent: 'alert-octagon', high: 'alert-triangle',
    medium: 'circle-alert', normal: 'minus', low: 'minus',
  },
  connection: {
    connected: 'check-circle', disconnected: 'circle-x',
    'needs setup': 'wrench', 'sync issue': 'refresh-cw', 'auth expired': 'key-round',
    active: 'check-circle', 'setup incomplete': 'wrench', inactive: 'circle-dashed',
  },
  stock: {
    'in stock': 'circle-check', 'low stock': 'alert-triangle', 'out of stock': 'circle-x',
  },
}

const TONE_TO_COLOR: Record<Tone, string> = {
  brand: 'primary',
  success: 'success',
  warning: 'warning',
  danger: 'error',
  neutral: 'default',
}

const tone = computed<Tone>(() => {
  const key = props.status.toLowerCase()
  return toneMap[props.type]?.[key] ?? toneMap.general?.[key] ?? 'neutral'
})

/* Stores hold some statuses in lower case ('active', 'invited'); every chip reads the same. */
const label = computed(() => props.status.charAt(0).toUpperCase() + props.status.slice(1))

const chipColor = computed(() => TONE_TO_COLOR[tone.value])

const chipIcon = computed(() => {
  if (!props.showIcon) return undefined
  const key = props.status.toLowerCase()
  return iconMap[props.type]?.[key]
})

const iconPx = computed(() => ({ sm: 11, md: 12, lg: 13 } as const)[props.size])

/* Vuetify's own size names, mapped from the shared sm|md|lg vocabulary (P2-1).
   Its rendered heights (20/24/32) already match component.chip.height.*, but the
   scoped rules below assert the token so the ramp survives a Vuetify default change. */
const vuetifySize = computed(() => ({ sm: 'x-small', md: 'small', lg: 'default' } as const)[props.size])
</script>

<template>
  <v-chip
    :size="vuetifySize"
    :variant="variant"
    :color="chipColor"
    class="mp-status-chip"
    :class="[`mp-status-chip--${size}`, `mp-status-chip--${tone}`]"
    label
  >
    <v-icon v-if="chipIcon" :size="iconPx" class="me-1 mp-status-chip__icon">{{ chipIcon }}</v-icon>
    {{ label }}
  </v-chip>
</template>

<style scoped>
/* Quiet, editorial chips: smaller tracked label, on-container text kept at full
   strength for contrast, tonal fill dropped to ~60% of Vuetify's default. */
.mp-status-chip.v-chip {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: 0.01em;
  padding-inline: var(--mp-component-chip-paddingInline);
  border-radius: var(--mp-component-chip-radius);
}

/* One chip height ramp across the system (P2-4) — was 20/22/34px on three
   unrelated chips. Asserted here rather than inherited from Vuetify's size map. */
.mp-status-chip--sm.v-chip { height: var(--mp-component-chip-height-sm); }
.mp-status-chip--md.v-chip { height: var(--mp-component-chip-height-md); }
.mp-status-chip--lg.v-chip { height: var(--mp-component-chip-height-lg); }

/* Reduce the tonal underlay to ~60% of Vuetify's default (0.12 → 0.072) so the
   container reads as a whisper of colour. Text stays the dark on-container colour,
   so contrast only improves. */
.mp-status-chip.v-chip--variant-tonal :deep(.v-chip__underlay) {
  opacity: 0.072;
}

/* The 0.072 underlay is calibrated for light surfaces and reads as nearly invisible
   on the darker dark-theme surfaces, so raise it in dark mode only. */
.v-theme--maropostDark .mp-status-chip.v-chip--variant-tonal :deep(.v-chip__underlay) {
  opacity: 0.15;
}

/* Flat is the solid fill. Neutral has no theme colour of its own, so Vuetify gave it
   a pale grey with muted ink — a whisper beside the solid green, amber and red. It
   takes the ink panel pair, the system's solid neutral, in both themes. */
.mp-status-chip--neutral.v-chip--variant-flat {
  background: var(--ink-panel-bg);
  color: var(--ink-panel-fg);
}

.mp-status-chip__icon {
  color: currentColor;
  flex-shrink: 0;
}
</style>
