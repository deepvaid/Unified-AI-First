<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { STAFF_ROLE_LABELS, useRetailStore, type Register } from '@/stores/useRetail'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { formatAgo } from '@/composables/useRelativeTime'
import { useToast } from '@/composables/useToast'
import { localDateKey } from '@/utils/localDate'
import { byThisTime, orderTotal } from '@/commerce/registerSales'
import { bestSellers, hourLabel, saleAmount, salesOn, takenByHour, takingsBy, tradingHours } from '@/commerce/storeDay'
import { storeArt } from '@/business/storeArt'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'

// The day at the registers of these stores: sales by the hour against yesterday, registers that need
// someone, what each store took (or each person, inside one store), what is selling and the latest
// sales. Retail's overview, and the Overview of an offline store's page.

const props = defineProps<{ locationIds: string[] }>()
/** A store's name was pressed, in the list of stores. */
const emit = defineEmits<{ pick: [locationId: string] }>()

const route = useRoute()
const store = useRetailStore()
const commerce = useCommerceStore()
const accountId = computed(() => route.params.accountId as string)
const several = computed(() => props.locationIds.length > 1)
const stores = computed(() => store.storeLocations.filter((location) => props.locationIds.includes(location.id)))

const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
const plural = (count: number, one: string) => `${count.toLocaleString('en-US')} ${one}${count === 1 ? '' : 's'}`

/* ── The day so far, against yesterday ────────────────────────── */
const now = new Date()
const today = localDateKey(now)
const yesterday = localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
const todaySales = computed(() => salesOn(commerce.posOrders, today, props.locationIds))
const yesterdaySales = computed(() => salesOn(commerce.posOrders, yesterday, props.locationIds))

const hours = computed(() => {
  const span = tradingHours(todaySales.value, yesterdaySales.value)
  const taken = takenByHour(todaySales.value, span)
  const before = takenByHour(yesterdaySales.value, span)
  return span.map((hour, i) => ({ label: hourLabel(hour), value: taken[i]!, compare: before[i]! }))
})

const total = (sales: Order[]) => sales.reduce((sum, sale) => sum + saleAmount(sale), 0)
const soFar = computed(() => total(todaySales.value))
/** "+15.8% on yesterday by now", or nothing when yesterday had sold nothing by now. */
const change = computed(() => {
  const before = total(yesterdaySales.value.filter((order) => byThisTime(order, now)))
  return before ? Math.round(((soFar.value - before) / before) * 1000) / 10 : null
})
const dayStats = computed(() => [
  { label: 'Sales', value: String(todaySales.value.length) },
  { label: 'Average sale', value: money(todaySales.value.length ? soFar.value / todaySales.value.length : 0) },
  { label: 'Yesterday, whole day', value: money(total(yesterdaySales.value)) },
])

/* ── Registers that need someone ──────────────────────────────── */
// One taken off the floor on purpose is not a problem to solve.
const registers = computed(() => store.registerList.filter((r) => props.locationIds.includes(r.locationId) && !r.deactivated))
const online = computed(() => registers.value.filter((r) => r.status === 'online'))
const needLook = computed(() => registers.value.filter((r) => r.status !== 'online').sort((a, b) => b.pendingOfflineTxns - a.pendingOfflineTxns))
/** Asked to sync from here, until it is back online. */
const asked = ref<string[]>([])
const syncing = (register: Register) => asked.value.includes(register.id) && register.status === 'syncing'
const allRegisters = ref<{ $el: HTMLElement } | null>(null)
const toast = useToast()
function sync(register: Register) {
  asked.value = [...asked.value, register.id]
  store.forceResync([register.id])
}
// Its row goes once it is back: say so, and give the keyboard somewhere to go on from.
watch(() => registers.value.filter((r) => asked.value.includes(r.id) && r.status === 'online'), async (back) => {
  if (!back.length) return
  asked.value = asked.value.filter((id) => !back.some((r) => r.id === id))
  for (const register of back) toast.success(`${register.name} is back online`)
  await nextTick()
  if (document.activeElement === document.body) allRegisters.value?.$el.focus()
})
const waiting = (register: Register) => (register.pendingOfflineTxns ? `${plural(register.pendingOfflineTxns, 'sale')} waiting to sync` : 'no sales waiting')
const registerNote = (register: Register) => `${store.locationName(register.locationId)} · ${register.status === 'offline' ? `last seen ${formatAgo(register.lastSeenAt)}` : 'syncing'} · ${waiting(register)}`

/* ── Store by store, or person by person inside one store ─────── */
const takings = computed(() => {
  const key = several.value ? 'locationId' as const : 'staffId' as const
  const taken = takingsBy(todaySales.value, key)
  const before = takingsBy(yesterdaySales.value.filter((order) => byThisTime(order, now)), key)
  const rows = several.value
    ? stores.value.map((location) => {
        const theirs = registers.value.filter((r) => r.locationId === location.id)
        const team = store.staffList.filter((one) => one.active && one.locationIds.includes(location.id))
        return {
          id: location.id,
          name: location.name,
          note: (team.find((one) => one.role === 'manager') ?? team[0])?.name,
          registers: `${theirs.filter((r) => r.status === 'online').length} of ${theirs.length}`,
          allOnline: theirs.every((r) => r.status === 'online'),
        }
      })
    // Everyone who works here now, and anyone else who sold here in these two days, so the list adds up.
    : [...new Set([...store.staffList.filter((one) => one.active && one.locationIds.includes(props.locationIds[0]!)).map((one) => one.id), ...taken.keys(), ...before.keys()])]
        .map((id) => ({ id, name: store.staffName(id), note: STAFF_ROLE_LABELS[store.staffList.find((one) => one.id === id)?.role ?? 'staff'], registers: '', allOnline: true }))
  const filled = rows.map((row) => ({ ...row, amount: taken.get(row.id)?.amount ?? 0, count: taken.get(row.id)?.count ?? 0, before: before.get(row.id)?.amount ?? 0 }))
    .sort((a, b) => b.amount - a.amount)
  const most = Math.max(1, ...filled.map((row) => row.amount))
  return filled.map((row) => ({ ...row, share: `${(row.amount / most) * 100}%` }))
})

const best = computed(() => bestSellers(todaySales.value, 5))

/* ── The latest sales ─────────────────────────────────────────── */
const latest = computed(() => commerce.posOrders.filter((o) => props.locationIds.includes(o.pos?.locationId ?? '')).slice(0, 6))
const boughtLabel = (order: Order) => `${order.lineItems[0]?.product ?? order.orderNumber}${order.lineItems.length > 1 ? ` and ${order.lineItems.length - 1} more` : ''}`
const saleNote = (order: Order) => [order.orderNumber, several.value && store.locationName(order.pos!.locationId), store.staffName(order.pos!.staffId), formatAgo(order.pos!.rungAt)].filter(Boolean).join(' · ')
/** Said only when a sale did not simply go through. */
const outcome = (order: Order) => (order.status === 'Cancelled' ? 'Voided' : order.paymentStatus === 'Pending' ? 'Parked' : order.paymentStatus === 'Paid' ? null : order.paymentStatus)
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <div class="store-day__row">
      <MpWidgetCard title="Sales today" :value="money(soFar)" :trend="change === null ? undefined : `${change >= 0 ? '+' : ''}${change}% on yesterday by now`" :trend-positive="(change ?? 0) >= 0" :stats="dayStats">
        <p v-if="!todaySales.length" class="mb-3 text-body-2 text-medium-emphasis">Nothing rung up yet today. Yesterday’s sales are below, hour by hour.</p>
        <MpColumnChart :columns="hours" :format="money" ariaLabel="Sales by hour, today and yesterday" series-label="Today" compare-label="Yesterday" />
      </MpWidgetCard>

      <MpWidgetCard title="Registers" :subtitle="registers.length ? `${online.length} of ${registers.length} online` : undefined">
        <template #actions>
          <v-btn ref="allRegisters" variant="text" color="primary" size="small" :to="{ name: 'RetailRegisters', params: { accountId } }">All registers</v-btn>
        </template>
        <template v-if="needLook.length">
          <MpListRow v-for="register in needLook" :key="register.id" variant="divided" :title="register.name" :subtitle="registerNote(register)">
            <template #lead>
              <v-icon size="18" :color="register.status === 'offline' ? 'error' : 'warning'" :aria-label="register.status">{{ register.status === 'offline' ? 'wifi-off' : 'refresh-cw' }}</v-icon>
            </template>
            <template #actions>
              <v-btn variant="outlined" size="small" :loading="syncing(register)" :aria-label="`Sync ${register.name}, ${store.locationName(register.locationId)}`" @click="sync(register)">Sync</v-btn>
            </template>
          </MpListRow>
        </template>
        <p v-else-if="!registers.length" class="mb-0 text-body-2 text-medium-emphasis">No registers here yet. Pair one to start selling.</p>
        <MpListRow v-else title="Every register is online" subtitle="No sales are waiting to sync.">
          <template #lead><v-icon size="18" color="success">circle-check</v-icon></template>
        </MpListRow>
      </MpWidgetCard>
    </div>

    <div class="store-day__row">
      <MpWidgetCard :title="several ? 'Your stores today' : 'Who sold what today'">
        <p v-if="!takings.length" class="mb-0 text-body-2 text-medium-emphasis">Nobody has sold here yet.</p>
        <table v-else class="mp-figure-table">
          <thead>
            <tr>
              <th scope="col">{{ several ? 'Store' : 'Staff' }}</th>
              <th scope="col" class="mp-figure-table__bar-cell"><span class="d-sr-only">Share of the best</span></th>
              <th scope="col" class="mp-figure-table__num">Taken</th>
              <th scope="col" class="mp-figure-table__num mp-figure-table__extra">Yesterday by now</th>
              <th scope="col" class="mp-figure-table__num">Sales</th>
              <th v-if="several" scope="col" class="mp-figure-table__num mp-figure-table__extra">Registers online</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in takings" :key="row.id">
              <th scope="row">
                <button v-if="several" type="button" class="mp-link mp-figure-table__name" @click="emit('pick', row.id)">{{ row.name }}</button>
                <span v-else class="mp-figure-table__name">{{ row.name }}</span>
                <span class="mp-figure-table__note">{{ row.note }}</span>
              </th>
              <td class="mp-figure-table__bar-cell" aria-hidden="true"><span class="mp-figure-table__bar" :style="{ width: row.share }" /></td>
              <td class="mp-figure-table__num"><strong>{{ money(row.amount) }}</strong></td>
              <td class="mp-figure-table__num mp-figure-table__extra text-medium-emphasis">{{ money(row.before) }}</td>
              <td class="mp-figure-table__num">{{ row.count }}</td>
              <td v-if="several" class="mp-figure-table__num mp-figure-table__extra" :class="{ 'text-warning': !row.allOnline }">{{ row.registers }}</td>
            </tr>
          </tbody>
        </table>
      </MpWidgetCard>

      <MpWidgetCard title="Selling today">
        <MpListRow v-for="item in best" :key="item.sku" variant="divided" :title="item.name" :subtitle="`${item.units} sold`" :meta="money(item.amount)">
          <template #lead><img :src="storeArt(item)" alt="" class="store-day__picture"></template>
        </MpListRow>
        <p v-if="!best.length" class="mb-0 text-body-2 text-medium-emphasis">What sells today shows here, best first.</p>
      </MpWidgetCard>
    </div>

    <MpWidgetCard title="Latest sales">
      <template #actions>
        <v-btn variant="text" color="primary" size="small" :to="{ name: 'RetailTransactions', params: { accountId } }">All transactions</v-btn>
      </template>
      <div v-if="latest.length" class="store-day__sales">
        <MpListRow
          v-for="order in latest"
          :key="order.id"
          :to="{ name: 'OrderDetail', params: { accountId, orderId: String(order.id) } }"
          :subtitle="saleNote(order)"
        >
          <template #lead><img v-if="order.lineItems[0]" :src="storeArt({ sku: order.lineItems[0].sku, name: order.lineItems[0].product })" alt="" class="store-day__picture"></template>
          <template #title>{{ boughtLabel(order) }}</template>
          <template #trailing>
            <span class="store-day__paid">
              <strong>{{ money(orderTotal(order)) }}</strong>
              <MpStatusChip v-if="outcome(order)" :status="outcome(order)!" type="payment" size="sm" />
              <MpStatusChip v-else-if="order.pos?.origin === 'boris'" status="Online return" type="general" size="sm" />
              <span v-else>{{ order.paymentMethod }}</span>
            </span>
          </template>
        </MpListRow>
      </div>
      <MpEmptyState v-else icon="receipt" title="No sales yet" description="Sales rung up at a register show here." />
    </MpWidgetCard>
  </div>
</template>

<style scoped lang="scss">
/* The page gives way by its own width: it sits beside the rail, so the window says little. */
.store-day__row {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--mp-space-20);
}

@media (max-width: 1240px) {
  .store-day__row {
    grid-template-columns: minmax(0, 1fr);
  }
}

.store-day__sales {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(var(--mp-space-80) * 5)), 1fr));
  column-gap: var(--mp-space-40);
}

.store-day__picture {
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border-radius: var(--mp-radius-8);
}

.store-day__paid {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--mp-space-2);
  font-size: var(--mp-fontSize-12);
}

.store-day__paid strong {
  font-size: var(--mp-fontSize-14);
  color: var(--on-surface);
}
</style>
