<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { CreditPolicy } from '@/b2b/invoices'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { useTradeStore } from '@/composables/useTradeStore'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import TradeStoreHeader from '@/components/b2b/TradeStoreHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'

// B2B Settings › Over the credit limit: whether an order that goes over is stopped or waits for the team, and whether a
// company that is late can go on ordering on account. Each store chooses. The rule is companyCredit in src/b2b/invoices.ts.
const route = useRoute()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const accountId = computed(() => String(route.params.accountId))
const { storeId, format } = useTradeStore(accountId)
const { tradeCompanies } = useAccountRecords(accountId)
const form = ref<CreditPolicy>({ overLimit: 'stop', stopLate: false })
watch(storeId, (id) => { form.value = { ...desk.policyOf(id) } }, { immediate: true })
const changed = computed(() => JSON.stringify(form.value) !== JSON.stringify({ ...desk.policyOf(storeId.value) }))
function save() {
  desk.savePolicy(storeId.value, form.value)
  toast.success('Saved. It counts from the next order.')
}
/** Those on terms here, the least credit left first: whom this is about. */
const companies = computed(() => tradeCompanies.value.filter(({ channelId }) => channelId === storeId.value).map((company) => ({ company, credit: trade.creditFor(company) })).filter(({ credit }) => credit.paymentTerms !== 'none')
  .sort((a, b) => Number(b.credit.late.amount > 0) - Number(a.credit.late.amount > 0) || a.credit.available.amount - b.credit.available.amount).slice(0, 5))
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(changed)
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <TradeStoreHeader title="Over the credit limit" subtitle="What happens when a company orders for more than it has left." :back-to="{ name: 'B2BSettings', params: { accountId }, query: { store: storeId } }">
      <template #actions><v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save</v-btn></template>
    </TradeStoreHeader>
    <div class="cp-choices" role="group" aria-label="When an order goes over the limit">
      <MpOptionCard :selected="form.overLimit === 'stop'" icon="octagon-x" title="Stop the order" description="The company cannot put it on account. It pays another way, or orders less." @click="form.overLimit = 'stop'" />
      <MpOptionCard :selected="form.overLimit === 'hold'" icon="hourglass" title="Hold it for your team" description="The company places it and hears that you look at it first. Nothing is packed until somebody lets it go." @click="form.overLimit = 'hold'" />
    </div>
    <v-card flat border rounded="lg" class="mp-card-inset">
      <v-switch v-model="form.stopLate" color="primary" hide-details label="Nothing more on account while an invoice is overdue" />
      <p class="text-body-2 text-medium-emphasis mb-0">The company can still pay by card or bank transfer, and order on account again once it has paid.</p>
    </v-card>
    <v-card v-if="companies.length" flat border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Companies it is closest for" />
      <MpListRow
        v-for="{ company, credit } in companies" :key="company.id" variant="divided" :to="{ name: 'CompanyDetail', params: { accountId, id: company.id } }" :title="company.name"
        :subtitle="`${format(credit.available)} left of ${format(credit.limit)}`" :meta="credit.late.amount ? `${format(credit.late)} late` : ''"
      />
    </v-card>
    <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
  </div>
</template>

<style scoped>
.cp-choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: var(--mp-space-16);
}
</style>
