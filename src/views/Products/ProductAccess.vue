<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { inRule } from '@/b2b/productAccess'
import type { AccessRule } from '@/b2b/productAccess'
import { whoForText } from '@/b2b/whoFor'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { catalogFor } from '@/storefront/catalog'
import { useCommerceStore } from '@/stores/useCommerce'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'

// Commerce › B2B › Product Access: products a store keeps for some companies, or the only ones a company sees.
// The rules are in src/b2b/productAccess.ts, kept with the store's other business account records.

const route = useRoute()
const router = useRouter()
const toast = useToast()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()
const commerce = useCommerceStore()
const accountId = computed(() => String(route.params.accountId))

interface Row { key: string; channelId: string; rule: AccessRule; title: string; store: string; who: string; does: string; status: string }
const all = computed<Row[]>(() => salesChannels.channelsForAccount(accountId.value).flatMap((channel) => trade.accessFor(channel.id).map((rule) => {
  const count = catalogFor(commerce.products, channel.id, true).filter((product) => inRule(rule, product)).length
  const products = `${count} ${count === 1 ? 'product' : 'products'}`
  return { key: `${channel.id}/${rule.id}`, channelId: channel.id, rule, title: rule.title, store: channel.name, who: whoForText(rule), does: rule.mode === 'private' ? `Only they see ${products}` : `They see only ${products}`, status: rule.status }
})))
const search = ref('')
const rows = computed(() => all.value.filter((row) => [row.title, row.store, row.who].some((text) => text.toLowerCase().includes(search.value.trim().toLowerCase()))))

const headers = [
  { title: 'Name', key: 'title', sortable: true },
  { title: 'What it does', key: 'does' },
  { title: 'For', key: 'who', hideBelow: 'md' as const },
  { title: 'Store', key: 'store', sortable: true, hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', sortable: true, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 56 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const folded = (row: Row) => (['who', 'store', 'status'] as const).filter((key) => !isVisible(key)).map((key) => row[key]).join(' · ')
const editRoute = (row: Row) => ({ name: 'ProductAccessEdit', params: { accountId: accountId.value, channelId: row.channelId, ruleId: String(row.rule.id) } })
const newRoute = computed(() => ({ name: 'ProductAccessNew', params: { accountId: accountId.value } }))

function turn(row: Row) {
  const status = row.rule.status === 'Active' ? 'Draft' : 'Active'
  trade.saveAccess(row.channelId, { ...row.rule, status })
  toast.success(status === 'Active' ? `${row.title} is on` : `${row.title} is off. Every shopper sees its products.`)
}
const deleting = ref<Row>()
function remove() {
  if (!deleting.value) return
  trade.deleteAccess(deleting.value.channelId, deleting.value.rule.id)
  toast.success(`${deleting.value.title} is deleted`)
}
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <MpPageHeader title="Product access" subtitle="Keep products for some companies, or show a company only what you agreed.">
      <template #actions><v-btn color="primary" variant="flat" prepend-icon="plus" :to="newRoute">New access rule</v-btn></template>
    </MpPageHeader>
    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar v-if="all.length" v-model:search="search" title="Access rules" :total-count="rows.length" search-placeholder="Search by name, store or customer" />
      <v-data-table :headers="visibleHeaders" :items="rows" item-value="key" hover density="comfortable" class="flex-grow-1" :hide-default-footer="rows.length <= 10" @click:row="(_: Event, row: { item: Row }) => router.push(editRoute(row.item))">
        <template #item.title="{ item }">
          <div class="py-2">
            <RouterLink :to="editRoute(item)" class="mp-link text-body-2 font-weight-medium" @click.stop>{{ item.title }}</RouterLink>
            <div v-if="folded(item)" class="text-caption text-medium-emphasis">{{ folded(item) }}</div>
          </div>
        </template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" size="sm" /></template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu :ariaLabel="`Actions for ${item.title}`">
            <MpMenuItem title="Edit" icon="pencil" :to="editRoute(item)" />
            <MpMenuItem :title="item.rule.status === 'Active' ? 'Switch off' : 'Switch on'" icon="power" @click="turn(item)" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="deleting = item" />
          </MpRowActionsMenu>
        </template>
        <template #no-data>
          <MpEmptyState v-if="!all.length" emphasis="prominent" illustration="empty-products" title="Every shopper sees every product" description="Keep some for your dealers, or show a company only the products you agreed on." action-label="New access rule" action-icon="plus" @action="router.push(newRoute)" />
          <MpEmptyState v-else icon="search-x" title="No rules match" description="Try another name, store or customer." />
        </template>
      </v-data-table>
    </v-card>
    <MpConfirmDialog :model-value="!!deleting" danger :title="`Delete ${deleting?.title ?? ''}?`" :message="deleting?.rule.status === 'Active' ? 'Every shopper sees its products again, straight away.' : 'It is off, so nothing changes in the store.'" confirm-label="Delete" @update:model-value="(open: boolean) => { if (!open) deleting = undefined }" @confirm="remove" />
  </div>
</template>
