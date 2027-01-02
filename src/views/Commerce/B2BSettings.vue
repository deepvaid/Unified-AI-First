<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { PAY_GROUPS, waysHidden } from '@/b2b/payWays'
import { booksState } from '@/b2b/accounting'
import { accountingName } from '@/profit/inputs'
import { useTradeStore } from '@/composables/useTradeStore'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { fromDecimal } from '@/maropay/money'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import TradeStoreHeader from '@/components/b2b/TradeStoreHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'

// Commerce › B2B › B2B Settings: how a store handles business accounts, each row saying how it stands now.
const route = useRoute()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const accountId = computed(() => String(route.params.accountId))
const { store, storeId, currency, format } = useTradeStore(accountId)

const rows = computed(() => {
  const id = storeId.value
  const hidden = PAY_GROUPS.filter((group) => waysHidden(desk.hiddenWaysOf(id), group).length)
  const policy = desk.policyOf(id)
  const reminders = desk.remindersOf(id)
  const books = desk.booksOf(id)
  const stuck = books ? trade.invoices.filter((invoice) => invoice.channelId === id && booksState(invoice, books) === 'Needs a contact').length : 0
  const fields = desk.allFields(id).length
  const deposit = useTradeTeamStore().depositOf(id)
  return [
    { icon: 'credit-card', title: 'Ways to pay', now: hidden.length ? `${hidden.join(' and ')} ${hidden.length === 1 ? 'sees' : 'see'} fewer ways than the rest` : 'Every customer group sees all of them', name: 'WaysToPay' },
    { icon: 'gauge', title: 'Over the credit limit', now: `${policy.overLimit === 'hold' ? 'The order waits for your team' : 'The order is stopped'}${policy.stopLate ? '. Late companies cannot order on account' : ''}`, name: 'CreditPolicy' },
    { icon: 'hand-coins', title: 'Deposits', now: deposit.on ? `${deposit.percent}% up front${deposit.over ? ` from ${format(fromDecimal(deposit.over, currency.value)).replace(/\.00$/, '')}` : ' on every order'}` : 'None, except where a quote asks for one', name: 'Deposits' },
    { icon: 'bell-ring', title: 'Payment reminders', now: reminders.on ? `On, ${reminders.days.length} for each invoice` : 'Off', name: 'PaymentReminders' },
    { icon: 'book-open-check', title: 'Accounting', now: books ? `${accountingName(books.provider)} is connected${stuck ? `. ${stuck} ${stuck === 1 ? 'invoice waits' : 'invoices wait'} for a contact` : ''}` : 'Not connected', name: 'AccountingBooks' },
    { icon: 'list-plus', title: 'Custom fields', now: fields ? `${fields} of your own` : 'None yet', name: 'CustomFields' },
  ]
})
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <TradeStoreHeader title="B2B settings" subtitle="How this store works with companies: paying, credit, reminders and your books." />
    <MpEmptyState v-if="!store" emphasis="prominent" illustration="empty-content" title="No store takes business accounts" description="Switch business accounts on for a store first. Its settings are kept here." />
    <template v-else>
      <v-card flat border rounded="lg" class="bs-list">
        <MpListRow v-for="row in rows" :key="row.name" variant="divided" :to="{ name: row.name, params: { accountId }, query: { store: storeId } }" :title="row.title" :subtitle="row.now">
          <template #lead><v-icon size="20" aria-hidden="true">{{ row.icon }}</v-icon></template>
          <template #trailing><v-icon size="18" aria-hidden="true">chevron-right</v-icon></template>
        </MpListRow>
      </v-card>
      <p class="text-body-2 text-medium-emphasis mb-0">Who can apply, the application form and the smallest order are in <RouterLink class="mp-link" :to="{ name: 'StoreTradeAccounts', params: { accountId, channelId: storeId } }">the store’s Business accounts page</RouterLink>.</p>
    </template>
  </div>
</template>

<style scoped>
.bs-list {
  padding: var(--mp-space-8) var(--mp-component-card-padding);
}
</style>
