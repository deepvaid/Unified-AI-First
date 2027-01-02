<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { emailKey } from '@/b2b/accounts'
import type { InboxOrder } from '@/b2b/accounts'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { useCommerceStore } from '@/stores/useCommerce'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { INBOX_STATUSES, inboxStatus } from './deskStatus'

// Commerce › B2B › Emailed Orders: orders buyers send by email. Da Vinci reads each one; staff check it against the
// email (EmailedOrder.vue) and it becomes an order like any other. The reading is src/b2b/emailOrder.ts.
const route = useRoute()
const router = useRouter()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const channels = useSalesChannelsStore()
const accountId = computed(() => String(route.params.accountId))
const stores = computed(() => channels.channelsForAccount(accountId.value).filter(({ id }) => trade.settingsFor(id).enabled))
/** Where buyers of a store send them. */
const addressOf = (id: string) => `${id.replace(/-demo$/, '')}@orders.maropost.example`

const sentAt = (at: string) => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const all = computed(() => stores.value.flatMap((store) => desk.inboxOf(store.id).map((one) => {
  const buyer = trade.buyers.find((who) => who.company.channelId === store.id && emailKey(who.email) === emailKey(one.email.from.email))
  return { one, id: one.email.id, channelId: store.id, store: store.name, subject: one.email.subject || 'No subject', who: one.email.from.name, company: buyer?.company.name ?? 'Not a buyer here', at: one.email.at, when: sentAt(one.email.at), status: inboxStatus(one, commerce.draftOrders) }
})).sort((a, b) => b.at.localeCompare(a.at)))
const active = ref('All')
const search = ref('')
const tabs = computed(() => ['All', ...INBOX_STATUSES].map((key) => ({ key, label: key, count: all.value.filter(({ status }) => key === 'All' || status === key).length })))
const rows = computed(() => all.value.filter((row) => (active.value === 'All' || row.status === active.value) && [row.subject, row.who, row.company, row.store, row.one.email.body].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())))
const headers = [
  { title: 'Email', key: 'subject' }, { title: 'From', key: 'who', hideBelow: 'sm' as const }, { title: 'Store', key: 'store', hideBelow: 'lg' as const },
  { title: 'Came in', key: 'at', hideBelow: 'md' as const }, { title: 'Status', key: 'status' },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const to = (row: { channelId: string; one: InboxOrder }) => ({ name: 'EmailedOrder', params: { accountId: accountId.value, channelId: row.channelId, id: row.one.email.id } })

/* ── An email somebody pastes in ── */

const addresses = ref(false)
const pasting = ref(false)
const form = ref({ channelId: '', from: '', subject: '', body: '' })
const tried = ref(false)
watch(pasting, (now) => { if (now) { form.value = { channelId: stores.value[0]?.id ?? '', from: '', subject: '', body: '' }; tried.value = false } })
const problems = computed(() => ({ from: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.from.trim()) ? '' : 'Enter the address it was sent from.', body: form.value.body.trim() ? '' : 'Paste what the email says.' }))
function read() {
  tried.value = true
  if (problems.value.from || problems.value.body || !form.value.channelId) return
  const { channelId, from, subject, body } = form.value
  const buyer = trade.buyers.find((who) => who.company.channelId === channelId && emailKey(who.email) === emailKey(from))
  const id = desk.addEmail(channelId, { from: { name: buyer?.name ?? from.trim(), email: from.trim() }, subject: subject.trim() || 'Pasted email', body: body.trim() })
  pasting.value = false
  void router.push({ name: 'EmailedOrder', params: { accountId: accountId.value, channelId, id } })
}
function copy(address: string) {
  void navigator.clipboard?.writeText(address)
  toast.success('Address copied')
}
</script>

<template>
  <div class="d-flex flex-column h-100 ga-5">
    <MpPageHeader title="Emailed orders" subtitle="Da Vinci reads the orders your buyers email. You check them before anything is placed.">
      <template v-if="stores.length" #actions><v-btn variant="text" @click="addresses = true">Where to send them</v-btn><v-btn variant="outlined" prepend-icon="clipboard-paste" @click="pasting = true">Paste an email</v-btn></template>
      <template v-if="all.length" #tabs><MpFilterTabs v-model="active" :tabs="tabs" aria-label="Status of the emailed order" /></template>
    </MpPageHeader>
    <v-card flat border rounded="lg">
      <MpDataTableToolbar v-if="all.length" v-model:search="search" title="Emails" :total-count="rows.length" search-placeholder="Search by company, subject or words" />
      <v-data-table :headers="visibleHeaders" :items="rows" hover density="comfortable" :hide-default-header="!all.length" :hide-default-footer="rows.length <= 10" @click:row="(_: Event, row: { item: { channelId: string; one: InboxOrder } }) => router.push(to(row.item))">
        <template #item.subject="{ item }">
          <div class="py-2"><RouterLink :to="to(item)" class="mp-link font-weight-medium" @click.stop>{{ item.subject }}</RouterLink>
            <span v-if="!isVisible('at')" class="d-block text-caption text-medium-emphasis">{{ [isVisible('who') ? '' : item.company, item.when].filter(Boolean).join(' · ') }}</span></div>
        </template>
        <template #item.who="{ item }"><div class="py-2"><span class="text-body-2">{{ item.company }}</span><span class="d-block text-caption text-medium-emphasis">{{ item.who }}</span></div></template>
        <template #item.at="{ item }"><span class="text-no-wrap">{{ item.when }}</span></template>
        <template #item.status="{ item }"><MpStatusChip type="quote" :status="item.status" size="sm" /></template>
        <template #no-data>
          <MpEmptyState v-if="all.length" icon="search-x" title="No emails match" description="Try another status or search." />
          <MpEmptyState v-else emphasis="prominent" illustration="empty-messages" title="No emailed orders" description="Forward a buyer’s email to your store’s address, or paste one to try it." />
        </template>
      </v-data-table>
    </v-card>
    <MpDialog v-model="addresses" title="Where to send them" subtitle="Each store has its own address. Give it to your buyers, or forward their emails there.">
      <div><MpListRow v-for="store in stores" :key="store.id" variant="divided" :title="addressOf(store.id)" :subtitle="store.name">
        <template #trailing><v-btn variant="text" size="small" :aria-label="`Copy ${addressOf(store.id)}`" @click="copy(addressOf(store.id))">Copy</v-btn></template>
      </MpListRow></div>
      <template #footer><v-btn color="primary" variant="flat" @click="addresses = false">Done</v-btn></template>
    </MpDialog>
    <MpDialog v-model="pasting" title="Paste an email" subtitle="Da Vinci reads the products, how many, the PO number and where it goes.">
      <v-select v-if="stores.length > 1" v-model="form.channelId" :items="stores" item-title="name" item-value="id" label="Store" />
      <v-text-field v-model="form.from" label="Sent from *" type="email" placeholder="nina@example.com" :error-messages="tried ? problems.from : ''" />
      <v-text-field v-model="form.subject" label="Subject" />
      <v-textarea v-model="form.body" label="What it says *" rows="7" placeholder="Please send 10 x TQ-BRK-4471 and a dozen oil filters. PO 1052." :error-messages="tried ? problems.body : ''" />
      <template #footer><v-btn variant="text" @click="pasting = false">Cancel</v-btn><v-btn color="primary" variant="flat" @click="read">Read it</v-btn></template>
    </MpDialog>
  </div>
</template>
