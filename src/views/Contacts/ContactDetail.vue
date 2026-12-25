<script setup lang="ts">
import { ref, computed, toRaw } from 'vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useRoute, useRouter } from 'vue-router'
import { LOYALTY_TIER_LABELS, useContactsStore } from '@/stores/useContacts'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'
import { useRetailStore } from '@/stores/useRetail'
import { useAccountsStore } from '@/stores/useAccounts'
import { useTicketsStore } from '@/stores/useTickets'
import { orderStatusOf } from '@/commerce/orderRules'
import { orderTotal } from '@/commerce/registerSales'
import { byDisplayDate, calendarDay, shortDate } from '@/utils/displayDate'
import { formatMoneyParts } from '@/utils/formatMoneyParts'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { downloadCsv, type CsvColumn } from '@/utils/exportCsv'
import type { Contact } from '@/stores/useContacts'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpErrorState from '@/components/MpErrorState.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const store = useContactsStore()
const retail = useRetailStore()
const toast = useToast()

/** `own`: someone signed up for the account, so there is no sample history: only what is on record. */
const { own, contacts, orders } = useAccountRecords(() => useAccountsStore().activeId)
const contactId = computed(() => Number(route.params.id))
const contact = computed(() => contacts.value.find((c) => c.id === contactId.value))
const detail = computed(() => store.getContactDetail(contactId.value))
/** The contact's orders on record in Commerce, online and at a register, then their sample history. */
const contactOrders = computed(() => {
  const email = contact.value?.email.trim().toLowerCase()
  const placed = orders.value
    .filter((o) => o.pos?.customerId === contactId.value || (!!email && o.customer.email.toLowerCase() === email))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.placedAt ?? '').localeCompare(a.placedAt ?? '') || b.id - a.id)
    .map((o) => ({
      id: o.orderNumber,
      orderId: o.id as number | undefined,
      date: calendarDay(o.date),
      amount: orderTotal(o),
      total: formatMoneyParts(orderTotal(o), o.currency).formatted,
      items: o.itemCount,
      status: orderStatusOf(o),
      paymentStatus: o.paymentStatus,
      fulfillmentStatus: o.fulfillmentStatus,
    }))
  // The contact's own count has the orders on record in it already.
  const before = (detail.value?.orders ?? []).slice(0, Math.max(0, (contact.value?.orders ?? 0) - placed.length))
  return newestFirst([...placed, ...before.map((o) => ({ ...o, orderId: undefined, amount: o.total, total: formatCurrencyCents(o.total) }))])
})

/** The sample records come in no order of their own. */
function newestFirst<T extends { date: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => byDisplayDate(b.date, a.date))
}

/** What a contact who has ordered brings in and how often they order, over everyone in Contacts. */
const averageBuyer = (() => {
  const buyers = toRaw(contacts.value).filter((c) => c.orders > 0)
  const each = (sum: number) => sum / Math.max(1, buyers.length)
  return {
    value: each(buyers.reduce((sum, c) => sum + parseFloat(c.revenue), 0)),
    orders: each(buyers.reduce((sum, c) => sum + c.orders, 0)),
    /** A first buyer has nobody to be compared with. */
    shown: !own.value || buyers.length > 1,
  }
})()
/** The contact's own figure. One whose orders on record were not all counted on it (a trade buyer's) has what those come to. */
const lifetimeValue = computed(() => contactOrders.value.length > (contact.value?.orders ?? 0)
  ? contactOrders.value.reduce((sum, o) => sum + o.amount, 0)
  : parseFloat(contact.value?.revenue ?? '0') || 0)

async function copyUid() {
  try {
    await navigator.clipboard.writeText(detail.value?.uid ?? '')
    toast.success('UID copied')
  } catch {
    toast.error('Could not copy the UID')
  }
}

function goToContacts() {
  router.push(`/accounts/${route.params.accountId}/contacts`)
}

// Export this contact as a single-row CSV
const contactCsvColumns: CsvColumn<Contact>[] = [
  { title: 'First Name', value: 'firstName' },
  { title: 'Last Name', value: 'lastName' },
  { title: 'Email', value: 'email' },
  { title: 'Phone', value: 'phone' },
  { title: 'Company', value: (r) => r.company ?? '' },
  { title: 'Location', value: 'location' },
  { title: 'Status', value: 'status' },
  { title: 'Score', value: 'score' },
  { title: 'Tags', value: (r) => r.tags.join('; ') },
  { title: 'Revenue', value: 'revenue' },
  { title: 'Orders', value: 'orders' },
  { title: 'Created', value: 'createdAt' },
]
function exportContact() {
  if (!contact.value) return
  downloadCsv(`contact-${contact.value.firstName}-${contact.value.lastName}`.toLowerCase(), [{ ...contact.value, orders: contactOrders.value.length, revenue: lifetimeValue.value.toFixed(2) }], contactCsvColumns)
  toast.success('Contact exported')
}

// Delete
const deleteDialog = ref(false)
function confirmDelete() {
  if (contact.value) store.deleteContact(contact.value.id)
  goToContacts()
}

// The company this contact buys for on trade terms, when an application of theirs was approved (Commerce › B2B › Companies).
const tradeCompany = computed(() => {
  const email = contact.value?.email.trim().toLowerCase()
  const approved = email ? useTradeAccountsStore().applications.find((app) => app.status === 'Approved' && !app.revoked && app.applicant.email.trim().toLowerCase() === email) : undefined
  return approved ? useTradeAccountsStore().companyOf(approved) : undefined
})

// Add tags
const tagInput = ref('')
function addContactTag() {
  const value = tagInput.value.trim()
  if (!value || !contact.value) return
  store.addContactTags(contact.value.id, [value])
  tagInput.value = ''
  toast.success('Tag added')
}
function removeContactTag(tag: string) {
  if (!contact.value) return
  store.updateContact(contact.value.id, { tags: contact.value.tags.filter(t => t !== tag) })
  toast.success('Tag removed')
}

/** Kept with the contact in an account of someone's own. */
function setDoNot(key: 'doNotEmail' | 'doNotSms', on: boolean | null) {
  if (detail.value) detail.value[key] = on === true
  if (own.value) store.updateContact(contactId.value, { [key]: on === true })
}

// Tab state
const activeTab = ref('overview')
const engagementSubTab = ref('emails')
const campaignSubTab = ref('email')

// Edit drawer
const editDrawer = ref(false)
const editForm = ref({ firstName: '', lastName: '', email: '', phone: '', company: '' })

// A contact is identified by email or phone — the New contact rule: at least one has to stay.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const editSubmitted = ref(false)
const editHasIdentifier = computed(() => editForm.value.email.trim() !== '' || editForm.value.phone.trim() !== '')
const editEmailError = computed(() => {
  const email = editForm.value.email.trim()
  return email && !EMAIL_RE.test(email) ? 'Enter a valid email address, for example name@company.com' : ''
})
const editEmailMessages = computed(() => {
  if (!editSubmitted.value) return []
  if (!editHasIdentifier.value) return ['Add an email address or a phone number']
  return editEmailError.value ? [editEmailError.value] : []
})

function openEditDrawer() {
  if (!contact.value) return
  editSubmitted.value = false
  editForm.value = {
    firstName: contact.value.firstName ?? '',
    lastName: contact.value.lastName ?? '',
    email: contact.value.email ?? '',
    phone: contact.value.phone,
    company: contact.value.company || '',
  }
  editDrawer.value = true
}
function saveEdit() {
  if (!contact.value) return
  editSubmitted.value = true
  if (!editHasIdentifier.value || editEmailError.value) return
  store.updateContact(contact.value.id, {
    firstName: editForm.value.firstName,
    lastName: editForm.value.lastName,
    email: editForm.value.email,
    phone: editForm.value.phone,
    company: editForm.value.company || null,
  })
  editDrawer.value = false
  toast.success('Changes saved')
}

// Computed helpers
// A contact may have no name (New contact only needs an email or phone), so the heading falls back to how they are identified.
const fullName = computed(() => {
  const c = contact.value
  if (!c) return ''
  return `${c.firstName} ${c.lastName}`.trim() || c.email || c.phone || 'Unnamed contact'
})
const initials = computed(() => {
  if (!contact.value) return ''
  const ln = contact.value.lastName ?? ''
  return `${contact.value.firstName[0] ?? ''}${ln[0] ?? ''}`
})

const campaigns = computed(() => [...(detail.value?.campaigns ?? [])].sort((a, b) => byDisplayDate(b.sentDate, a.sentDate)))
const emailCampaigns = computed(() => campaigns.value.filter(c => c.type === 'email'))
const smsCampaigns = computed(() => campaigns.value.filter(c => c.type === 'sms'))
const tickets = computed(() => {
  if (!own.value) return newestFirst(detail.value?.tickets ?? [])
  const email = contact.value?.email.trim().toLowerCase()
  return newestFirst(useTicketsStore().tickets
    .filter((ticket) => !!email && ticket.customerEmail.toLowerCase() === email)
    .map(({ id, subject, status, priority, createdAt, assignee }) => ({ id, subject, status, priority, date: shortDate(createdAt), assignee: assignee || 'Unassigned' })))
})
const abandonedCarts = computed(() => newestFirst(detail.value?.abandonedCarts ?? []))

/** What the contact did with emails, or their tickets, whichever is chosen. */
const engagementFigures = computed(() => {
  const e = detail.value?.engagement
  if (!e) return []
  if (own.value) {
    if (engagementSubTab.value === 'emails' || !tickets.value.length) return []
    const being = (...statuses: string[]) => tickets.value.filter((ticket) => statuses.includes(ticket.status)).length
    return [
      { label: 'Total', value: tickets.value.length },
      { label: 'Open', value: being('Open') },
      { label: 'Solved', value: being('Solved', 'Closed') },
      { label: 'On hold', value: being('On Hold') },
    ]
  }
  return engagementSubTab.value === 'emails'
    ? [
        { label: 'Sends', value: e.email.sends },
        { label: 'Opens', value: e.email.opens, rate: e.email.openRate },
        { label: 'Clicks', value: e.email.clicks, rate: e.email.clickRate },
        { label: 'Bounces', value: e.email.bounces, rate: e.email.bounceRate },
      ]
    : [
        { label: 'Total', value: e.tickets.total },
        { label: 'Open', value: e.tickets.open },
        { label: 'Solved', value: e.tickets.solved },
        { label: 'On hold', value: e.tickets.onHold },
      ]
})

const emailLists = computed(() => detail.value?.lists.filter(l => l.type === 'email') ?? [])
const smsLists = computed(() => detail.value?.lists.filter(l => l.type === 'sms') ?? [])

// Timeline — show the most recent handful; expand for the rest (keeps the page short)
const TIMELINE_PREVIEW = 8
const showAllTimeline = ref(false)
/** Purchases are the Orders tab's, not the sample history's own: the two tabs say the same. */
const timeline = computed(() => newestFirst([
  ...contactOrders.value.map((o) => ({ id: o.id, type: 'order_placed', icon: 'shopping-cart', title: `Order ${o.id} placed`, date: o.date, statuses: [o.status] })),
  ...(detail.value?.timeline ?? []).filter((entry) => entry.type !== 'order_placed'),
]))
const visibleTimeline = computed(() => (showAllTimeline.value ? timeline.value : timeline.value.slice(0, TIMELINE_PREVIEW)))


// Order table headers — column-priority responsive (core: Order / Total / Status)
const orderHeaders = [
  { title: 'Order', key: 'id', width: '120px' },
  { title: 'Date', key: 'date', sort: byDisplayDate, nowrap: true, hideBelow: 'md' as const },
  { title: 'Items', key: 'items', align: 'center' as const, hideBelow: 'lg' as const },
  { title: 'Total', key: 'total', align: 'end' as const },
  { title: 'Status', key: 'status' },
  { title: 'Payment', key: 'paymentStatus', hideBelow: 'lg' as const },
  { title: 'Fulfillment', key: 'fulfillmentStatus', hideBelow: 'lg' as const },
]

// Ticket table headers — column-priority responsive (core: Subject / Status)
const ticketHeaders = [
  { title: 'ID', key: 'id', width: '80px', hideBelow: 'sm' as const },
  { title: 'Subject', key: 'subject' },
  { title: 'Status', key: 'status' },
  { title: 'Priority', key: 'priority', hideBelow: 'md' as const },
  { title: 'Date', key: 'date', sort: byDisplayDate, nowrap: true, hideBelow: 'lg' as const },
  { title: 'Assignee', key: 'assignee', hideBelow: 'lg' as const },
]

// Cart table headers — column-priority responsive (core: Cart ID / Total / Recovered)
const cartHeaders = [
  { title: 'Cart ID', key: 'id' },
  { title: 'Date', key: 'date', sort: byDisplayDate, nowrap: true, hideBelow: 'md' as const },
  { title: 'Items', key: 'items', align: 'center' as const, hideBelow: 'md' as const },
  { title: 'Total', key: 'total', align: 'end' as const },
  { title: 'Recovered', key: 'recovered', align: 'center' as const },
]

const { visibleHeaders: visibleOrderHeaders } = useResponsiveTableHeaders(orderHeaders)
const { visibleHeaders: visibleTicketHeaders } = useResponsiveTableHeaders(ticketHeaders)
const { visibleHeaders: visibleCartHeaders } = useResponsiveTableHeaders(cartHeaders)
</script>

<template>
  <div v-if="contact && detail" class="h-100 d-flex flex-column gap-5">

    <!-- ── Page Header ────────────────────────────────────────────────────── -->
    <MpPageHeader
      :title="fullName"
      :back-to="`/accounts/${route.params.accountId}/contacts`"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="pencil" class="text-none" @click="openEditDrawer">Edit Contact</v-btn>
        <MpRowActionsMenu ariaLabel="Contact actions" :itemLabel="fullName">
          <MpMenuItem icon="share" title="Export" @click="exportContact" />
          <v-divider class="my-1" />
          <MpMenuItem icon="trash-2" title="Delete" danger @click="deleteDialog = true" />
        </MpRowActionsMenu>
      </template>
    </MpPageHeader>

    <!-- ── Two-Column Layout ──────────────────────────────────────────────── -->
    <div class="d-flex gap-5 content-area">

      <!-- ═══ LEFT SIDEBAR ══════════════════════════════════════════════════ -->
      <div class="contact-sidebar">
        <div class="d-flex flex-column gap-4">

        <!-- Card 1: Profile -->
        <v-card flat border rounded="lg" class="overflow-hidden">
          <!-- Identity -->
          <div class="d-flex align-center gap-4 px-5 pt-5 pb-4">
            <v-avatar size="56" class="flex-shrink-0 border">
              <v-img :src="contact.avatarUrl" :alt="fullName" cover>
                <template #placeholder>
                  <div class="avatar-fallback-lg">{{ initials }}</div>
                </template>
                <template #error>
                  <div class="avatar-fallback-lg">{{ initials }}</div>
                </template>
              </v-img>
            </v-avatar>
            <div class="min-w-0">
              <div class="mp-section-title text-truncate">{{ fullName }}</div>
              <div v-if="tradeCompany" class="text-body-2 text-truncate">
                <RouterLink :to="{ name: 'CompanyDetail', params: { accountId: route.params.accountId, id: tradeCompany.id } }" class="mp-link">{{ tradeCompany.name }}</RouterLink>
                <span class="text-medium-emphasis"> · Trade buyer</span>
              </div>
              <div v-else-if="contact.company" class="text-body-2 text-medium-emphasis text-truncate">{{ contact.company }}</div>
              <MpStatusChip :status="contact.status ?? ''" type="contact" size="sm" class="mt-1" />
            </div>
          </div>

          <!-- Score bar -->
          <div v-if="!own || contact.score" class="px-5 mb-4">
            <div class="d-flex align-center justify-space-between mb-1">
              <span class="text-caption text-medium-emphasis font-weight-medium">Contact Score</span>
              <span class="text-caption font-weight-bold" :class="contact.score >= 70 ? 'text-success' : contact.score >= 40 ? 'text-warning' : 'text-error'">{{ contact.score }}/100</span>
            </div>
            <v-progress-linear :aria-label="`Contact score: ${contact.score} of 100`" :model-value="contact.score" :color="contact.score >= 70 ? 'success' : contact.score >= 40 ? 'warning' : 'error'" rounded height="6" />
          </div>

          <v-divider />

          <!-- Detail fields -->
          <div class="d-flex flex-column gap-0 px-5 py-3">
            <div v-if="contact.email" class="detail-row-v2">
              <v-icon size="16" class="detail-row-v2__icon">mail</v-icon>
              <span class="detail-row-v2__label">Email</span>
              <a :href="`mailto:${contact.email}`" class="detail-row-v2__value detail-row-v2__link">{{ contact.email }}</a>
            </div>
            <div v-if="contact.phone" class="detail-row-v2">
              <v-icon size="16" class="detail-row-v2__icon">phone</v-icon>
              <span class="detail-row-v2__label">Phone</span>
              <span class="detail-row-v2__value">{{ contact.phone }}</span>
            </div>
            <div class="detail-row-v2">
              <v-icon size="16" class="detail-row-v2__icon">calendar</v-icon>
              <span class="detail-row-v2__label">Created</span>
              <span class="detail-row-v2__value">{{ calendarDay(contact.createdAt) }}</span>
            </div>
            <div class="detail-row-v2">
              <v-icon size="16" class="detail-row-v2__icon">map-pin</v-icon>
              <span class="detail-row-v2__label">Location</span>
              <span class="detail-row-v2__value">{{ contact.location }}</span>
            </div>
            <template v-for="field in detail.customFields" :key="field.label">
              <div class="detail-row-v2">
                <v-icon size="16" class="detail-row-v2__icon">{{ field.label === 'Source' ? 'globe' : field.label === 'Gender' ? 'user' : 'layers' }}</v-icon>
                <span class="detail-row-v2__label">{{ field.label }}</span>
                <span class="detail-row-v2__value">{{ field.value }}</span>
              </div>
            </template>
            <!-- For a support request or an import, not for reading: last, and copied whole. -->
            <div class="detail-row-v2">
              <v-icon size="16" class="detail-row-v2__icon">fingerprint</v-icon>
              <span class="detail-row-v2__label">UID</span>
              <span class="detail-row-v2__value detail-row-v2__value--id" :title="detail.uid">{{ detail.uid }}</span>
              <v-btn icon variant="text" size="x-small" class="detail-row-v2__copy" aria-label="Copy UID" @click="copyUid"><v-icon size="16">copy</v-icon></v-btn>
            </div>
          </div>
        </v-card>

        <!-- In-store loyalty, when this shopper is enrolled at a register -->
        <v-card v-if="contact.loyalty" flat border rounded="lg" class="dc-card">
          <MpSectionHeader title="In-store loyalty" />
          <div class="d-flex align-center ga-2 mb-4">
            <v-chip size="small" variant="tonal" color="primary">{{ LOYALTY_TIER_LABELS[contact.loyalty.tier] }}</v-chip>
            <span class="text-body-2 text-medium-emphasis">
              Member since {{ calendarDay(contact.loyalty.memberSince) }}
            </span>
          </div>
          <v-row dense>
            <v-col cols="4">
              <div class="text-caption text-medium-emphasis">Points</div>
              <div class="text-body-1 font-weight-bold">{{ contact.loyalty.points.toLocaleString() }}</div>
            </v-col>
            <v-col cols="4">
              <div class="text-caption text-medium-emphasis">Visits</div>
              <div class="text-body-1 font-weight-bold">{{ contact.loyalty.visits }}</div>
            </v-col>
            <v-col cols="4">
              <div class="text-caption text-medium-emphasis">Home store</div>
              <div class="text-body-2 font-weight-medium">{{ retail.locationName(contact.loyalty.homeLocationId) }}</div>
            </v-col>
          </v-row>
          <p v-if="contact.loyalty.notes" class="text-body-2 text-medium-emphasis mt-4 mb-0">
            {{ contact.loyalty.notes }}
          </p>
        </v-card>

        <!-- Card 2: Tags -->
        <v-card flat border rounded="lg" class="dc-card">
          <MpSectionHeader :title="`Contact Tags (${contact.tags?.length ?? 0})`" />
          <div v-if="contact.tags?.length" class="d-flex flex-wrap gap-2 mb-4">
            <v-chip
              v-for="tag in contact.tags"
              :key="tag"
              size="small"
              variant="tonal"
              color="secondary"
              closable
              @click:close="removeContactTag(tag)"
            >{{ tag }}</v-chip>
          </div>
          <div v-else class="text-body-2 text-medium-emphasis mb-4">No contact tags to show.</div>
          <!-- Compact, detail-free: this is an inline add control in a summary
               card, not a form field. -->
          <v-text-field
            v-model="tagInput"
            label="Add contact tag"
            hide-details
            append-inner-icon="plus"
            @keyup.enter="addContactTag"
            @click:append-inner="addContactTag"
          />
        </v-card>

        <!-- Card 3: Lists & Subscriptions -->
        <v-card flat border rounded="lg" class="dc-card">
          <MpSectionHeader title="Contact Lists">
            <template #actions>
              <RouterLink class="mp-link text-body-2" :to="{ name: 'ContactLists', params: { accountId: route.params.accountId } }">All lists</RouterLink>
            </template>
          </MpSectionHeader>

          <div class="dc-sublabel mb-2">Email Subscription ({{ emailLists.length }})</div>
          <div v-if="emailLists.length" class="d-flex flex-wrap gap-2 mb-4">
            <v-chip v-for="l in emailLists" :key="l.name" size="small" :color="l.subscribed ? 'primary' : 'grey'" variant="tonal">{{ l.name }}</v-chip>
          </div>
          <div v-else class="text-body-2 text-medium-emphasis mb-4">No email subscriptions.</div>

          <div class="dc-sublabel mb-2">SMS Subscription ({{ smsLists.length }})</div>
          <div v-if="smsLists.length" class="d-flex flex-wrap gap-2 mb-4">
            <v-chip v-for="l in smsLists" :key="l.name" size="small" :color="l.subscribed ? 'primary' : 'grey'" variant="tonal">{{ l.name }}</v-chip>
          </div>
          <div v-else class="text-body-2 text-medium-emphasis mb-4">No SMS subscriptions.</div>

          <v-divider class="mb-3" />

          <div class="d-flex align-center justify-space-between mb-2">
            <span class="text-body-2">Add to Do Not Email List</span>
            <v-switch :model-value="detail.doNotEmail" @update:model-value="setDoNot('doNotEmail', $event)" aria-label="Add to Do Not Email List" hide-details density="compact" />
          </div>
          <div class="d-flex align-center justify-space-between mb-3">
            <span class="text-body-2">Add to Do Not SMS List</span>
            <v-switch :model-value="detail.doNotSms" @update:model-value="setDoNot('doNotSms', $event)" aria-label="Add to Do Not SMS List" hide-details density="compact" />
          </div>

          <div class="d-flex align-center gap-4">
            <div class="d-flex align-center gap-2"><span class="dc-dot dc-dot--on" aria-hidden="true" /><span class="text-caption">Subscribed</span></div>
            <div class="d-flex align-center gap-2"><span class="dc-dot" aria-hidden="true" /><span class="text-caption">Unsubscribed</span></div>
          </div>
        </v-card>

        </div><!-- end inner flex column -->
      </div>

      <!-- ═══ RIGHT CONTENT AREA ════════════════════════════════════════════ -->
      <div class="flex-grow-1 d-flex flex-column overflow-hidden right-content">

        <!-- Tab bar -->
        <v-tabs v-model="activeTab" density="compact" color="primary" show-arrows class="mb-4 flex-shrink-0">
          <v-tab value="overview">Overview</v-tab>
          <v-tab value="campaigns">
            Campaigns
            <v-badge v-if="detail.campaigns.length" :content="detail.campaigns.length" color="primary" inline class="ml-1" />
          </v-tab>
          <v-tab value="tickets">Tickets</v-tab>
          <v-tab value="orders">Orders</v-tab>
          <v-tab value="abandoned">Abandoned Cart List</v-tab>
        </v-tabs>

        <!-- Tab content -->
        <v-window v-model="activeTab" class="flex-grow-1">

          <!-- ─── OVERVIEW TAB ──────────────────────────────────────────── -->
          <v-window-item value="overview">
            <div class="d-flex flex-column gap-5 pa-1">

              <!-- KPI Grid — four headline metrics; ticket counts live in Engagement > Tickets -->
              <v-row v-if="!own || contactOrders.length" dense>
                <v-col v-if="!own" cols="6" lg="3">
                  <MpKpiCard label="Response Rate" :value="detail.responseRate.email" icon="mail" color="primary" class="h-100">
                    <div class="text-body-2 text-medium-emphasis mt-1">{{ detail.responseRate.sms }} SMS</div>
                  </MpKpiCard>
                </v-col>
                <v-col v-if="!own" cols="6" lg="3"><MpKpiCard label="Ideal Response Time" :value="detail.idealResponseTime" icon="clock" color="info" class="h-100" /></v-col>
                <v-col cols="6" :lg="own ? 6 : 3"><MpKpiCard label="Lifetime Value" :value="formatCurrencyCents(lifetimeValue)" icon="banknote" color="success" :sub-stat="averageBuyer.shown ? `vs. ${formatCurrency(averageBuyer.value)} for the average buyer` : undefined" class="h-100" /></v-col>
                <v-col cols="6" :lg="own ? 6 : 3"><MpKpiCard label="Number of Orders" :value="contactOrders.length" icon="shopping-cart" color="secondary" :sub-stat="averageBuyer.shown ? `vs. ${averageBuyer.orders.toFixed(1)} for the average buyer` : undefined" class="h-100" /></v-col>
              </v-row>

              <!-- Customer Engagement Section -->
              <v-card flat border rounded="lg" class="dc-card">
                <MpSectionHeader title="Customer Engagement" />

                <v-tabs v-model="engagementSubTab" density="compact" color="primary" show-arrows class="mb-3">
                  <v-tab value="emails">Emails</v-tab>
                  <v-tab value="tickets">Tickets</v-tab>
                </v-tabs>

                <p v-if="!engagementFigures.length" class="text-body-2 text-medium-emphasis mb-6">
                  {{ engagementSubTab === 'emails' ? 'No email has been sent to this contact yet.' : 'This contact has no support tickets.' }}
                </p>
                <dl v-else class="ce-stats">
                  <div v-for="figure in engagementFigures" :key="figure.label">
                    <dt class="ce-stat__label">{{ figure.label }}</dt>
                    <dd class="ce-stat__value">
                      {{ figure.value.toLocaleString() }}
                      <span v-if="figure.rate" class="ce-stat__rate">{{ figure.rate }}</span>
                    </dd>
                  </div>
                </dl>

                <!-- History Timeline -->
                <div class="d-flex align-center justify-space-between mb-3">
                  <div class="mp-section-title">History Timeline</div>
                  <span class="mp-meta-label text-medium-emphasis">{{ timeline.length }} {{ timeline.length === 1 ? 'event' : 'events' }}</span>
                </div>
                <div class="ce-timeline">
                  <div v-for="(entry, idx) in visibleTimeline" :key="entry.id" class="ce-event">
                    <span class="ce-event__node">
                      <v-icon size="16">{{ entry.icon }}</v-icon>
                    </span>
                    <div class="ce-event__body" :class="{ 'ce-event__body--last': idx === visibleTimeline.length - 1 }">
                      <span class="ce-event__title">{{ entry.title }}</span>
                      <MpStatusChip v-for="s in entry.statuses" :key="s" :status="s" :type="entry.type === 'order_placed' ? 'order' : 'campaign'" size="sm" />
                      <span class="ce-event__time">{{ entry.date }}</span>
                    </div>
                  </div>
                </div>
                <div v-if="timeline.length > TIMELINE_PREVIEW" class="mt-2">
                  <v-btn
                    variant="text"
                    size="small"
                    class="text-none"
                    color="primary"
                    :append-icon="showAllTimeline ? 'chevron-up' : 'chevron-down'"
                    @click="showAllTimeline = !showAllTimeline"
                  >
                    {{ showAllTimeline ? 'Show less' : `Show all ${timeline.length} events` }}
                  </v-btn>
                </div>
              </v-card>

              <!-- Insights (eRFM · Brands · Keywords) -->
              <v-card flat border rounded="lg" class="dc-card">
                <MpSectionHeader title="Insights" />
                <div class="dc-insights">
                  <div>
                    <div class="dc-sublabel mb-2">eRFM Customer Group</div>
                    <div v-if="own" class="text-body-2 text-medium-emphasis">No group yet. It comes from what the contact opens and buys.</div>
                    <dl v-else class="mp-label-value dc-label-value">
                      <div>
                        <dt>RFM group</dt>
                        <dd>{{ detail.erfm.rfmGroup }}</dd>
                      </div>
                      <div>
                        <dt>Engagement level</dt>
                        <dd>{{ detail.erfm.engagementLevel }}</dd>
                      </div>
                    </dl>
                  </div>
                  <div>
                    <div class="dc-sublabel mb-2">Brands ({{ detail.brands.length }})</div>
                    <div v-if="detail.brands.length" class="d-flex flex-wrap gap-2">
                      <v-chip v-for="b in detail.brands" :key="b" size="small" variant="tonal">{{ b }}</v-chip>
                    </div>
                    <div v-else class="text-body-2 text-medium-emphasis">No brands yet. Add the customer to a branded list to send emails.</div>
                  </div>
                  <div>
                    <div class="dc-sublabel mb-2">Most Engaging Keywords ({{ detail.keywords.length }})</div>
                    <div v-if="detail.keywords.length" class="d-flex flex-wrap gap-2">
                      <v-chip v-for="kw in detail.keywords" :key="kw" size="small" variant="tonal">{{ kw }}</v-chip>
                    </div>
                    <div v-else class="text-body-2 text-medium-emphasis">No keywords data available.</div>
                  </div>
                </div>
              </v-card>

            </div>
          </v-window-item>

          <!-- ─── CAMPAIGNS TAB ─────────────────────────────────────────── -->
          <v-window-item value="campaigns">
            <div class="pa-1">
              <v-tabs v-model="campaignSubTab" density="compact" color="primary" show-arrows class="mb-4">
                <v-tab value="email">Email Campaigns ({{ emailCampaigns.length }})</v-tab>
                <v-tab value="sms">SMS Campaigns ({{ smsCampaigns.length }})</v-tab>
              </v-tabs>

              <div v-if="campaignSubTab === 'email' && emailCampaigns.length" class="d-flex flex-column gap-3">
                <v-card v-for="c in emailCampaigns" :key="c.id" flat border rounded="lg" class="dc-row d-flex align-center flex-wrap gap-3">
                  <v-avatar color="primary" size="36" variant="tonal">
                    <v-icon size="18">mail</v-icon>
                  </v-avatar>
                  <div class="flex-grow-1">
                    <div class="text-body-2 font-weight-medium">{{ c.name }}</div>
                    <div class="d-flex gap-2 mt-1 flex-wrap">
                      <MpStatusChip v-for="s in c.statuses" :key="s" :status="s" type="campaign" size="sm" />
                    </div>
                  </div>
                  <div class="text-caption text-medium-emphasis text-no-wrap">{{ c.sentDate }}</div>
                </v-card>
              </div>

              <div v-else-if="campaignSubTab === 'sms' && smsCampaigns.length" class="d-flex flex-column gap-3">
                <v-card v-for="c in smsCampaigns" :key="c.id" flat border rounded="lg" class="dc-row d-flex align-center flex-wrap gap-3">
                  <v-avatar color="info" size="36" variant="tonal">
                    <v-icon size="18">message-circle</v-icon>
                  </v-avatar>
                  <div class="flex-grow-1">
                    <div class="text-body-2 font-weight-medium">{{ c.name }}</div>
                    <div class="d-flex gap-2 mt-1 flex-wrap">
                      <MpStatusChip v-for="s in c.statuses" :key="s" :status="s" type="campaign" size="sm" />
                    </div>
                  </div>
                  <div class="text-caption text-medium-emphasis text-no-wrap">{{ c.sentDate }}</div>
                </v-card>
              </div>

              <MpEmptyState
                v-else
                icon="mail-x"
                title="No campaigns found"
                description="No campaigns have been sent to this contact yet."
              />
            </div>
          </v-window-item>

          <!-- ─── TICKETS TAB ───────────────────────────────────────────── -->
          <v-window-item value="tickets">
            <div class="pa-1">
              <v-card v-if="tickets.length" flat border rounded="lg">
                <v-data-table
                  :headers="visibleTicketHeaders"
                  :items="tickets"
                  items-per-page="10"
                  density="comfortable"
                  class="bg-transparent"
                >
                  <template v-slot:item.status="{ item }">
                    <MpStatusChip :status="item.status" type="ticket" size="sm" />
                  </template>
                  <template v-slot:item.priority="{ item }">
                    <MpStatusChip :status="item.priority" type="priority" size="sm" />
                  </template>
                </v-data-table>
              </v-card>
              <MpEmptyState
                v-else
                icon="headset"
                title="No tickets"
                description="This contact has no support tickets."
              />
            </div>
          </v-window-item>

          <!-- ─── ORDERS TAB ────────────────────────────────────────────── -->
          <v-window-item value="orders">
            <div class="pa-1">
              <div class="mp-section-title mb-3">All Orders ({{ contactOrders.length }})</div>
              <v-card v-if="contactOrders.length" flat border rounded="lg">
                <v-data-table
                  :headers="visibleOrderHeaders"
                  :items="contactOrders"
                  items-per-page="10"
                  density="comfortable"
                  class="bg-transparent"
                >
                  <template v-slot:item.id="{ item }">
                    <RouterLink v-if="item.orderId" class="mp-link" :to="{ name: 'OrderDetail', params: { accountId: route.params.accountId, orderId: item.orderId } }">{{ item.id }}</RouterLink>
                    <template v-else>{{ item.id }}</template>
                  </template>
                  <template v-slot:item.total="{ item }">
                    <span class="font-weight-medium">{{ item.total }}</span>
                  </template>
                  <template v-slot:item.status="{ item }">
                    <MpStatusChip :status="item.status" type="order" size="sm" />
                  </template>
                  <template v-slot:item.paymentStatus="{ item }">
                    <MpStatusChip :status="item.paymentStatus" type="payment" size="sm" />
                  </template>
                  <template v-slot:item.fulfillmentStatus="{ item }">
                    <MpStatusChip :status="item.fulfillmentStatus" type="fulfillment" size="sm" />
                  </template>
                </v-data-table>
              </v-card>
              <MpEmptyState
                v-else
                icon="shopping-cart"
                title="No orders"
                description="This contact has not placed any orders yet."
              />
            </div>
          </v-window-item>

          <!-- ─── ABANDONED CART TAB ────────────────────────────────────── -->
          <v-window-item value="abandoned">
            <div class="pa-1">
              <v-card v-if="detail.abandonedCarts.length" flat border rounded="lg">
                <v-data-table
                  :headers="visibleCartHeaders"
                  :items="abandonedCarts"
                  items-per-page="10"
                  density="comfortable"
                  class="bg-transparent"
                >
                  <template v-slot:item.id="{ item }">
                    <div class="py-2">
                      <div>{{ item.id }}</div>
                      <div class="text-caption text-medium-emphasis">{{ item.items.map((line) => line.name).join(', ') }}</div>
                    </div>
                  </template>
                  <template v-slot:item.items="{ item }">
                    {{ item.items.length }} item{{ item.items.length !== 1 ? 's' : '' }}
                  </template>
                  <template v-slot:item.total="{ item }">
                    <span class="font-weight-medium">${{ item.total.toFixed(2) }}</span>
                  </template>
                  <template v-slot:item.recovered="{ item }">
                    <MpStatusChip :status="item.recovered ? 'Recovered' : 'Not Recovered'" type="general" size="sm" />
                  </template>
                </v-data-table>
              </v-card>
              <MpEmptyState
                v-else
                icon="shopping-cart"
                title="No abandoned carts"
                description="This contact has no abandoned carts."
              />
            </div>
          </v-window-item>

        </v-window>
      </div>
    </div>

    <!-- ── Edit Contact Drawer ────────────────────────────────────────────── -->
    <MpDrawerWrapper v-model="editDrawer" title="Edit Contact" subtitle="Update contact information">
      <MpFormGrid :cols="2">
        <v-text-field v-model="editForm.firstName" label="First Name" />
        <v-text-field v-model="editForm.lastName" label="Last Name" />
        <v-text-field
          v-model="editForm.email"
          label="Email"
          type="email"
          class="mp-form-grid__full"
          :error="editEmailMessages.length > 0"
          :error-messages="editEmailMessages"
        />
        <v-text-field
          v-model="editForm.phone"
          label="Phone"
          class="mp-form-grid__full"
          :error="editSubmitted && !editHasIdentifier"
        />
        <v-text-field v-model="editForm.company" label="Company" class="mp-form-grid__full" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="editDrawer = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="saveEdit">Save Changes</v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- Delete confirmation -->
    <MpConfirmDialog
      v-model="deleteDialog"
      title="Delete contact?"
      :message="`Delete ${fullName}? This permanently removes the contact and cannot be undone.`"
      confirm-label="Delete"
      danger
      @confirm="confirmDelete"
    />

  </div>

  <!-- ── Not found ──────────────────────────────────────────────────────── -->
  <div v-else class="pa-10">
    <MpErrorState
      emphasis="prominent"
      illustration="not-found"
      title="Contact not found"
      description="This contact may have been deleted, or the link is incorrect."
      action-label="Back to all contacts"
      action-icon="arrow-left"
      @action="goToContacts"
    />
  </div>
</template>

<style scoped lang="scss">
/* Card roots inset on the card token, never a pa-* utility (recipe B1). */
.dc-card {
  padding: var(--mp-component-card-padding);
}

/* Campaign rows: list-row insets; wraps so the action pair never clips. */
.dc-row {
  padding: var(--mp-component-listItem-paddingBlock) var(--mp-space-16);
}

/* Sentence-case sub-heading inside a card: the label ramp, muted. */
.dc-sublabel {
  font-size: var(--mp-text-label-fontSize);
  font-weight: var(--mp-text-label-fontWeight);
  color: var(--on-surface-muted);
}

/* ── Profile card ───────────────────────────────────── */
.avatar-fallback-lg {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--primary-container);
  color: var(--on-primary-container);
  font-weight: var(--mp-fontWeight-bold);
  font-size: var(--mp-fontSize-20);
}

/* ── Two-column layout — the page scrolls as one; no viewport constants ── */
.contact-sidebar {
  flex: 0 0 var(--mp-layout-detailSidebarWidth);
  min-width: 0;
}

.right-content {
  min-width: 0;
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .content-area {
    flex-direction: column;
  }

  .contact-sidebar {
    flex-basis: auto;
    width: 100%;
  }
}

/* ── Detail rows (icon + label + value) ─────────────── */
.detail-row-v2 {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-component-listItem-paddingBlock) 0;
  border-bottom: 1px solid var(--border-subtle);
}

.detail-row-v2:last-child {
  border-bottom: none;
}

.detail-row-v2__icon {
  color: var(--on-surface-muted);
  flex-shrink: 0;
}

.detail-row-v2__label {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--on-surface-muted);
  white-space: nowrap;
  min-width: var(--mp-space-64);
}

.detail-row-v2__value {
  min-width: 0;
  margin-left: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  text-align: right;
}

.detail-row-v2__value--id {
  flex: 0 1 calc(2 * var(--mp-space-64));
  font-family: var(--mp-fontFamily-mono);
  font-weight: var(--mp-fontWeight-regular);
  color: var(--on-surface-muted);
}

/* The button is as tall as the row's text, so its row is no taller than the others. */
.detail-row-v2__copy {
  margin-block: calc(-1 * var(--mp-space-6));
}

.detail-row-v2__link {
  color: var(--on-surface);
  text-decoration: none;
}

.detail-row-v2__link:hover,
.detail-row-v2__link:focus-visible {
  color: var(--accent-default);
  text-decoration: underline;
  text-underline-offset: var(--mp-space-2);
}

.detail-row-v2__link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: var(--mp-radius-4);
}

.min-w-0 { min-width: 0; }

/* Subscription legend dots (recipe D4). */
.dc-dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
  background: var(--on-surface-muted);
}
.dc-dot--on { background: var(--accent-default); }

.dc-insights {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-24);
}

/* eRFM pairs stack in the first of the three columns. */
.dc-label-value {
  grid-template-columns: 1fr;
  gap: var(--mp-space-12);
}

/* ── Engagement figures ─────────────────────────────── */
.ce-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-16);
  margin: 0 0 var(--mp-space-20);
  padding-block-end: var(--mp-space-20);
  border-bottom: 1px solid var(--border-subtle);
}

.ce-stat__label {
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
}

.ce-stat__value {
  margin: 0;
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
  color: var(--on-surface);
}

.ce-stat__rate {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-regular);
  color: var(--on-surface-muted);
}

@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  .ce-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dc-insights {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  .detail-row-v2__label {
    min-width: 0;
  }

  .detail-row-v2__link {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}

/* ── Timeline — neutral glyph nodes + connecting hairline ─── */
.ce-timeline {
  display: flex;
  flex-direction: column;
}

.ce-event {
  display: flex;
  gap: var(--mp-space-12);
  position: relative;
}

.ce-event:not(:last-child)::before {
  content: '';
  position: absolute;
  left: calc(var(--mp-space-24) / 2);
  top: var(--mp-space-24);
  bottom: 0;
  width: 1px;
  background: var(--border-subtle);
}

.ce-event__node {
  flex-shrink: 0;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border-radius: var(--mp-radius-full);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--surface-primary);
  border: 1px solid var(--border-subtle);
  color: var(--on-surface-muted);
  z-index: 1;
}

.ce-event__body {
  display: flex;
  flex-grow: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-8);
  min-width: 0;
  min-height: var(--mp-space-24);
  padding-bottom: var(--mp-space-16);
}

.ce-event__body--last {
  padding-bottom: 0;
}

.ce-event__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface);
}

.ce-event__time {
  margin-inline-start: auto;
  font-size: var(--mp-fontSize-12);
  color: var(--on-surface-muted);
  font-variant-numeric: tabular-nums;
}

/* No room beside the title: the date takes its own line under it. */
@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  .ce-event__time {
    flex-basis: 100%;
    margin-inline-start: 0;
  }
}
</style>
