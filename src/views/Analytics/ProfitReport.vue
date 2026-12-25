<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import ProfitByScopeTable from '@/components/profit/ProfitByScopeTable.vue'
import ProfitLineDrawer from '@/components/profit/ProfitLineDrawer.vue'
import ProfitOperatingCosts from '@/components/profit/ProfitOperatingCosts.vue'
import ProfitStatement from '@/components/profit/ProfitStatement.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { ACCOUNTING_PROVIDERS, accountingName, draftChanged, replacedBySample, type AccountingProvider, type CostsDraft, type OperatingCosts } from '@/profit/inputs'
import type { LineKey, SplitBy } from '@/profit/statement'
import { useAccountsStore } from '@/stores/useAccounts'
import { WINDOW_DAYS, useProfitStore, type ProfitWindow } from '@/stores/useProfit'
import ProfitOverview from './ProfitOverview.vue'

// Analytics › Profit, in two views. Overview is the owner view: this month so far in alerts, break-even,
// five figures, profit by category and a watch list (./ProfitOverview.vue). Statement goes from revenue
// to net income, for the whole business or split by sales channel or by store. The rules are in
// src/profit/, the figures in src/stores/useProfit.ts.
const profit = useProfitStore()
const accounts = useAccountsStore()
const { orders } = useAccountRecords(() => accounts.activeId)
const empty = computed(() => !orders.value.length)
const toast = useToast()

const { xs } = useDisplay()
const PERIODS = computed(() => [
  { value: 'goal', label: xs.value ? 'Goal' : profit.calendar.label + ' to date' },
  { value: '0', label: xs.value ? 'Last 30d' : 'Last 30 days' },
  { value: '1', label: xs.value ? 'Prior 30d' : 'Previous 30 days' },
])
const periodKey = ref<string | null>('goal')
profit.showKeptGoalPeriod()
watch(() => profit.goalPeriod, () => { periodKey.value = 'goal' })
const window = computed<ProfitWindow | 'goal'>(() => periodKey.value === 'goal' ? 'goal' : periodKey.value === '1' ? 1 : 0)

const day = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' })
const dayAndYear = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
/** "9 Nov – 8 Dec 2026": today and the 29 days before it, or the 30 days before those. */
const period = computed(() => {
  const now = new Date()
  if (window.value === 'goal') return `${day.format(profit.calendar.start)} – ${dayAndYear.format(now)}`
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - window.value * WINDOW_DAYS)
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (WINDOW_DAYS - 1))
  return `${day.format(start)} – ${dayAndYear.format(end)}`
})

// ── Scope: the whole business, or one sales channel or store ──────────────────
// Three labels do not fit a phone's width at full length.
const SCOPES = computed(() => [
  { value: 'whole', label: xs.value ? 'Business' : 'Whole business' },
  { value: 'channel', label: xs.value ? 'Channels' : 'Sales channels' },
  { value: 'location', label: 'Locations' },
])
const scope = ref<string | null>('whole')
// A link can open a split (?by=channel, ?by=location), as the guided tour's steps do, and a link that
// drops it again goes back to the whole business; choosing a scope here leaves the address alone.
const route = useRoute()
watch(() => route.query.by, (by, was) => {
  if (by === 'channel' || by === 'location') scope.value = by
  else if (was === 'channel' || was === 'location') scope.value = 'whole'
}, { immediate: true })
const split = computed<SplitBy | null>(() => (scope.value === 'channel' || scope.value === 'location' ? scope.value : null))

// ── Two views: the month at a glance, and the statement ────────────────────────
type Tab = 'overview' | 'statement'
const TABS = [
  { label: 'Overview', key: 'overview' },
  { label: 'Statement', key: 'statement' },
]
const tab = ref<Tab>('overview')
// A link can open the statement (?tab=statement), and a link to a split (?by=) is a link to it too; a
// link that drops them goes back to the overview. Switching here leaves the address alone.
watch(() => [route.query.tab, route.query.by], ([to, by], was) => {
  if (to === 'statement' || by === 'channel' || by === 'location') tab.value = 'statement'
  else if (was?.some(Boolean)) tab.value = 'overview'
}, { immediate: true })
const groups = computed(() => (split.value ? profit.groupsFor(window.value, split.value) : []))

// The row whose statement shows under the comparison: the largest, until another is chosen.
const selected = ref<string | null>(null)
watch(groups, (rows) => {
  if (!rows.some((group) => group.label === selected.value)) selected.value = rows[0]?.label ?? null
}, { immediate: true })

const statement = computed(() => (split.value ? groups.value.find((group) => group.label === selected.value)?.statement ?? null : profit.statementFor(window.value)))
const statementTitle = computed(() => (split.value ? selected.value ?? '' : 'Whole business'))
const statementCard = ref<HTMLElement | null>(null)

function choose(label: string) {
  selected.value = label
  nextTick(() => statementCard.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
}

// ── A line's button ────────────────────────────────────────────────────────────
const drawerLine = ref<LineKey | null>(null)
const costsCard = ref<InstanceType<typeof ProfitOperatingCosts> | null>(null)

function onAct(key: LineKey) {
  // Operating costs have their own card beside the statement; every other line opens its working.
  if (key === 'operating') costsCard.value?.focus()
  else drawerLine.value = key
}

/** Break-even's "Edit fixed costs": the whole business's statement, with the cursor in the costs card. */
function editCosts() {
  tab.value = 'statement'
  scope.value = 'whole'
  nextTick(() => costsCard.value?.focus())
}

// What is typed in the costs card and not saved yet, for each account it was typed in. It is kept here,
// so it is still there after another tab or scope; leaving the page asks.
const drafts = ref<Record<string, CostsDraft | null>>({})
const draft = computed({
  get: () => drafts.value[accounts.activeId] ?? null,
  set: (typed) => { drafts.value[accounts.activeId] = typed },
})
const unsavedCosts = computed(() => !!draft.value && draftChanged(draft.value, profit.inputs.operating))
const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(
  computed(() => unsavedCosts.value || Object.entries(drafts.value).some(([id, typed]) => typed && id !== accounts.activeId)),
  { message: 'You have operating costs you have not saved. Leaving now will discard them.', beforeUnload: true },
)

function saveOperating(operating: OperatingCosts) {
  profit.saveOperating(operating)
  draft.value = null
  toast.success('Operating costs saved. They repeat every month.')
}

/** What the merchant gave that sample figures, or accounting software's, would take the place of. */
const replaced = computed(() => replacedBySample(profit.inputs, unsavedCosts.value))

const confirmSample = ref(false)
function fillSample() {
  profit.fillSample()
  draft.value = null
  toast.success('Sample operating costs and a sample tax rate are filled in.')
}

const confirmClear = ref(false)
const clearMessage = computed(() => [
  'Net income and break-even stay empty until you enter them again. Your tax rate and shipping cost stay.',
  connected.value ? `${connected.value} is disconnected.` : '',
].filter(Boolean).join(' '))
function clearCosts() {
  profit.clearCosts()
  draft.value = null
  toast.success('Operating costs cleared.')
  // The link that opened the question is gone with the costs.
  nextTick(() => costsCard.value?.focus())
}

function setShipping(perOrder: number | null) {
  profit.setShippingCost(perOrder)
  toast.success(perOrder === null ? 'Back to the estimate for shipping and packaging.' : 'Shipping cost saved.')
}

function setTax(ratePct: number | null) {
  profit.setTaxRate(ratePct)
  toast.success(ratePct === null ? 'Tax rate cleared.' : 'Tax rate saved.')
}

// ── Accounting software: fills operating costs and tax. Simulated in this prototype. ──
const connected = computed(() => (profit.inputs.accounting ? accountingName(profit.inputs.accounting) : null))
const connectOpen = ref(false)
const provider = ref<AccountingProvider | null>(null)

function openConnect() {
  provider.value = null
  connectOpen.value = true
}

function connect() {
  if (!provider.value) return
  profit.connectAccounting(provider.value)
  draft.value = null
  connectOpen.value = false
  toast.success(`${accountingName(provider.value)} connected. Operating costs and tax now come from your accounts.`)
}

function disconnect() {
  const name = connected.value
  profit.disconnectAccounting()
  toast.success(`${name} disconnected. The figures it brought stay, as your own.`)
}

const accountId = computed(() => accounts.activeId)
const salesSummaryTo = computed(() => ({ name: 'SalesSummary', params: { accountId: accountId.value } }))
const productsTo = computed(() => ({ name: 'Products', params: { accountId: accountId.value } }))
</script>

<template>
  <div class="profit-report d-flex flex-column gap-5">
    <MpPageHeader title="Profit" subtitle="Track business goals and review revenue, costs and profit by sales channel and store">
      <template v-if="tab === 'statement' && !empty" #actions>
        <MpSegmentedControl v-model="periodKey" :items="PERIODS" ariaLabel="Period" />
      </template>
      <template v-if="!empty" #tabs>
        <MpFilterTabs :model-value="tab" :tabs="TABS" aria-label="Profit views" controls-id="profit-tab-panel" @update:model-value="tab = $event as Tab" />
      </template>
    </MpPageHeader>

    <v-card v-if="empty" flat border rounded="lg">
      <MpEmptyState
        emphasis="prominent"
        illustration="empty-reports"
        title="No profit to work out yet"
        description="Revenue, costs and what is left of them show here from your first order. You add running costs and goals then."
        action-label="Go to sales channels"
        @action="$router.push({ name: 'SalesChannels', params: { accountId } })"
      />
    </v-card>

    <ProfitOverview v-else-if="tab === 'overview'" id="profit-tab-panel" @edit-costs="editCosts" />

    <div v-else id="profit-tab-panel" class="d-flex flex-column gap-5">
      <MpSegmentedControl v-model="scope" :items="SCOPES" ariaLabel="Show profit for" class="align-self-start" />

      <p v-if="(window === 'goal' || (accounts.signedUp && window === 0)) && !split" class="text-body-2 text-medium-emphasis">
        {{ period }} · Monthly operating costs are prorated {{ accounts.signedUp ? 'from your first sale ' : '' }}through today.
      </p>
      <!-- Every sales channel, or every store, side by side. -->
      <ProfitByScopeTable v-if="split" :groups="groups" :by="split" :selected="selected" :period="period" @select="choose" />

      <!-- The whole business: its accounting software can fill what no order can tell. -->
      <template v-else>
        <MpAlert v-if="connected" tone="success" live="off" :title="`Connected to ${connected}`">
          Operating costs, interest and tax come from your accounts.
          <template #actions>
            <v-btn variant="text" size="small" @click="disconnect">Disconnect</v-btn>
          </template>
        </MpAlert>
        <MpAlert v-else tone="info" live="off" icon="plug" title="Fastest route: connect your accounting software">
          Xero, QuickBooks or MYOB fills operating costs, interest and tax with real figures, with no typing.
          <template #actions>
            <v-btn color="primary" variant="flat" size="small" @click="openConnect">Connect accounting</v-btn>
          </template>
        </MpAlert>
      </template>

      <div v-if="statement" ref="statementCard" class="profit-report__main" :class="{ 'profit-report__main--whole': !split }">
        <ProfitStatement :statement="statement" :title="statementTitle" :period="period" @act="onAct" />
        <ProfitOperatingCosts
          v-if="!split"
          ref="costsCard"
          v-model:draft="draft"
          :operating="profit.inputs.operating"
          :accounting="connected"
          :sample="!accounts.signedUp"
          @save="saveOperating"
          @fill-sample="replaced ? (confirmSample = true) : fillSample()"
          @clear="confirmClear = true"
        />
      </div>

      <v-card v-else flat border rounded="lg">
        <MpEmptyState icon="bar-chart-3" title="No sales in this period" description="The statement shows here once orders are recorded." />
      </v-card>
    </div>

    <ProfitLineDrawer
      v-if="statement"
      :line="drawerLine"
      :statement="statement"
      :inputs="profit.inputs"
      :scope="statementTitle"
      :sales-summary-to="salesSummaryTo"
      :products-to="productsTo"
      @close="drawerLine = null"
      @set-shipping="setShipping"
      @set-tax="setTax"
    />

    <MpDialog v-model="connectOpen" title="Connect accounting" subtitle="Choose the software your books are kept in." icon="plug" size="md">
      <div class="profit-report__providers" role="group" aria-label="Accounting software">
        <MpOptionCard
          v-for="option in ACCOUNTING_PROVIDERS"
          :key="option.id"
          :title="option.name"
          description="Operating costs, interest and tax"
          icon="book-open-check"
          :selected="provider === option.id"
          @click="provider = option.id"
        />
      </div>
      <MpAlert v-if="replaced" tone="warning" live="off">
        This replaces the {{ replaced }} you entered. Disconnecting later does not bring them back.
      </MpAlert>
      <p class="profit-report__demo">
        A demo connection: it fills sample figures for this account and sends nothing to the software you pick.
      </p>
      <template #footer>
        <v-btn variant="text" @click="connectOpen = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!provider" @click="connect">Connect</v-btn>
      </template>
    </MpDialog>

    <MpConfirmDialog
      v-model="confirmSample"
      title="Fill sample figures?"
      :message="`They replace the ${replaced} you entered.`"
      confirm-label="Replace with sample figures"
      danger
      @confirm="fillSample"
    />
    <MpConfirmDialog
      v-model="confirmClear"
      title="Clear monthly operating costs?"
      :message="clearMessage"
      confirm-label="Clear costs"
      danger
      @confirm="clearCosts"
    />
    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />
  </div>
</template>

<style scoped lang="scss">
.profit-report {
  container-type: inline-size;
}

.profit-report__main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--mp-component-card-gap);
}

/* The statement and the costs it waits for, side by side where the page is wide enough for both. */
@container (min-width: #{$mp-layout-previewSplitWidth}) {
  .profit-report__main--whole {
    grid-template-columns: minmax(0, 1fr) var(--mp-layout-previewPanelWidth);
  }
}

.profit-report__providers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--mp-space-80), 1fr));
  gap: var(--mp-component-card-gapCompact);
}

.profit-report__demo {
  margin: 0;
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface-muted);
}
</style>
