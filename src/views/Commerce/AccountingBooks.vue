<script setup lang="ts">
// B2B Settings › Accounting: a store's invoices in Xero, MYOB or QuickBooks. Connect, say where things go, match each
// company to a contact in the books, and see what has gone over and what is in the way. Simulated: nothing leaves this
// browser. The rules are src/b2b/accounting.ts.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { LEDGERS, booksState, matched, runBooks, sampleContacts } from '@/b2b/accounting'
import type { AccountingLink } from '@/b2b/accounting'
import { invoiceDate, shiftDay } from '@/b2b/invoices'
import { useToast } from '@/composables/useToast'
import { useTradeStore } from '@/composables/useTradeStore'
import { localDateKey } from '@/maropay/model'
import { ACCOUNTING_PROVIDERS, accountingName } from '@/profit/inputs'
import type { AccountingProvider } from '@/profit/inputs'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import { useUserProfile } from '@/stores/useUserProfile'
import TradeStoreHeader from '@/components/b2b/TradeStoreHeader.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpIllustration from '@/components/MpIllustration.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'

const route = useRoute()
const toast = useToast()
const desk = useTradeDeskStore()
const trade = useTradeAccountsStore()
const accountId = computed(() => String(route.params.accountId))
const { store, storeId, format } = useTradeStore(accountId)
const today = localDateKey(Date.now())
const link = computed(() => desk.booksOf(storeId.value))
const name = computed(() => (link.value ? accountingName(link.value.provider) : ''))
const ledgers = computed(() => link.value && LEDGERS[link.value.provider])
const companies = computed(() => trade.companies.filter(({ channelId }) => channelId === storeId.value))
const contacts = computed(() => [...new Set([...sampleContacts(companies.value), ...Object.values(link.value?.contacts ?? {})])])

/* ── Connecting ── */

const open = ref(false)
const provider = ref<AccountingProvider>('xero')
const organisation = ref('')
function start(id: AccountingProvider) {
  provider.value = id
  organisation.value = store.value?.name.replace(/ \(demo\)$/, '') ?? ''
  open.value = true
}
function connect() {
  const { sales, money, tax } = LEDGERS[provider.value]
  desk.saveBooks(storeId.value, runBooks(invoices.value, {
    provider: provider.value, organisation: organisation.value, connectedAt: new Date().toISOString(), by: useUserProfile().displayName,
    sales: sales[1] ?? sales[0]!, money: money[0]!, tax: tax[0]!, from: shiftDay(today, -30), contacts: matched(companies.value, sampleContacts(companies.value)), sent: {},
  }, new Date().toISOString()))
  open.value = false
  toast.success(`${accountingName(provider.value)} is connected`)
}
const leaving = ref(false)
function disconnect() {
  const was = name.value
  desk.saveBooks(storeId.value, null)
  toast.success(`${was} is disconnected. What was sent stays there.`)
}
const change = (part: Partial<AccountingLink>) => { if (link.value) desk.saveBooks(storeId.value, { ...link.value, ...part }) }

/* ── What goes over ── */

const invoices = computed(() => trade.invoices.filter(({ channelId }) => channelId === storeId.value).sort((a, b) => b.issued.localeCompare(a.issued)))
const rows = computed(() => (link.value ? invoices.value.map((invoice) => ({ invoice, state: booksState(invoice, link.value!), company: trade.companyById(invoice.companyId)?.name ?? '' })) : []))
const count = (state: string) => rows.value.filter((row) => row.state === state).length
const unmatched = computed(() => companies.value.filter(({ id }) => !link.value?.contacts[id]))
/** A company matched to a contact: its invoices that waited go straight away. */
function match(companyId: string, contact: string | null) {
  if (!link.value) return
  const { [companyId]: _was, ...others } = link.value.contacts
  const next = { ...link.value, contacts: contact ? { ...others, [companyId]: contact } : others }
  desk.saveBooks(storeId.value, runBooks(invoices.value, next, new Date().toISOString()))
}
const when = (at: string) => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
</script>

<template>
  <div class="h-100 d-flex flex-column ga-5">
    <TradeStoreHeader title="Accounting" subtitle="Invoices go to your books by themselves, and payments recorded there come back." :back-to="{ name: 'B2BSettings', params: { accountId }, query: { store: storeId } }">
      <template v-if="link" #actions><v-btn variant="text" @click="leaving = true">Disconnect</v-btn></template>
    </TradeStoreHeader>

    <v-card v-if="!link" flat border rounded="lg" class="ab__card">
      <div class="ab__start">
        <MpIllustration name="connect" size="sm" plain />
        <div><h2 class="ab__sentence"><span class="is-ink">Which one keeps your books?</span></h2><p class="ab__note">You sign in there and choose the company. Each store has its own connection.</p></div>
      </div>
      <div class="ab__options">
        <MpOptionCard v-for="one in ACCOUNTING_PROVIDERS" :key="one.id" :selected="false" :title="one.name" description="Invoices and payments" icon="book-open-check" @click="start(one.id)" />
      </div>
    </v-card>

    <div v-else class="ab">
      <div class="ab__main">
        <v-card flat border rounded="lg" class="ab__card">
          <h2 class="ab__sentence"><span class="is-ink">{{ count('Sent') }} {{ count('Sent') === 1 ? 'invoice is' : 'invoices are' }} in {{ name }}</span><template v-if="count('Needs a contact')">, <span class="is-open">{{ count('Needs a contact') }} {{ count('Needs a contact') === 1 ? 'waits' : 'wait' }}</span> for a contact</template>.</h2>
          <div><MpListRow v-for="row in rows" :key="row.invoice.number" variant="divided" :title="`${row.invoice.number} · ${row.company}`" :subtitle="`${format(row.invoice.amount)}, ${invoiceDate(row.invoice.issued)}${row.state === 'Sent' ? ` · sent ${when(link.sent[row.invoice.number]!)}` : ''}`">
            <template #trailing><MpStatusChip type="quote" :status="row.state" size="sm" /></template>
          </MpListRow></div>
        </v-card>
        <v-card flat border rounded="lg" class="ab__card">
          <MpFormSection :heading-level="2" title="Companies and contacts" :description="unmatched.length ? `${unmatched.length} ${unmatched.length === 1 ? 'company has' : 'companies have'} no contact in ${name} yet.` : 'Every company has a contact.'" />
          <div v-for="company in companies" :key="company.id" class="ab__match">
            <span class="ab__name">{{ company.name }}</span>
            <v-select :model-value="link.contacts[company.id] ?? null" :items="[...new Set([...contacts, company.name])].map((value) => ({ value, title: contacts.includes(value) ? value : `New contact: ${value}` }))" :aria-label="`Contact for ${company.name}`" placeholder="Choose a contact" hide-details @update:model-value="match(company.id, $event)" />
          </div>
        </v-card>
      </div>
      <aside class="ab__side" aria-label="Where things go">
        <v-card flat border rounded="lg" class="ab__card">
          <MpFormSection :heading-level="2" title="Where things go" />
          <MpFormGrid>
            <v-select :model-value="link.sales" :items="ledgers!.sales" label="Sales" @update:model-value="change({ sales: $event })" />
            <v-select :model-value="link.money" :items="ledgers!.money" label="Payments" @update:model-value="change({ money: $event })" />
            <v-select :model-value="link.tax" :items="ledgers!.tax" label="Tax" @update:model-value="change({ tax: $event })" />
          </MpFormGrid>
        </v-card>
        <v-card flat border rounded="lg" class="ab__card">
          <dl class="mp-label-value mp-label-value--inline">
            <div><dt>{{ ledgers!.organisation }}</dt><dd>{{ link.organisation }}</dd></div>
            <div><dt>Connected</dt><dd>{{ when(link.connectedAt) }}</dd></div>
            <div><dt>Invoices from</dt><dd>{{ invoiceDate(link.from) }}</dd></div>
            <div v-if="link.lastRun"><dt>Last sent</dt><dd>{{ when(link.lastRun) }}</dd></div>
          </dl>
          <p class="ab__note">A demo connection: nothing leaves this browser.</p>
        </v-card>
      </aside>
    </div>

    <MpDialog v-model="open" size="sm" :title="`Connect ${accountingName(provider)}`" subtitle="You would sign in there now. In this demo, only the name is asked.">
      <v-text-field v-model="organisation" :label="`${LEDGERS[provider].organisation} *`" />
      <p class="ab__note">Invoices from the last 30 days go over first. Companies are matched to contacts by name.</p>
      <template #footer><v-btn variant="text" @click="open = false">Cancel</v-btn><v-btn color="primary" variant="flat" :disabled="!organisation.trim()" @click="connect">Connect</v-btn></template>
    </MpDialog>
    <MpConfirmDialog v-model="leaving" danger :title="`Disconnect ${name}?`" message="New invoices are no longer sent. What is there already stays." confirm-label="Disconnect" @confirm="disconnect" />
  </div>
</template>

<style scoped lang="scss">
.ab {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-space-16);
}

.ab__main,
.ab__side {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}

.ab__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding);
}

.ab__start {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-20);
}

.ab__options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: var(--mp-space-16);
}

.ab__sentence {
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

  .is-open {
    color: var(--warn-ink);
  }
}

.ab__note {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.ab__match {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-16);

  > * {
    flex: 1 1 220px;
  }
}

.ab__name {
  color: var(--text-primary);
  font-size: var(--mp-fontSize-14);
  font-weight: 500;
}

@media (max-width: ($mp-layout-breakpointSplit - 0.02px)) {
  .ab {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
