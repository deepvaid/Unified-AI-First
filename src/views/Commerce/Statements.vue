<script setup lang="ts">
// Commerce › B2B › Statements: what companies owe a store, who is late and by how long, and the orders that wait because
// they go over a company's credit. A company opens its statement (Statement.vue). The sums are src/b2b/statements.ts.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AGES, whoOwes } from '@/b2b/statements'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { useTradeStore } from '@/composables/useTradeStore'
import { localDateKey } from '@/maropay/model'
import { parseDecimal, sum, zero } from '@/maropay/money'
import { useCommerceStore } from '@/stores/useCommerce'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import TradeStoreHeader from '@/components/b2b/TradeStoreHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const trade = useTradeAccountsStore()
const commerce = useCommerceStore()
const accountId = computed(() => String(route.params.accountId))
const { storeId, currency, format } = useTradeStore(accountId)
const { orders } = useAccountRecords(accountId)
const today = localDateKey(Date.now())

const owes = computed(() => whoOwes(trade.invoices.filter(({ channelId }) => channelId === storeId.value), today, currency.value))
const total = computed(() => sum(owes.value.map((one) => one.total), currency.value))
const late = computed(() => sum(owes.value.map((one) => one.late), currency.value))
const lateCount = computed(() => owes.value.filter((one) => one.late.amount > 0).length)
const rows = computed(() => owes.value.map((one) => ({ ...one, id: one.companyId, name: trade.companyById(one.companyId)?.name ?? 'A company that was removed', note: one.oldest ? `Oldest is ${one.oldest} ${one.oldest === 1 ? 'day' : 'days'} late` : 'Nothing late' })))
const share = (one: { total: { amount: number }; ages: Record<string, { amount: number }> }, key: string) => `${(one.ages[key]!.amount / one.total.amount) * 100}%`

const headers = [
  { title: 'Company', key: 'name' }, { title: 'Owes', key: 'total.amount', align: 'end' as const },
  ...AGES.map(({ key, title }) => ({ title, key: `ages.${key}.amount`, align: 'end' as const, hideBelow: 'md' as const })),
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const to = (companyId: string) => ({ name: 'Statement', params: { accountId: accountId.value, companyId } })

/* ── Orders over a limit ── */

const held = computed(() => orders.value.filter((order) => order.channelId === storeId.value && order.overCredit && order.status === 'On Hold'))
const amount = (text: string | undefined) => format(parseDecimal(text ?? '0', currency.value) ?? zero(currency.value))
function release(id: number) {
  const order = commerce.getOrderById(id)
  if (commerce.releaseOrder(id) && order) toast.success(`Order ${order.orderNumber} can be packed`)
}
const cancelling = ref<{ id: number; orderNumber: string }>()
</script>

<template>
  <div class="d-flex flex-column h-100 ga-5">
    <TradeStoreHeader title="Statements" subtitle="What companies owe you, and who is late." />
    <v-card v-if="held.length" flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader :title="`${held.length} ${held.length === 1 ? 'order waits' : 'orders wait'} for you`" description="Over the company’s credit limit. Nothing is packed until you let it go." />
      <MpListRow v-for="order in held" :key="order.id" variant="divided" :title="`${order.orderNumber} · ${trade.companyById(order.companyId ?? '')?.name ?? order.customer.name}`" :subtitle="`${amount(order.total)}, ${amount(order.overCredit)} over the limit`">
        <template #actions>
          <v-btn variant="text" :aria-label="`Cancel order ${order.orderNumber}`" @click="cancelling = order">Cancel it</v-btn>
          <v-btn variant="outlined" :aria-label="`Let order ${order.orderNumber} go`" @click="release(order.id)">Let it go</v-btn>
        </template>
      </MpListRow>
    </v-card>
    <v-card flat border rounded="lg">
      <div v-if="rows.length" class="st__top">
        <h2 class="st__sentence"><span class="is-ink">{{ rows.length }} {{ rows.length === 1 ? 'company' : 'companies' }}</span> {{ rows.length === 1 ? 'owes' : 'owe' }} you <span class="is-ink">{{ format(total) }}</span><template v-if="late.amount">. <span class="is-late">{{ format(late) }} is late</span>, from {{ lateCount }} of them</template>.</h2>
      </div>
      <v-data-table :headers="visibleHeaders" :items="rows" hover density="comfortable" :hide-default-header="!rows.length" :hide-default-footer="rows.length <= 10" @click:row="(_: Event, row: { item: { companyId: string } }) => router.push(to(row.item.companyId))">
        <template #item.name="{ item }">
          <div class="py-3 st__who">
            <RouterLink :to="to(item.companyId)" class="mp-link font-weight-medium" @click.stop>{{ item.name }}</RouterLink>
            <span class="d-block text-caption" :class="item.oldest ? 'st__late' : 'text-medium-emphasis'">{{ item.note }}</span>
            <span class="st__bar" aria-hidden="true"><i v-for="age in AGES" :key="age.key" :class="`is-${age.key}`" :style="{ width: share(item, age.key) }" /></span>
          </div>
        </template>
        <template #[`item.total.amount`]="{ item }"><strong class="st__sum">{{ format(item.total) }}</strong><span v-if="!isVisible('ages.soon.amount') && item.late.amount" class="d-block text-caption st__late">{{ format(item.late) }} late</span></template>
        <template v-for="age in AGES" :key="age.key" #[`item.ages.${age.key}.amount`]="{ item }"><span class="st__sum" :class="{ 'text-medium-emphasis': !item.ages[age.key].amount }">{{ item.ages[age.key].amount ? format(item.ages[age.key]) : '—' }}</span></template>
        <template #no-data><MpEmptyState emphasis="prominent" illustration="empty-payments" title="Nobody owes you anything" description="When a company orders on account, what it owes shows here until it is paid." /></template>
      </v-data-table>
    </v-card>
    <MpConfirmDialog :model-value="!!cancelling" danger :title="`Cancel order ${cancelling?.orderNumber ?? ''}?`" message="Its invoice is voided, and the company owes nothing for it." confirm-label="Cancel order" cancel-label="Keep order" @update:model-value="(now: boolean) => { if (!now) cancelling = undefined }" @confirm="cancelling && commerce.cancelOrder(cancelling.id)" />
  </div>
</template>

<style scoped lang="scss">
.st__top {
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-space-12);
}

.st__sentence {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
  text-wrap: pretty;
  font-variant-numeric: tabular-nums;

  .is-ink {
    color: var(--text-primary);
  }

  .is-late {
    color: var(--neg-ink);
  }
}

.st__sum {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.st__late {
  color: var(--neg-ink);
}

/* How late the money is, at a glance. The figures beside it say the same. */
.st__bar {
  display: flex;
  overflow: hidden;
  width: 180px;
  max-width: 100%;
  height: var(--mp-space-4);
  margin-top: var(--mp-space-6);
  border-radius: var(--mp-radius-full);
  background: var(--border-subtle);

  .is-d30 {
    background: var(--warn);
  }

  .is-d60,
  .is-more {
    background: var(--neg);
  }
}
</style>
