<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { PAY_GROUPS, PAY_WAYS, payWayOf, payWaysProblem, waysHidden, waysLeft } from '@/b2b/payWays'
import type { PayWay } from '@/b2b/payWays'
import { resolveShopperMethods } from '@/maropay/storefront'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { useTradeStore } from '@/composables/useTradeStore'
import { useMaropayStore } from '@/stores/useMaropay'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import TradeStoreHeader from '@/components/b2b/TradeStoreHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'

// B2B Settings › Ways to pay: which of a store's ways to pay each customer group is shown at checkout (src/b2b/payWays.ts).
const route = useRoute()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const maropay = useMaropayStore()
const accountId = computed(() => String(route.params.accountId))
const { storeId } = useTradeStore(accountId)
const offered = computed<PayWay[]>(() => {
  const has = new Set(resolveShopperMethods(maropay.state, storeId.value, { tradeBankTransfer: trade.settingsFor(storeId.value).bankTransfer }).map(payWayOf))
  return PAY_WAYS.map(({ key }) => key).filter((key) => key === 'account' || has.has(key))
})
const ways = computed(() => PAY_WAYS.filter(({ key }) => offered.value.includes(key)))

const hidden = ref<Record<string, PayWay[]>>({})
const load = () => { hidden.value = Object.fromEntries(PAY_GROUPS.map((group) => [group, [...waysHidden(desk.hiddenWaysOf(storeId.value), group)]])) }
watch(storeId, load, { immediate: true })
const isOn = (group: string, way: PayWay) => !hidden.value[group]!.includes(way)
function turn(group: string, way: PayWay) {
  const now = hidden.value[group]!
  hidden.value = { ...hidden.value, [group]: now.includes(way) ? now.filter((one) => one !== way) : [...now, way] }
}
/** Bank transfer and on account are for approved businesses only, whatever is ticked. */
const never = (group: string, way: PayWay) => group === PAY_GROUPS[0] && (way === 'account' || (way === 'bank' && trade.settingsFor(storeId.value).bankTransfer))
const offeredTo = (group: string) => offered.value.filter((way) => !never(group, way))
const problem = (group: string) => payWaysProblem(hidden.value[group]!, offeredTo(group))
const sees = (group: string) => waysLeft(hidden.value[group]!, offeredTo(group)).map((way) => PAY_WAYS.find(({ key }) => key === way)!.title).join(', ')
const stuck = computed(() => PAY_GROUPS.some(problem))
const asText = (of: Record<string, PayWay[]>) => JSON.stringify(PAY_GROUPS.map((group) => [...(of[group] ?? [])].sort()))
const changed = computed(() => asText(hidden.value) !== asText(desk.hiddenWaysOf(storeId.value)))
function save() {
  if (stuck.value) return
  desk.saveHiddenWays(storeId.value, hidden.value)
  toast.success('Saved. Checkout shows it straight away.')
}
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(changed)
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <TradeStoreHeader title="Ways to pay" subtitle="What each customer group can choose from at checkout." :back-to="{ name: 'B2BSettings', params: { accountId }, query: { store: storeId } }">
      <template #actions><v-btn color="primary" variant="flat" :disabled="!changed || stuck" @click="save">Save</v-btn></template>
    </TradeStoreHeader>
    <v-card flat border rounded="lg">
      <div class="wp-scroll" role="region" aria-label="Ways to pay for each customer group" tabindex="0">
        <table class="wp-table">
          <thead><tr><th scope="col">Customer group</th><th v-for="way in ways" :key="way.key" scope="col">{{ way.title }}<span>{{ way.hint }}</span></th></tr></thead>
          <tbody>
            <tr v-for="group in PAY_GROUPS" :key="group">
              <th scope="row">{{ group }}<span :class="{ 'is-wrong': problem(group) }">{{ problem(group) || `Sees ${sees(group)}` }}</span></th>
              <td v-for="way in ways" :key="way.key">
                <span v-if="never(group, way.key)" class="wp-never">Businesses only</span>
                <v-checkbox-btn v-else :model-value="isOn(group, way.key)" :aria-label="`${way.title} for ${group}`" @update:model-value="turn(group, way.key)" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </v-card>
    <p class="text-body-2 text-medium-emphasis mb-0">A company only sees “On account” once it has payment terms. Which providers take the money is set in <RouterLink class="mp-link" :to="{ name: 'StorePayments', params: { accountId, channelId: storeId } }">the store’s payments</RouterLink>.</p>
    <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
  </div>
</template>

<style scoped lang="scss">
.wp-scroll {
  overflow-x: auto;
}

.wp-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);

  th,
  td {
    min-width: 128px;
    padding: var(--mp-space-14) var(--mp-component-card-padding);
    border-bottom: 1px solid var(--border-subtle);
    font-weight: 500;
    text-align: start;
    vertical-align: middle;
  }

  tbody tr:last-child > * {
    border-bottom: 0;
  }

  tbody th {
    min-width: 220px;
  }

  th span {
    display: block;
    color: var(--text-muted);
    font-size: var(--mp-fontSize-13);
    font-weight: 400;
  }

  .is-wrong {
    color: rgb(var(--v-theme-error));
  }
}

.wp-never {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
