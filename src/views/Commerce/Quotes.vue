<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { invoiceDate } from '@/b2b/invoices'
import { quoteStanding, quoteSums, quotesInOrder } from '@/b2b/quotes'
import type { Quote } from '@/b2b/quotes'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { localDateKey } from '@/maropay/model'
import { formatStorePrice } from '@/storefront/price'
import { placedOn } from '@/storefront/shopperOrders'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { QUOTE_STATUS } from './deskStatus'

// Commerce › B2B › Quotes: what companies asked a price for, those that wait for an answer first, the oldest on top.
const route = useRoute()
const router = useRouter()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const channels = useSalesChannelsStore()
const accountId = computed(() => String(route.params.accountId))
const today = localDateKey(Date.now())

const all = computed(() => quotesInOrder(channels.channelsForAccount(accountId.value).flatMap(({ id }) => desk.quotesOn(id))).map((quote) => {
  const store = channels.channels.find(({ id }) => id === quote.channelId)
  const units = quote.lines.reduce((sum, { qty }) => sum + qty, 0)
  return {
    quote, id: quote.id, number: quote.number, company: trade.companyById(quote.companyId)?.name ?? 'A company that was removed', by: quote.buyer.name, store: store?.name ?? '',
    what: `${units} ${units === 1 ? 'item' : 'items'}, ${quote.lines[0]?.name ?? ''}${quote.lines.length > 1 ? ` and ${quote.lines.length - 1} more` : ''}`,
    total: formatStorePrice(quoteSums(quote.lines, store?.webStore?.currency ?? 'USD').total, store?.webStore?.locale),
    status: QUOTE_STATUS[quoteStanding(quote, today)], day: dayOf(quote),
  }
}))
/** The day that matters for it now: how long it has waited, or until when it stands. */
function dayOf(quote: Quote): string {
  const stands = quoteStanding(quote, today)
  if (stands === 'Requested') return `Asked ${placedOn(quote.askedAt)}`
  return (stands === 'Sent' || stands === 'Expired') && quote.validUntil ? `${stands === 'Sent' ? 'Until' : 'Ended'} ${invoiceDate(quote.validUntil)}` : `Closed ${placedOn(quote.closedAt ?? quote.askedAt)}`
}
const active = ref('All')
const search = ref('')
const tabs = computed(() => ['All', ...new Set(Object.values(QUOTE_STATUS))].map((key) => ({ key, label: key, count: all.value.filter(({ status }) => key === 'All' || status === key).length })))
const rows = computed(() => all.value.filter((row) => (active.value === 'All' || row.status === active.value) && [row.number, row.company, row.by, row.store, row.what].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())))

const headers = [
  { title: 'Quote', key: 'number' }, { title: 'Company', key: 'company' }, { title: 'For', key: 'what', sortable: false, hideBelow: 'md' as const },
  { title: 'Comes to', key: 'total', align: 'end' as const, sortable: false, hideBelow: 'sm' as const }, { title: 'When', key: 'day', sortable: false, hideBelow: 'md' as const }, { title: 'Status', key: 'status' },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const to = (quote: Quote) => ({ name: 'QuoteDetail', params: { accountId: accountId.value, channelId: quote.channelId, number: quote.number } })
</script>

<template>
  <div class="d-flex flex-column h-100 ga-5">
    <MpPageHeader title="Quotes" subtitle="Companies ask for a price on a bigger order. Answer with yours, and how long it stands.">
      <template v-if="all.length" #tabs><MpFilterTabs v-model="active" :tabs="tabs" aria-label="Quote status" /></template>
    </MpPageHeader>
    <v-card flat border rounded="lg">
      <MpDataTableToolbar v-if="all.length" v-model:search="search" title="Quotes" :total-count="rows.length" search-placeholder="Search by quote, company or product" />
      <v-data-table :headers="visibleHeaders" :items="rows" hover density="comfortable" :hide-default-header="!all.length" :hide-default-footer="rows.length <= 10" @click:row="(_: Event, row: { item: { quote: Quote } }) => router.push(to(row.item.quote))">
        <template #item.number="{ item }"><RouterLink :to="to(item.quote)" class="mp-link font-weight-medium" @click.stop>{{ item.number }}</RouterLink></template>
        <template #item.company="{ item }">
          <div class="py-2"><span class="text-body-2">{{ item.company }}</span><span class="d-block text-caption text-medium-emphasis">{{ [item.by, item.store].filter(Boolean).join(' · ') }}</span>
            <span v-if="!isVisible('day')" class="d-block text-caption text-medium-emphasis">{{ [isVisible('total') ? '' : item.total, item.day].filter(Boolean).join(' · ') }}</span></div>
        </template>
        <template #item.total="{ item }"><span class="text-no-wrap">{{ item.total }}</span></template>
        <template #item.day="{ item }"><span class="text-no-wrap">{{ item.day }}</span></template>
        <template #item.status="{ item }"><MpStatusChip type="quote" :status="item.status" size="sm" /></template>
        <template #no-data>
          <MpEmptyState v-if="all.length" icon="search-x" title="No quotes match" description="Try another status or search." />
          <MpEmptyState v-else emphasis="prominent" illustration="empty-orders" title="Nobody has asked for a quote" description="A company’s buyer asks from the cart. What they ask for shows here, ready to answer." />
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>
