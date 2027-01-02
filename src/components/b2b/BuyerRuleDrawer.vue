<script setup lang="ts">
// What one buyer may do by themselves: how much they can order without asking, and which pages are theirs. The store's
// team opens it on a company's page, and the company's admin in the store. The rules are src/b2b/buyerRules.ts.
import { computed, ref, watch } from 'vue'
import type { TradeBuyer } from '@/b2b/accounts'
import { ASKS, BUYER_RIGHTS, openRule, ruleProblems, ruleText } from '@/b2b/buyerRules'
import type { BuyerRight, BuyerRule } from '@/b2b/buyerRules'
import { useToast } from '@/composables/useToast'
import { formatMoney, fromDecimal } from '@/maropay/money'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'

const buyer = defineModel<TradeBuyer | undefined>({ required: true })
const props = defineProps<{ currency: string }>()
const team = useTradeTeamStore()
const toast = useToast()
const form = ref({ asks: 'never' as BuyerRule['asks'], order: '', month: '', rights: [] as BuyerRight[] })
const tried = ref(false)
watch(buyer, (now) => {
  if (!now) return
  const rule = team.ruleFor(now) ?? openRule()
  form.value = { asks: rule.asks, order: rule.order === null ? '' : String(rule.order), month: rule.month === null ? '' : String(rule.month), rights: [...rule.rights] }
  tried.value = false
}, { immediate: true })
const problems = computed(() => (tried.value ? ruleProblems(form.value) : {}))
const spent = computed(() => (buyer.value ? formatMoney(team.spentThisMonth(buyer.value, props.currency)) : ''))
const units = (amount: number) => formatMoney(fromDecimal(amount, props.currency)).replace(/\.00$/, '')
const turn = (right: BuyerRight, on: boolean | null) => { form.value.rights = on ? [...form.value.rights, right] : form.value.rights.filter((one) => one !== right) }
function save() {
  tried.value = true
  if (!buyer.value || Object.keys(ruleProblems(form.value)).length) return
  const limit = (text: string) => (form.value.asks === 'over' && text.trim() ? Number(text) : null)
  const rule: BuyerRule = { asks: form.value.asks, order: limit(form.value.order), month: limit(form.value.month), rights: form.value.rights }
  team.saveRule(buyer.value, rule)
  toast.success(`${buyer.value.name}: ${ruleText(rule, units).toLowerCase()}`)
  buyer.value = undefined
}
</script>

<template>
  <MpDrawerWrapper :model-value="!!buyer" size="sm" :title="`What ${buyer?.name ?? 'they'} can do`" :subtitle="buyer?.company.name" @update:model-value="(now: boolean) => { if (!now) buyer = undefined }">
    <MpFormGrid>
      <v-select v-model="form.asks" :items="ASKS" label="Ordering" :hint="form.asks === 'never' ? '' : 'Orders that need a yes wait under Approvals in the store.'" persistent-hint />
      <template v-if="form.asks === 'over'">
        <v-text-field v-model="form.order" :label="`Most for one order (${currency})`" inputmode="numeric" placeholder="No limit" :error-messages="problems.order" />
        <v-text-field v-model="form.month" :label="`Most in a month (${currency})`" inputmode="numeric" placeholder="No limit" :error-messages="problems.month" :hint="`${spent} ordered this month so far.`" persistent-hint />
      </template>
      <MpFormField label="Also">
        <div>
          <v-checkbox v-for="right in BUYER_RIGHTS" :key="right.key" :model-value="form.rights.includes(right.key)" hide-details density="compact" @update:model-value="turn(right.key, $event)">
            <template #label><span>{{ right.title }}<span v-if="right.hint" class="text-medium-emphasis"> · {{ right.hint }}</span></span></template>
          </v-checkbox>
        </div>
      </MpFormField>
    </MpFormGrid>
    <template #footer><v-btn variant="text" @click="buyer = undefined">Cancel</v-btn><v-btn color="primary" variant="flat" @click="save">Save</v-btn></template>
  </MpDrawerWrapper>
</template>
