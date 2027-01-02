<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IMPORT_FIELDS, INVITE_DAYS, fieldLabel, matchColumns, missingColumns, planImport, readRows, whyNot } from '@/b2b/companyImport'
import type { CheckedRow, ColumnMatch, ImportField, ImportPlan } from '@/b2b/companyImport'
import { termsLabels } from '@/b2b/invoices'
import { CUSTOMER_GROUPS } from '@/b2b/settings'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useWizardSteps } from '@/composables/useWizardSteps'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { downloadCsv } from '@/utils/exportCsv'
import { parseCsv } from '@/utils/parseCsv'
import MpAlert from '@/components/MpAlert.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpIllustration from '@/components/MpIllustration.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpWizardShell from '@/components/MpWizardShell.vue'
import MpWizardStepCard from '@/components/MpWizardStepCard.vue'
import { SAMPLE_COMPANIES_CSV } from './companyImportSample'

// Commerce › B2B › Companies › Import: the businesses a store already sells to, from a file with a row for each buyer.
// A row that fails says why and is fixed here, in its own fields; the rest goes in without waiting for it. The rules
// are in src/b2b/companyImport.ts.

const route = useRoute()
const router = useRouter()
const trade = useTradeAccountsStore()
const salesChannels = useSalesChannelsStore()
const accountId = computed(() => String(route.params.accountId ?? '2000290'))
const listRoute = computed(() => ({ name: 'Companies', params: { accountId: accountId.value } }))

/* ── The store and the file ── */

const stores = computed(() => salesChannels.channels.filter((channel) => channel.accountId === accountId.value && trade.settingsFor(channel.id).enabled))
const storeId = ref<string | null>(stores.value.length === 1 ? stores.value[0]!.id : stores.value.find(({ id }) => id === route.query.store)?.id ?? null)
const store = computed(() => stores.value.find(({ id }) => id === storeId.value))

const MAX_MB = 5
const picker = ref<HTMLInputElement | null>(null)
const fileName = ref('')
const table = ref<string[][]>([])
const fileError = ref('')
const match = ref<ColumnMatch>(matchColumns([]))
const headers = computed(() => table.value[0] ?? [])
/** What was typed on the page over what the file says, by row and field. */
const fixes = ref<Record<number, Partial<Record<ImportField, string>>>>({})

function take(name: string, text: string) {
  const first = text.split('\n', 1)[0] ?? ''
  const rows = parseCsv(text, [';', '\t'].find((mark) => first.split(mark).length > first.split(',').length) ?? ',')
  fileError.value = rows.length < 2 ? `${name} has no rows under its heading.` : ''
  if (fileError.value) { fileName.value = ''; return }
  fileName.value = name
  table.value = rows
  match.value = matchColumns(rows[0]!)
  fixes.value = {}
  maxStep.value = 1
}
async function read(file: File | undefined) {
  if (!file) return
  fileError.value = !/\.csv$/i.test(file.name) ? 'Choose a CSV file. Excel and Google Sheets can save one.' : file.size > MAX_MB * 1024 * 1024 ? `Choose a file of ${MAX_MB} MB or less.` : ''
  if (fileError.value) fileName.value = ''
  else take(file.name, await file.text())
}
function pick(event: Event) {
  const input = event.target as HTMLInputElement
  void read(input.files?.[0])
  input.value = ''
}
const template = () => downloadCsv('companies-to-import', [
  ['Northgate Motors', '31-5550900', '12 Main Street', 'Columbus', 'OH', '43215', 'United States', store.value ? trade.settingsFor(store.value.id).defaultGroup : 'Wholesale', 'Net 30', '5000', 'Sam Porter', 'sam.porter@example.com', 'Yes'],
  ['Northgate Motors', '', '', '', '', '', '', '', '', '', 'Kim Doyle', 'kim.doyle@example.com', 'No'],
], IMPORT_FIELDS.map(({ label }, index) => ({ title: label, value: (row: string[]) => row[index] })))

/* ── Its columns ── */

const missing = computed(() => missingColumns(match.value))
const columns = computed(() => [{ title: 'Not in the file', value: -1 }, ...headers.value.map((title, value) => ({ title, value }))])
const example = (key: ImportField) => (match.value[key] < 0 ? '' : table.value.slice(1).map((row) => row[match.value[key]]).find(Boolean) ?? '')
/** A column is read once: picking it here takes it from the field that had it. */
function choose(key: ImportField, column: number) {
  const other = column < 0 ? undefined : IMPORT_FIELDS.find((field) => field.key !== key && match.value[field.key] === column)
  match.value = { ...match.value, ...(other && { [other.key]: -1 }), [key]: column }
}

/* ── What can go in ── */

const rows = computed(() => readRows(table.value.slice(1), match.value).map((row) => ({ ...row, values: { ...row.values, ...fixes.value[row.line] } })))
const plan = computed<ImportPlan>(() => (store.value
  ? planImport(rows.value, { companies: trade.companiesOn(store.value.id), buyers: trade.buyers.filter((buyer) => buyer.company.channelId === store.value!.id), groups: [...CUSTOMER_GROUPS], defaultGroup: trade.settingsFor(store.value.id).defaultGroup, country: 'United States' })
  : { companies: [], toFix: [], there: [] }))
const buyers = (of: ImportPlan['companies']) => of.reduce((sum, company) => sum + company.buyers.length, 0)
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const companiesAnd = (of: ImportPlan['companies']) => `${count(of.length, 'company', 'companies')} and ${count(buyers(of), 'buyer', 'buyers')}`

const tab = ref('fix')
const tabs = computed(() => [
  { label: 'To fix', key: 'fix', count: plan.value.toFix.length },
  { label: 'Ready', key: 'ready', count: plan.value.companies.length },
  ...(plan.value.there.length ? [{ label: 'Already there', key: 'there', count: plan.value.there.length }] : []),
])
const choices: Partial<Record<ImportField, string[]>> = { group: [...CUSTOMER_GROUPS], terms: Object.values(termsLabels), admin: ['Yes', 'No'] }
/** Kept when the field is left, not at every letter: a row that is right goes off the list, and must not go while somebody types. */
async function fix(row: CheckedRow, field: ImportField, value: string) {
  if (value === row.values[field]) return
  fixes.value = { ...fixes.value, [row.line]: { ...fixes.value[row.line], [field]: value } }
  await nextTick()
  if (!plan.value.toFix.length) tab.value = 'ready'
}
const takeAway = () => downloadCsv('rows-to-fix', plan.value.toFix, [...IMPORT_FIELDS.map(({ key, label }) => ({ title: label, value: (row: CheckedRow) => row.values[key] })), { title: 'What to fix', value: whyNot }])

/* ── Going through it ── */

const steps = ['File', 'Columns', 'Check', 'Done']
const { step, maxStep, goTo, next, prev } = useWizardSteps(steps.length, {
  canAdvance: (from) => (from === 1 ? !!fileName.value && !!store.value : from === 2 ? !missing.value.length : !!done.value),
  onNavigate: (_from, to) => { if (to === 3) tab.value = plan.value.toFix.length ? 'fix' : 'ready' },
})
const hint = computed(() => (step.value === 1 ? (!store.value ? 'Choose a store' : !fileName.value ? 'Choose a file' : undefined) : step.value === 2 && missing.value.length ? `Still to match: ${missing.value.map(fieldLabel).join(', ')}` : undefined))

const invite = ref(false)
const done = ref<{ companies: number; buyers: number; left: CheckedRow[]; invited: boolean } | null>(null)
function importNow() {
  if (!store.value || !plan.value.companies.length) return
  const { companies, toFix } = plan.value
  done.value = { companies: companies.length, buyers: buyers(companies), left: toFix, invited: invite.value }
  trade.importCompanies(store.value.id, companies, invite.value)
  next()
  maxStep.value = 4
}
function another() {
  fileName.value = ''
  table.value = []
  fixes.value = {}
  done.value = null
  step.value = maxStep.value = 1
}
const takeLeft = () => downloadCsv('rows-to-fix', done.value?.left ?? [], [...IMPORT_FIELDS.map(({ key, label }) => ({ title: label, value: (row: CheckedRow) => row.values[key] })), { title: 'What to fix', value: whyNot }])

const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } = useDirtyLeaveGuard(computed(() => !!fileName.value && !done.value), {
  title: 'Leave this import?', message: 'Nothing is imported yet, and what you fixed here is lost.', confirmLabel: 'Leave',
})
</script>

<template>
  <MpWizardShell title="Import companies" :steps="steps" :current="step" :max-step="done ? 4 : maxStep" :clickable="!done" :back-to="listRoute" :hint="hint" measure="lg" @select="goTo" @back="prev">
    <MpWizardStepCard v-if="step === 1" title="Your companies, in one file" description="A row for each buyer, with the company beside them. A company with three buyers has three rows, and needs its address only once.">
      <div class="ci-stack">
      <v-select v-model="storeId" :items="stores" item-title="name" item-value="id" label="Store *" placeholder="Choose a store" hint="They buy from this store, at its prices." persistent-hint />
      <div class="ci-drop" @dragover.prevent @drop.prevent="read($event.dataTransfer?.files[0])">
        <v-icon size="32" class="text-medium-emphasis">{{ fileName ? 'file-check-2' : 'file-up' }}</v-icon>
        <p class="ci-drop__name">{{ fileName || 'Drop a CSV file here' }}</p>
        <p v-if="fileName" class="ci-note">{{ count(table.length - 1, 'row', 'rows') }}, {{ count(headers.length, 'column', 'columns') }}</p>
        <input ref="picker" type="file" accept=".csv,text/csv" class="d-none" aria-label="File of companies" @change="pick">
        <v-btn :variant="fileName ? 'outlined' : 'flat'" :color="fileName ? undefined : 'primary'" @click="picker?.click()">{{ fileName ? 'Choose another file' : 'Choose a file' }}</v-btn>
      </div>
      <MpAlert v-if="fileError" tone="error">{{ fileError }}</MpAlert>
      <div class="d-flex flex-wrap ga-2">
        <v-btn variant="text" prepend-icon="download" @click="template">Download an empty file to fill in</v-btn>
        <v-btn variant="text" prepend-icon="flask-conical" @click="take('sample-companies.csv', SAMPLE_COMPANIES_CSV)">Try it with a sample file</v-btn>
      </div>
      </div>
    </MpWizardStepCard>

    <MpWizardStepCard v-else-if="step === 2" title="Which column is what?" :description="`We matched what we could from ${fileName}. Check it, and choose the rest.`">
      <div class="ci-scroll">
        <v-table density="comfortable">
          <thead><tr><th scope="col">We need</th><th scope="col">Column in your file</th><th scope="col">For example</th></tr></thead>
          <tbody>
            <tr v-for="field in IMPORT_FIELDS" :key="field.key">
              <th scope="row" class="ci-field">{{ field.label }}<span v-if="field.required" class="ci-must"> *</span></th>
              <!-- A control in a table cell: its column names it, and a message would move the rows. -->
              <td><v-select :model-value="match[field.key]" :items="columns" :aria-label="`Column for ${field.label}`" :error="field.required && match[field.key] < 0" hide-details class="ci-column" @update:model-value="(column: number) => choose(field.key, column)" /></td>
              <td class="text-medium-emphasis">{{ example(field.key) || '—' }}</td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </MpWizardStepCard>

    <MpWizardStepCard v-else-if="step === 3" :title="plan.companies.length ? `${companiesAnd(plan.companies)} can go in` : 'Nothing can go in yet'" :description="plan.toFix.length ? `${count(plan.toFix.length, 'row needs', 'rows need')} a fix. Fix them here, or import the rest now and come back with them later.` : 'Every row is fine.'">
      <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Rows of the file" controls-id="ci-rows" />
      <div id="ci-rows">
        <template v-if="tab === 'fix'">
          <p v-if="!plan.toFix.length" class="ci-note">Nothing to fix.</p>
          <div v-else class="d-flex justify-end"><v-btn variant="text" prepend-icon="download" @click="takeAway">Download these rows, with what to fix</v-btn></div>
          <ul class="ci-list">
            <li v-for="row in plan.toFix" :key="row.line" class="ci-row">
              <p class="ci-row__who"><strong>Row {{ row.line }}</strong> {{ [row.values.company, row.values.name].filter(Boolean).join(', ') }}</p>
              <p v-if="row.waitsFor" class="ci-note">{{ row.waitsFor }}</p>
              <div v-else class="ci-row__fields">
                <template v-for="(why, field) in row.problems" :key="field">
                  <v-select v-if="choices[field]" :model-value="choices[field]!.includes(row.values[field]) ? row.values[field] : null" :items="choices[field]" :label="fieldLabel(field)" :placeholder="row.values[field]" :error-messages="why" @update:model-value="(value: string) => fix(row, field, value)" />
                  <v-text-field v-else :model-value="row.values[field]" :label="fieldLabel(field)" :error-messages="why" @change="(event: Event) => fix(row, field, (event.target as HTMLInputElement).value.trim())" />
                </template>
              </div>
            </li>
          </ul>
        </template>
        <div v-else-if="tab === 'ready'">
          <MpListRow v-for="company in plan.companies" :key="company.name" variant="divided" :title="company.name"
            :subtitle="company.existing ? 'Already a company here. It keeps its details and gets these buyers.' : [`${company.address.city}${company.address.region ? `, ${company.address.region}` : ''}`, company.group, termsLabels[company.terms.paymentTerms]].join(' · ')">
            <template #trailing><span class="ci-buyers">{{ company.buyers.map(({ name, admin }) => (admin ? `${name} (admin)` : name)).join(', ') }}</span></template>
          </MpListRow>
        </div>
        <div v-else>
          <MpListRow v-for="row in plan.there" :key="row.line" variant="divided" :title="row.values.name" :subtitle="`Row ${row.line}. ${row.there} Nothing changes.`" />
        </div>
      </div>
      <v-checkbox v-model="invite" :label="`Email the ${count(buyers(plan.companies), 'buyer', 'buyers')} a link to sign in`" :hint="`The link works once, for ${INVITE_DAYS} days. You can send another from a company’s page.`" persistent-hint />
    </MpWizardStepCard>

    <MpWizardStepCard v-else-if="done" title="They are in" :description="`${count(done.companies, 'company', 'companies')} and ${count(done.buyers, 'buyer', 'buyers')}, in ${store?.name}.`">
      <div class="ci-done">
        <MpIllustration name="connect" size="md" plain />
        <p class="ci-done__text">{{ done.invited ? 'Each buyer gets an email with a link to sign in.' : 'The buyers can sign in with their email now. Nobody was emailed.' }}</p>
        <template v-if="done.left.length">
          <p class="ci-done__text">{{ count(done.left.length, 'row was', 'rows were') }} left out. Fix {{ done.left.length === 1 ? 'it' : 'them' }} in the file and import that one: nobody is added twice.</p>
          <v-btn variant="outlined" prepend-icon="download" @click="takeLeft">Download what was left out</v-btn>
        </template>
      </div>
    </MpWizardStepCard>

    <template #footerStart>
      <v-btn v-if="step > 1 && !done" variant="text" prepend-icon="arrow-left" @click="prev">Back</v-btn>
      <v-btn v-else-if="done" variant="text" @click="another">Import another file</v-btn>
      <v-btn v-else variant="text" @click="router.push(listRoute)">Cancel</v-btn>
    </template>
    <template #footer>
      <v-btn v-if="step < 3" color="primary" variant="flat" append-icon="arrow-right" :disabled="!!hint" @click="next">Continue</v-btn>
      <v-btn v-else-if="!done" color="primary" variant="flat" :disabled="!plan.companies.length" @click="importNow">Import {{ count(plan.companies.length, 'company', 'companies') }}</v-btn>
      <v-btn v-else color="primary" variant="flat" :to="listRoute">See your companies</v-btn>
    </template>
  </MpWizardShell>
  <MpConfirmDialog v-model="confirmLeave" danger :title="leaveTitle" :message="leaveMessage" :confirm-label="leaveConfirmLabel" @confirm="discardAndLeave" />
</template>

<style scoped>
.ci-stack {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-sectionGap);
}

.ci-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-paddingSpacious);
  border: 1px dashed var(--border-strong);
  border-radius: var(--mp-radius-12);
  text-align: center;
}

.ci-drop__name {
  margin: 0;
  font-weight: var(--mp-fontWeight-medium);
  overflow-wrap: anywhere;
}

.ci-note {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.ci-scroll {
  overflow-x: auto;
}

.ci-field {
  font-weight: var(--mp-fontWeight-medium);
  text-align: start;
  white-space: nowrap;
}

.ci-must {
  color: var(--neg-ink);
}

.ci-column {
  min-width: var(--mp-component-toolbar-searchMinWidth);
  padding-block: var(--mp-space-8);
}

.ci-list {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ci-row {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-padding);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-12);
}

.ci-row__who {
  margin: 0;
  color: var(--on-surface-muted);
}

.ci-row__who strong {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-semibold);
}

.ci-row__fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--mp-component-toolbar-searchMinWidth)), 1fr));
  gap: var(--mp-component-field-groupGap);
}

.ci-buyers {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  text-align: end;
}

.ci-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-16);
  text-align: center;
}

.ci-done__text {
  max-width: var(--mp-component-state-measureWide);
  margin: 0;
}
</style>
