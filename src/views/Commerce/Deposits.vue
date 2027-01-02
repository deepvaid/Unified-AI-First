<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { REST_TERMS, depositOn, depositProblems } from '@/b2b/deposits'
import type { DepositRule } from '@/b2b/deposits'
import { invoiceDate } from '@/b2b/invoices'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { useTradeStore } from '@/composables/useTradeStore'
import { localDateKey } from '@/maropay/model'
import { fromDecimal } from '@/maropay/money'
import { catalogFor } from '@/storefront/catalog'
import { useCommerceStore } from '@/stores/useCommerce'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import TradeStoreHeader from '@/components/b2b/TradeStoreHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

// B2B Settings › Deposits: a part of a big order is paid as it is placed, the rest goes on its invoice. A quote can ask
// for its own. The rules are src/b2b/deposits.ts; the buyer pays it at the store's checkout.
const route = useRoute()
const toast = useToast()
const team = useTradeTeamStore()
const commerce = useCommerceStore()
const accountId = computed(() => String(route.params.accountId))
const { storeId, currency, format } = useTradeStore(accountId)
type Form = Omit<DepositRule, 'percent' | 'over'> & { percent: string; over: string }
const asForm = (rule: DepositRule): Form => ({ ...rule, percent: String(rule.percent), over: String(rule.over), collections: [...rule.collections] })
const form = ref<Form>(asForm(team.depositOf(storeId.value)))
watch(storeId, (id) => { form.value = asForm(team.depositOf(id)) })
const problems = computed(() => (form.value.on ? depositProblems(form.value) : {}))
const wrong = computed(() => Object.keys(problems.value).length > 0)
const changed = computed(() => JSON.stringify(form.value) !== JSON.stringify(asForm(team.depositOf(storeId.value))))
const collections = computed(() => [...new Set(catalogFor(commerce.products, storeId.value, true).flatMap((product) => product.collections))].sort())
const rule = computed<DepositRule>(() => ({ ...form.value, percent: Number(form.value.percent), over: Number(form.value.over) }))
/** What a company without terms would pay on an order a bit above the amount. */
const example = computed(() => {
  if (!form.value.on || wrong.value) return null
  const total = fromDecimal(Math.max(2000, Number(form.value.over)), currency.value)
  const deposit = depositOn({ ...rule.value, collections: [] }, total, [], { paymentTerms: 'none' }, localDateKey(Date.now()))
  return deposit && { total: format(total), now: format(deposit.now), rest: format(deposit.rest), due: invoiceDate(deposit.restDue) }
})
function save() {
  if (wrong.value) return
  team.saveDeposit(storeId.value, { ...rule.value, percent: rule.value.percent || 30, over: rule.value.over || 0 })
  form.value = asForm(team.depositOf(storeId.value))
  toast.success(form.value.on ? 'Saved. Checkout asks for it from now on.' : 'No deposit is asked any more')
}
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(changed)
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <TradeStoreHeader title="Deposits" subtitle="A part of a big order is paid up front, the rest by invoice." :back-to="{ name: 'B2BSettings', params: { accountId }, query: { store: storeId } }">
      <template #actions><v-btn color="primary" variant="flat" :disabled="!changed || wrong" @click="save">Save</v-btn></template>
    </TradeStoreHeader>
    <v-card flat border rounded="lg" class="dp">
      <v-switch v-model="form.on" color="primary" hide-details label="Ask companies for a deposit" />
      <template v-if="form.on">
        <h2 v-if="example" class="dp__sentence">On {{ example.total }} they pay <span class="is-ink">{{ example.now }} at checkout</span>, and <span class="is-ink">{{ example.rest }}</span> by {{ example.due }}.</h2>
        <MpFormGrid :cols="2">
          <v-text-field v-model="form.percent" label="Deposit *" suffix="%" inputmode="numeric" :error-messages="problems.percent" />
          <v-text-field v-model="form.over" :label="`For orders from (${currency}) *`" inputmode="numeric" hint="0 for every order." persistent-hint :error-messages="problems.over" />
          <v-select v-model="form.collections" :items="collections" label="Only with products from" multiple chips closable-chips placeholder="Any product" />
          <v-select v-model="form.rest" :items="REST_TERMS" label="The rest is due" hint="A company with its own terms keeps them." persistent-hint />
        </MpFormGrid>
      </template>
      <p class="text-body-2 text-medium-emphasis mb-0">{{ form.on ? 'They pay it by card. Shoppers without a business account pay in full, as now.' : 'You can still ask for one on a single quote.' }}</p>
    </v-card>
    <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
  </div>
</template>

<style scoped lang="scss">
.dp {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

.dp__sentence {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
  text-wrap: pretty;

  .is-ink {
    color: var(--text-primary);
  }
}
</style>
