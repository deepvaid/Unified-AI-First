<script setup lang="ts">
// One company's statement for a month: what it owed before, every invoice and payment, and what it owes after. To print,
// download or email. The same statement is in the store, on the buyer's Invoices page. The sums are src/b2b/statements.ts.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { invoiceDate } from '@/b2b/invoices'
import { STATEMENT_COLUMNS, statementMonths, statementOf, statementRows, whoOwes } from '@/b2b/statements'
import { useToast } from '@/composables/useToast'
import { localDateKey } from '@/maropay/model'
import { toDecimal } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import { formatStorePrice } from '@/storefront/price'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { downloadCsv } from '@/utils/exportCsv'
import MpErrorState from '@/components/MpErrorState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const trade = useTradeAccountsStore()
const channels = useSalesChannelsStore()
const accountId = computed(() => String(route.params.accountId))
const company = computed(() => trade.companyById(String(route.params.companyId)))
const store = computed(() => channels.channels.find(({ id }) => id === company.value?.channelId))
const currency = computed(() => store.value?.webStore?.currency ?? 'USD')
const format = (amount: Money) => formatStorePrice(amount, store.value?.webStore?.locale)
const today = localDateKey(Date.now())
const invoices = computed(() => (company.value ? trade.invoicesFor(company.value) : []))
const months = computed(() => statementMonths(invoices.value, today))
const chosen = ref('')
const month = computed(() => months.value.find(({ value }) => value === chosen.value) ?? months.value[0]!)
const statement = computed(() => statementOf(invoices.value, month.value.from, month.value.to, currency.value))
const now = computed(() => whoOwes(invoices.value, today, currency.value)[0])
const admin = computed(() => company.value && (trade.adminFor(company.value) ?? trade.members(company.value)[0]))
const listRoute = computed(() => ({ name: 'Statements', params: { accountId: accountId.value }, query: { store: company.value?.channelId } }))
const download = () => downloadCsv(`statement-${company.value!.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${month.value.value}`, statementRows(statement.value, toDecimal), STATEMENT_COLUMNS)
const print = () => window.print()
const email = () => toast.success(`The statement for ${month.value.title} is on its way to ${admin.value?.email ?? company.value?.name}`)
</script>

<template>
  <div v-if="!company" class="pa-10"><MpErrorState emphasis="prominent" illustration="not-found" title="Company not found" description="It may have been removed, or the link is incorrect." action-label="Back to Statements" action-icon="arrow-left" :heading-level="1" @action="router.push(listRoute)" /></div>
  <div v-else class="d-flex flex-column h-100 ga-5">
    <MpPageHeader :title="company.name" :subtitle="`Statement from ${store?.name ?? 'your store'}`" :back-to="listRoute">
      <template #actions>
        <v-select :model-value="month.value" :items="months" aria-label="Month" hide-details class="sm-month" @update:model-value="chosen = $event" />
        <v-btn variant="text" prepend-icon="download" @click="download">Download</v-btn>
        <v-btn variant="text" prepend-icon="printer" @click="print">Print</v-btn>
        <v-btn color="primary" variant="flat" @click="email">Email it</v-btn>
      </template>
    </MpPageHeader>
    <v-card flat border rounded="lg" class="sm-paper">
      <h2 class="sm-sentence"><span class="is-ink">{{ company.name }}</span> {{ month.to >= today ? 'owes' : 'owed' }} <span class="is-ink">{{ format(statement.closing) }}</span> {{ month.to >= today ? 'today' : `on ${invoiceDate(month.to)}` }}<template v-if="now?.late.amount && month.to >= today">. <span class="is-late">{{ now.late.amount === now.total.amount ? 'All of it is late' : `${format(now.late)} of it is late` }}</span></template>.</h2>
      <div class="sm-scroll" role="region" :aria-label="`Statement for ${month.title}`" tabindex="0">
        <table class="sm-table">
          <thead><tr><th scope="col">Date</th><th scope="col">What</th><th scope="col" class="is-num">Charged</th><th scope="col" class="is-num">Paid</th><th scope="col" class="is-num">Balance</th></tr></thead>
          <tbody>
            <tr class="is-quiet"><td>{{ invoiceDate(statement.from) }}</td><td>Balance before</td><td /><td /><td class="is-num">{{ format(statement.opening) }}</td></tr>
            <tr v-for="(line, index) in statement.lines" :key="index">
              <td>{{ invoiceDate(line.date) }}</td><td>{{ line.what }} {{ line.ref }}<span class="sm-detail">{{ line.detail }}</span></td>
              <td class="is-num">{{ line.charge ? format(line.charge) : '' }}</td><td class="is-num">{{ line.paid ? format(line.paid) : '' }}</td><td class="is-num">{{ format(line.balance) }}</td>
            </tr>
            <tr v-if="!statement.lines.length"><td colspan="5" class="is-quiet">Nothing was charged or paid in this time.</td></tr>
          </tbody>
          <tfoot><tr><th scope="row" colspan="2">{{ month.title }}</th><td class="is-num">{{ format(statement.charged) }}</td><td class="is-num">{{ format(statement.paid) }}</td><td class="is-num">{{ format(statement.closing) }}</td></tr></tfoot>
        </table>
      </div>
    </v-card>
    <p class="text-body-2 text-medium-emphasis mb-0 sm-links">
      <RouterLink class="mp-link" :to="{ name: 'CompanyDetail', params: { accountId, id: company.id } }">Open the company</RouterLink> · <RouterLink class="mp-link" :to="{ name: 'TradeInvoices', params: { accountId }, query: { q: company.name } }">See its invoices</RouterLink>
    </p>
  </div>
</template>

<style scoped lang="scss">
.sm-month {
  flex: 0 1 180px;
  min-width: 160px;
}

.sm-paper {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

.sm-sentence {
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

.sm-scroll {
  overflow-x: auto;
}

.sm-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-variant-numeric: tabular-nums;

  th,
  td {
    padding: var(--mp-space-12) var(--mp-space-8);
    border-bottom: 1px solid var(--border-subtle);
    text-align: start;
    vertical-align: top;
  }

  thead th {
    color: var(--text-secondary);
    font-size: var(--mp-fontSize-13);
    font-weight: 500;
  }

  tfoot th,
  tfoot td {
    border-bottom: 0;
    font-weight: 700;
  }

  .is-num {
    text-align: end;
    white-space: nowrap;
  }

  .is-quiet,
  .is-quiet td {
    color: var(--text-muted);
  }
}

.sm-detail {
  display: block;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

@media print {
  .sm-links {
    display: none;
  }
}
</style>
