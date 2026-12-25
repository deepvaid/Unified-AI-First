<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { parseCsv } from '@/utils/parseCsv'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useAccountsStore } from '@/stores/useAccounts'
import { useContactsStore, type Contact } from '@/stores/useContacts'
import { useCdpEntitiesStore, type CdpField } from '@/stores/useCdpEntities'
import { downloadCsv, type CsvColumn } from '@/utils/exportCsv'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpFloatingBulkBar from '@/components/MpFloatingBulkBar.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useToast } from '@/composables/useToast'
import { calendarDay } from '@/utils/displayDate'
import { parseLocalDateKey } from '@/utils/localDate'
import { selectedWith } from '@/utils/matchingCount'
import { inControlCell } from '@/utils/rowClick'

const router = useRouter()
const route = useRoute()
const store = useContactsStore()
const accountId = computed(() => route.params.accountId as string)
const cdp = useCdpEntitiesStore()
const toast = useToast()
const search = ref('')
const selected = ref<number[]>([])
const { loading } = useInitialLoad()

const listNames = computed(() => cdp.lists.map(l => l.name))

// CSV export column definitions (shared by header Export + bulk Export)
const contactCsvColumns: CsvColumn<Contact>[] = [
  { title: 'First Name', value: 'firstName' },
  { title: 'Last Name', value: 'lastName' },
  { title: 'Email', value: 'email' },
  { title: 'Phone', value: 'phone' },
  { title: 'Company', value: (r) => r.company ?? '' },
  { title: 'Location', value: 'location' },
  { title: 'Status', value: 'status' },
  { title: 'Score', value: 'score' },
  { title: 'Tags', value: (r) => r.tags.join('; ') },
  { title: 'Revenue', value: 'revenue' },
  { title: 'Orders', value: 'orders' },
  { title: 'Last Active', value: 'lastActive' },
  { title: 'Created', value: 'createdAt' },
]

// Quick-Add drawer
const addDrawer = ref(false)
const addStep = ref(1)
const newContact = ref({ firstName: '', lastName: '', email: '', phone: '', company: '', role: '', tags: [] as string[], list: 'Newsletter Subscribers', status: 'Subscribed' })
const tagInput = ref('')
function addTag() { if (tagInput.value.trim()) { newContact.value.tags.push(tagInput.value.trim()); tagInput.value = '' } }
function removeTag(i: number) { newContact.value.tags.splice(i, 1) }
function saveContact() {
  store.addContact({
    firstName: newContact.value.firstName,
    lastName: newContact.value.lastName,
    email: newContact.value.email,
    phone: newContact.value.phone,
    company: newContact.value.company,
    tags: [...newContact.value.tags],
    status: newContact.value.status,
  })
  addDrawer.value = false
  addStep.value = 1
  newContact.value = { firstName:'', lastName:'', email:'', phone:'', company:'', role:'', tags:[], list:'Newsletter Subscribers', status:'Subscribed' }
  toast.success('Contact added')
}

// ── Import Contacts ───────────────────────────────────────────────────────────
// A centred modal in the source, launched from this toolbar. It has no URL of
// its own. Step 2 (field mapping) was unreachable on UAT without uploading a
// real file, so its contents are inferred — see docs/rebuild/import-contacts/.
const importOpen = ref(false)
const importStep = ref(1)
const importMethod = ref<'file' | 'ftp' | 'automated'>('file')
const importDelimiter = ref<'Comma' | 'Tab' | 'Colon' | 'Semi-Colon'>('Comma')
const importList = ref<string | null>(null)
const importFileName = ref<string | null>(null)
const importFtpPath = ref<string | null>(null)
const fileInputEl = ref<HTMLInputElement | null>(null)

/** Files on the account's SFTP drop, mirroring the source's server-path picker. */
const ftpPaths = computed(() => own.value ? [] : [
  'abhishek/import/tab_work.txt',
  'nightly/crm_contacts.csv',
  'partners/loyalty_export.csv',
  'archive/2026-08-subscribers.txt',
])

/** Scheduled import jobs. The source account has none — its table renders empty. */
const automatedJobs = computed((): { id: number; name: string; modifiedAt: string; createdAt: string }[] => own.value ? [] : [
  { id: 1, name: 'Nightly CRM sync', modifiedAt: 'Aug 27, 2026', createdAt: 'Mar 02, 2026' },
  { id: 2, name: 'Weekly loyalty export', modifiedAt: 'Aug 24, 2026', createdAt: 'Jan 18, 2026' },
])

const customOption = (field: CdpField) => `Custom: ${field.displayName || field.name}`
const importFieldOptions = computed(() => own.value
  ? ['Email', 'Phone', 'First Name', 'Last Name', 'Contact Tags', ...cdp.fields.map(customOption), '— Skip —']
  : ['Email', 'Phone', 'First Name', 'Last Name', 'Contact Tags', 'List Subscription', 'Custom: Source', 'Custom: Age Group', '— Skip —'])
const importMappings = ref([
  { csvCol: 'email', field: 'Email' },
  { csvCol: 'first_name', field: 'First Name' },
  { csvCol: 'last_name', field: 'Last Name' },
  { csvCol: 'phone', field: 'Phone' },
  { csvCol: 'tags', field: 'Contact Tags' },
])

/** The source drops the .zip allowance and the size cap on the FTP branch. */
const fileAccept = '.csv,.txt,.zip'

/** In the source, the file is optional in the Automated branch — it only supplies header names. */
const importFileRequired = computed(() => importMethod.value !== 'automated')

const canContinueImport = computed(() => {
  if (listNames.value.length && !importList.value) return false
  if (importMethod.value === 'file') return importFileName.value != null
  if (importMethod.value === 'ftp') return importFtpPath.value != null
  return automatedJobs.value.length > 0
})

/** Why Continue is disabled — the source explains nothing. */
const importBlockedReason = computed(() => {
  if (canContinueImport.value) return ''
  if (importMethod.value === 'automated' && !automatedJobs.value.length) return 'There is no scheduled import to set up yet.'
  if (importMethod.value === 'ftp' && !ftpPaths.value.length) return 'There is no file on your FTP server to import yet.'
  const missing: string[] = []
  if (importMethod.value === 'file' && !importFileName.value) missing.push('a file')
  if (importMethod.value === 'ftp' && !importFtpPath.value) missing.push('a file from the FTP server')
  if (listNames.value.length && !importList.value) missing.push('a list')
  return `Choose ${missing.join(' and ')} to continue.`
})

function startImport() {
  importOpen.value = true
  importStep.value = 1
  importMethod.value = 'file'
  importDelimiter.value = 'Comma'
  importList.value = null
  importFileName.value = null
  importFtpPath.value = null
  importRows.value = null
  importText = ''
}
function onPickFile(e: Event) {
  const input = e.target as HTMLInputElement
  importFileName.value = input.files?.[0]?.name ?? null
  importRows.value = null
  if (own.value && input.files?.[0] && !input.files[0].name.toLowerCase().endsWith('.zip')) void readImport(input.files[0])
}

// In an account someone signed up for, the list is short enough to see whether an import did anything, so
// its file is read. The demo company's 54,000 contacts stand in for one that has been.
const DELIMITERS = { Comma: ',', Tab: '\t', Colon: ':', 'Semi-Colon': ';' } as const
const importRows = ref<string[][] | null>(null)
let importText = ''
async function readImport(file: File) {
  importText = await file.text()
  splitImport()
}
function splitImport() {
  if (!importText) return
  const [header = [], ...rows] = parseCsv(importText, DELIMITERS[importDelimiter.value])
  importRows.value = rows
  importMappings.value = header.map((csvCol) => ({ csvCol, field: IMPORT_GUESSES[csvCol.toLowerCase().replace(/[^a-z]/g, '')] ?? '— Skip —' }))
}
watch(importDelimiter, splitImport)
const IMPORT_GUESSES: Record<string, string> = { email: 'Email', emailaddress: 'Email', phone: 'Phone', firstname: 'First Name', lastname: 'Last Name', tags: 'Contact Tags' }
const importCell = (row: string[], field: string) => row[importMappings.value.findIndex((m) => m.field === field)]?.trim() ?? ''
/** Rows with an email no contact here has yet. */
const importValid = computed(() => {
  const seen = new Set(contacts.value.map((c) => c.email.toLowerCase()))
  return (importRows.value ?? []).filter((row) => {
    const email = importCell(row, 'Email').toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email) || seen.has(email)) return false
    return !!seen.add(email)
  })
})

function runImport() {
  importOpen.value = false
  importStep.value = 1
  if (!own.value) {
    toast.success('Import started — contacts will appear once processing completes')
    return
  }
  const listId = cdp.lists.find((list) => list.name === importList.value)?.id
  const mapped = cdp.fields.filter((field) => importMappings.value.some((m) => m.field === customOption(field)))
  const added = importValid.value.map((row) => store.addContact({
    listId,
    customFields: Object.fromEntries(mapped.map((field) => [field.name, importCell(row, customOption(field))]).filter(([, value]) => value)),
    email: importCell(row, 'Email'),
    firstName: importCell(row, 'First Name'),
    lastName: importCell(row, 'Last Name'),
    phone: importCell(row, 'Phone'),
    tags: importCell(row, 'Contact Tags').split(/[;|]/).map((tag) => tag.trim()).filter(Boolean),
  })).length
  if (added) toast.success(`${added} ${added === 1 ? 'contact' : 'contacts'} imported`)
  else toast.warning('No contacts were imported. The file needs a column with email addresses that are not here yet.')
}

/** The columns the mapping step knows, with one contact filled in. */
function downloadExample() {
  downloadCsv('contacts-example', [{ email: 'mia.carter@example.com', first_name: 'Mia', last_name: 'Carter', phone: '+1 555 010 0142', tags: 'VIP' }], [
    { title: 'email', value: 'email' }, { title: 'first_name', value: 'first_name' }, { title: 'last_name', value: 'last_name' },
    { title: 'phone', value: 'phone' }, { title: 'tags', value: 'tags' },
  ])
}

// Export the current filtered set to CSV (header action)
function exportContacts() {
  downloadCsv('contacts', filteredContacts.value, contactCsvColumns)
  toast.success('Contacts exported')
}

// Status is the one promoted filter: a multi-select pill in the toolbar, so the
// most-used cut of this table doesn't cost a trip to the drawer.
// Store values: 'Subscribed', 'Unsubscribed', 'Bounced', 'Spam'
const statusQuickFilter = {
  key: 'status',
  label: 'Status',
  options: ['Subscribed', 'Unsubscribed', 'Bounced', 'Spam'].map(s => ({ label: s, value: s })),
}
const statusFilter = ref<string[]>([])

// Filters — vocab aligned to store enum values
const filters = ref({
  score: null as string | null,
  activity: null as string | null,
})

const filterOptions = {
  score: ['80–100 (Hot)', '50–79 (Warm)', '0–49 (Cold)'],
  activity: ['Last 7 days', 'Last 30 days', 'Last 90 days', 'Over 90 days'],
}

const filterLabels: Record<string, string> = {
  status: 'Status',
  score: 'Score',
  activity: 'Last Activity',
}

const activeFilterEntries = computed(() => {
  const entries = Object.entries(filters.value)
    .filter(([, v]) => v !== null)
    .map(([key, value]) => ({ key, label: `${filterLabels[key]}: ${value}` }))
  if (statusFilter.value.length) {
    entries.unshift({ key: 'status', label: `Status: ${statusFilter.value.join(', ')}` })
  }
  return entries
})

const { own, contacts } = useAccountRecords(() => useAccountsStore().activeId)

// Searched here, not through the table's `search`, so the toolbar's record count follows it.
const filteredContacts = computed(() => {
  const term = search.value.trim().toLowerCase()
  return contacts.value.filter(c => {
    if (term && ![`${c.firstName} ${c.lastName}`, c.email, c.company ?? '', c.status, ...c.tags]
      .some(v => v.toLowerCase().includes(term))) return false
    if (statusFilter.value.length && !statusFilter.value.includes(c.status)) return false
    if (filters.value.score) {
      const s = c.score
      if (filters.value.score.startsWith('80') && s < 80) return false
      if (filters.value.score.startsWith('50') && (s < 50 || s > 79)) return false
      if (filters.value.score.startsWith('0') && s >= 50) return false
    }
    if (filters.value.activity && c.lastActive) {
      const lastActive = parseLocalDateKey(c.lastActive).getTime()
      const now = Date.now()
      const days = (now - lastActive) / 86400000
      if (filters.value.activity === 'Last 7 days' && days > 7) return false
      if (filters.value.activity === 'Last 30 days' && days > 30) return false
      if (filters.value.activity === 'Last 90 days' && days > 90) return false
      if (filters.value.activity === 'Over 90 days' && days <= 90) return false
    }
    return true
  })
})

function removeFilter(key: string) {
  if (key === 'status') {
    statusFilter.value = []
    return
  }
  filters.value[key as keyof typeof filters.value] = null
}

function clearAllFilters() {
  statusFilter.value = []
  filters.value = { score: null, activity: null }
}

// Table
const headers = [
  // The cell draws the name and email itself; `value` is what a search and a sort on this column read.
  // Without it a search by name or email found nobody.
  { title: 'Contact', key: 'contact', sortable: true, value: (c: Contact) => `${c.firstName} ${c.lastName} ${c.email}` },
  { title: 'Company', key: 'company', hideBelow: 'lg' as const },
  { title: 'Tags', key: 'tags', sortable: false, hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', hideBelow: 'sm' as const },
  { title: 'Score', key: 'score', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Last Active', key: 'lastActive', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, align: 'end' as const, sortable: false, width: '48px' },
]

// Column visibility — manual hide menu + breakpoint-driven priority hiding
const hiddenColumns = ref<string[]>([])
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers, hiddenColumns)

const scoreColor = (s: number) => s >= 80 ? 'success' : s >= 50 ? 'warning' : 'error'

/** What Select all would leave ticked. The bar offers it while that is more than is ticked now. */
const withAllShown = computed(() => selectedWith(selected.value, filteredContacts.value))

// Bulk export selected contacts
function exportSelected() {
  const rows = contacts.value.filter(c => selected.value.includes(c.id))
  downloadCsv('contacts-selected', rows, contactCsvColumns)
  toast.success('Contacts exported')
}

// Delete — single row and bulk (both via confirm dialog)
const deleteDialog = ref(false)
const pendingContact = ref<Contact | null>(null)
const bulkDelete = ref(false)

function askDeleteRow(contact: Contact) {
  pendingContact.value = contact
  bulkDelete.value = false
  deleteDialog.value = true
}
function askDeleteBulk() {
  pendingContact.value = null
  bulkDelete.value = true
  deleteDialog.value = true
}
const deleteMessage = computed(() =>
  bulkDelete.value
    ? `Delete ${selected.value.length} selected contact${selected.value.length === 1 ? '' : 's'}? This cannot be undone.`
    : `Delete ${pendingContact.value?.firstName ?? ''} ${pendingContact.value?.lastName ?? ''}? This cannot be undone.`,
)
function confirmDelete() {
  if (bulkDelete.value) {
    store.deleteContacts([...selected.value])
    selected.value = []
    toast.success('Contacts deleted')
  } else if (pendingContact.value) {
    const { id } = pendingContact.value
    store.deleteContact(id)
    selected.value = selected.value.filter(s => s !== id)
    toast.success('Contact deleted')
  }
  pendingContact.value = null
  bulkDelete.value = false
}

function contactPath(contactId: number | string) {
  const accountId = Array.isArray(route.params.accountId)
    ? route.params.accountId[0]
    : route.params.accountId
  return `/accounts/${accountId}/contacts/${contactId}`
}

function openContact(contactId: number | string) {
  router.push(contactPath(contactId))
}

function handleContactRowClick(event: MouseEvent, payload: { item: unknown }) {
  const target = event.target as HTMLElement | null
  if (inControlCell(event) || target?.closest('button, a, input, [role="button"], .v-selection-control, .v-overlay')) return

  const item = payload.item as { id?: number | string }
  if (item.id) openContact(item.id)
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">

    <!-- Header -->
    <MpPageHeader
      eyebrow="Audiences · Contacts"
      title="Contacts"
      :subtitle="contacts.length ? `${contacts.length.toLocaleString()} total ${contacts.length === 1 ? 'contact' : 'contacts'} · ${contacts.filter(c => c.status === 'Subscribed').length.toLocaleString()} subscribed` : undefined"
    >
      <template #actions>
        <v-btn variant="flat" prepend-icon="upload" class="text-none" @click="startImport" color="surface">Import</v-btn>
        <v-btn v-if="contacts.length" variant="flat" prepend-icon="share" class="text-none" @click="exportContacts" color="surface">Export</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          prepend-icon="plus"
          class="text-none"
          :to="{ name: 'CreateContact', params: { accountId } }"
        >Add Contact</v-btn>
      </template>
    </MpPageHeader>

    <!-- Single Card: Table with integrated toolbar, filters, bulk bar -->
    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden mp-enter">

      <!-- Toolbar: title, search, filter, filter chips, bulk bar -->
      <MpDataTableToolbar
        v-if="contacts.length"
        v-model:search="search"
        v-model:hidden-columns="hiddenColumns"
        v-model:quick-filter-value="statusFilter"
        title="All Contacts"
        :quick-filter="statusQuickFilter"
        :headers="headers"
        :active-filters="activeFilterEntries"
        :total-count="filteredContacts.length"
        @remove-filter="removeFilter"
        @clear-filters="clearAllFilters"
      >
        <template #filter-content>
          <MpFormGrid>
            <v-select
              v-for="(options, key) in filterOptions"
              :key="key"
              v-model="filters[key as keyof typeof filters]"
              :label="filterLabels[key]"
              :items="options"
              clearable
              placeholder="All"
            />
          </MpFormGrid>
        </template>
      </MpDataTableToolbar>

      <!-- Data Table -->
      <MpTableSkeleton v-if="loading" :rows="8" :columns="6" />

      <v-data-table
        v-else-if="contacts.length"
        v-model="selected"
        :headers="visibleHeaders"
        :items="filteredContacts"
        show-select
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1 contacts-table"
        @click:row="handleContactRowClick"
      >
        <!-- Labelled select boxes (WCAG W-04). aria-checked is dropped: Vuetify's "mixed" is invalid on a native checkbox. -->
        <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
          <v-checkbox-btn
            :model-value="allSelected"
            :indeterminate="someSelected && !allSelected"
            :aria-checked="undefined"
            aria-label="Select all rows"
            @update:model-value="selectAll(!allSelected)"
          />
        </template>
        <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
          <v-checkbox-btn
            :model-value="isSelected(internalItem)"
            :aria-label="`Select ${internalItem.raw.firstName} ${internalItem.raw.lastName}`"
            @update:model-value="toggleSelect(internalItem)"
          />
        </template>
        <template v-slot:item.contact="{ item }">
          <div class="d-flex align-center py-2">
            <v-avatar size="36" class="mr-3 border contact-avatar">
              <v-img :src="(item as any).avatarUrl" :alt="`${(item as any).firstName} ${(item as any).lastName}`" cover>
                <template #placeholder>
                  <div class="avatar-fallback">{{ (item as any).firstName?.[0] ?? '?' }}</div>
                </template>
                <template #error>
                  <div class="avatar-fallback">{{ (item as any).firstName?.[0] ?? '?' }}</div>
                </template>
              </v-img>
            </v-avatar>
            <div class="contact-identity">
              <button
                type="button"
                class="contact-link"
                @click.stop="openContact((item as any).id)"
              >
                {{ (item as any).firstName + ' ' + ((item as any).lastName ?? '') }}
              </button>
              <div class="contact-email">{{ (item as any).email }}</div>
              <!-- Said here where there is no room for its column; one turned off in the column menu stays off. -->
              <div v-if="!isVisible('status') && !hiddenColumns.includes('status')">
                <MpStatusChip :status="String(item.status ?? '')" type="contact" size="sm" />
              </div>
            </div>
          </div>
        </template>

        <template v-slot:item.company="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ (item as any).company }}</span>
        </template>

        <template v-slot:item.tags="{ item }">
          <div class="d-flex gap-1 flex-wrap py-1">
            <v-chip v-for="tag in (item as any).tags ?? []" :key="tag" size="x-small" variant="tonal" color="secondary">{{ tag }}</v-chip>
          </div>
        </template>

        <template v-slot:item.status="{ item }">
          <MpStatusChip :status="String(item.status ?? '')" type="contact" size="sm" />
        </template>

        <template v-slot:item.score="{ item }">
          <!-- Nobody scores the contacts of a new account yet. -->
          <span v-if="own && !item.score" class="text-medium-emphasis">—</span>
          <span v-else class="contact-score text-no-wrap">
            <span class="contact-score__dot" :class="`contact-score__dot--${scoreColor(item.score)}`" />
            {{ item.score }}
          </span>
        </template>

        <template v-slot:item.lastActive="{ item }">
          <span class="text-body-2 text-medium-emphasis text-no-wrap">{{ calendarDay((item as any).lastActive) }}</span>
        </template>

        <template v-slot:item.actions="{ item }">
          <span @click.stop>
            <MpRowActionsMenu ariaLabel="Contact actions" :itemLabel="`${(item as Contact).firstName} ${(item as Contact).lastName ?? ''}`.trim()">
              <MpMenuItem icon="pencil" title="Edit" @click="openContact((item as Contact).id)" />
              <v-divider class="my-1" />
              <MpMenuItem icon="trash-2" title="Delete" danger @click="askDeleteRow(item as Contact)" />
            </MpRowActionsMenu>
          </span>
        </template>
        <template #no-data>
          <MpEmptyState
            icon="search"
            title="No matches for that search"
            description="Try adjusting your filters or spelling."
            class="py-10"
          />
        </template>
      </v-data-table>
      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-contacts"
        title="No contacts yet"
        description="Import a list or connect a store to start building your audience."
        action-label="Add Contact"
        action-icon="plus"
        class="py-10"
        @action="router.push({ name: 'CreateContact', params: { accountId } })"
      />
    </v-card>

    <MpFloatingBulkBar
      :count="selected.length"
      :total="withAllShown.length"
      @clear="selected = []"
      @select-all="selected = withAllShown"
    >
      <v-btn variant="flat" size="small" class="text-none" prepend-icon="share" rounded="lg" color="surface" @click="exportSelected">Export CSV</v-btn>
      <v-btn variant="flat" size="small" class="text-none" prepend-icon="trash-2" rounded="lg" color="error" @click="askDeleteBulk">Delete</v-btn>
    </MpFloatingBulkBar>

    <!-- Quick-Add Contact Drawer -->
    <MpDrawerWrapper v-model="addDrawer" title="Add Contact" :subtitle="`Step ${addStep} of 2`" size="sm">
      <!-- Step 1: Basic Info -->
      <template v-if="addStep===1">
        <div class="d-flex justify-center">
          <v-avatar color="primary" size="72" class="text-h4 font-weight-bold">
            <template v-if="newContact.firstName">{{ newContact.firstName.charAt(0).toUpperCase() }}</template>
            <v-icon v-else size="32">user</v-icon>
          </v-avatar>
        </div>
        <MpFormGrid :cols="2">
          <v-text-field v-model="newContact.firstName" label="First Name *" />
          <v-text-field v-model="newContact.lastName" label="Last Name" />
          <v-text-field v-model="newContact.email" label="Email Address *" type="email" prepend-inner-icon="mail" class="mp-form-grid__full" />
          <v-text-field v-model="newContact.phone" label="Phone Number" prepend-inner-icon="phone" class="mp-form-grid__full" />
          <v-text-field v-model="newContact.company" label="Company" prepend-inner-icon="building-2" class="mp-form-grid__full" />
        </MpFormGrid>
      </template>

      <!-- Step 2: List, Tags, Status -->
      <template v-else>
        <MpFormGrid>
          <v-select v-model="newContact.list" label="Subscribe to List" :items="listNames" prepend-inner-icon="playlist-check" />
          <v-select v-model="newContact.status" label="Status" :items="['Subscribed','Unsubscribed']" />
        </MpFormGrid>

        <MpFormSection title="Tags" />
        <MpFormGrid>
          <div v-if="newContact.tags.length" class="d-flex flex-wrap ga-2">
            <v-chip v-for="(t,i) in newContact.tags" :key="i" closable color="secondary" variant="tonal" @click:close="removeTag(i)">{{ t }}</v-chip>
          </div>
          <v-text-field
            v-model="tagInput"
            label="Add tag"
            append-inner-icon="plus"
            @keyup.enter="addTag"
            @click:append-inner="addTag"
          />
        </MpFormGrid>
      </template>

      <template #footer>
        <v-btn v-if="addStep===2" variant="text" class="text-none" @click="addStep=1">Back</v-btn>
        <v-btn v-else variant="text" class="text-none" @click="addDrawer=false">Cancel</v-btn>
        <v-btn v-if="addStep===1" color="primary" variant="flat" class="text-none" :disabled="!newContact.email||!newContact.firstName" @click="addStep=2">Next</v-btn>
        <v-btn v-else color="primary" variant="flat" class="text-none" prepend-icon="check" @click="saveContact">Save Contact</v-btn>
      </template>
    </MpDrawerWrapper>

    <!-- Import Contacts — a centred modal in the source, not a drawer. -->
    <MpDialog
      v-model="importOpen"
      title="Import Contacts"
      subtitle="Select the import method and upload your list. Download the example file to view the format."
      size="md"
    >
      <!-- The source gives a multi-step flow no progress indication at all. -->
      <MpWizardSteps :steps="['Source', 'Field mapping']" :current="importStep" />

      <!-- Step 1: method, file, delimiter, list -->
      <template v-if="importStep === 1">
        <MpFormField label="Import method">
          <template #default="{ labelId }">
            <!-- Each radio carries its own label. In the source every option in a
                 group reports the first option's name to assistive tech. -->
            <v-radio-group v-model="importMethod" inline :aria-labelledby="labelId" hide-details>
              <v-radio label="File import" value="file" />
              <v-radio label="FTP import" value="ftp" />
              <v-radio label="Automated import" value="automated" />
            </v-radio-group>
          </template>
        </MpFormField>

        <!-- Automated import lists the account's scheduled jobs. -->
        <template v-if="importMethod === 'automated'">
          <MpFormSection title="Scheduled imports" :heading-level="3" />
          <v-table v-if="automatedJobs.length" density="compact">
            <thead>
              <tr><th scope="col">Name</th><th scope="col">Modified</th><th scope="col">Created</th></tr>
            </thead>
            <tbody>
              <tr v-for="job in automatedJobs" :key="job.id">
                <td class="py-2 text-body-2 font-weight-medium">{{ job.name }}</td>
                <td class="py-2 text-body-2 text-medium-emphasis">{{ job.modifiedAt }}</td>
                <td class="py-2 text-body-2 text-medium-emphasis">{{ job.createdAt }}</td>
              </tr>
            </tbody>
          </v-table>
          <MpEmptyState
            v-else
            icon="calendar-clock"
            title="No scheduled imports yet"
            description="Connect a source to pick up new files automatically."
          />
        </template>

        <!-- File source -->
        <MpFormField
          :label="importFileRequired ? 'Select file' : 'Select file (optional)'"
          :required="importFileRequired"
          :hint="importMethod === 'ftp'
            ? 'Choose a CSV or TXT file from your FTP server (SFTP access).'
            : importMethod === 'automated'
              ? 'A CSV used only to read header names for mapping.'
              : 'CSV, TXT or ZIP, up to 128 MB. A ZIP must contain exactly one CSV or TXT file.'"
        >
          <template #default="{ labelId, descriptionId }">
            <v-select
              v-if="importMethod === 'ftp'"
              v-model="importFtpPath"
              :items="ftpPaths"
              :aria-labelledby="labelId"
              :aria-describedby="descriptionId"
              :placeholder="ftpPaths.length ? 'Choose a file from the FTP server' : 'No files on your FTP server yet'"
              :disabled="!ftpPaths.length"
              hide-details
            />
            <div v-else class="d-flex align-center ga-3 flex-wrap">
              <input
                ref="fileInputEl"
                type="file"
                :accept="fileAccept"
                class="d-none"
                @change="onPickFile"
              >
              <v-btn
                variant="flat"
                color="primary"
                class="text-none"
                prepend-icon="upload"
                :aria-describedby="descriptionId"
                @click="fileInputEl?.click()"
              >
                Select file
              </v-btn>
              <span v-if="importFileName" class="text-body-2">{{ importFileName }}</span>
              <span v-else class="text-body-2 text-medium-emphasis">No file chosen</span>
              <v-spacer />
              <v-btn variant="text" class="text-none" prepend-icon="download" @click="downloadExample">
                Example file
              </v-btn>
            </div>
          </template>
        </MpFormField>

        <MpFormField label="Delimiter" hint="How columns are separated in your file.">
          <template #default="{ labelId, descriptionId }">
            <v-radio-group
              v-model="importDelimiter"
              inline
              :aria-labelledby="labelId"
              :aria-describedby="descriptionId"
              hide-details
            >
              <v-radio label="Comma" value="Comma" />
              <v-radio label="Tab" value="Tab" />
              <v-radio label="Colon" value="Colon" />
              <v-radio label="Semi-Colon" value="Semi-Colon" />
            </v-radio-group>
          </template>
        </MpFormField>

        <p v-if="!listNames.length" class="text-body-2 text-medium-emphasis mb-0">
          No lists yet. You can import these contacts without one, or
          <RouterLink class="mp-link" :to="{ name: 'CreateList', params: { accountId } }">create a list</RouterLink> first.
        </p>
        <v-select
          v-else
          v-model="importList"
          label="Select list *"
          :items="listNames"
          hint="Imported contacts are subscribed to this list."
          persistent-hint
        />
      </template>

      <!-- Step 2: field mapping.
           Unreachable on UAT without a real upload — this step is inferred.
           See docs/rebuild/import-contacts/AUDIT.md §12. -->
      <template v-else>
        <MpFormSection
          title="Field mapping"
          description="Match each column in your file to a contact field."
          :heading-level="3"
        />
        <v-table density="compact">
          <thead>
            <tr><th scope="col">Column in your file</th><th scope="col" class="w-50">Contact field</th></tr>
          </thead>
          <tbody>
            <tr v-for="(m, i) in importMappings" :key="i">
              <td class="py-2 text-body-2 font-weight-medium">{{ m.csvCol }}</td>
              <td>
                <!-- Table-cell editor: compact and detail-free on purpose, so a
                     hint or validation line can't grow the row. -->
                <v-select v-model="m.field" :items="importFieldOptions" :aria-label="`Contact field for ${m.csvCol}`" hide-details />
              </td>
            </tr>
          </tbody>
        </v-table>

        <MpAlert tone="info">
          <template v-if="own">
            <strong>{{ importRows?.length ?? 0 }}</strong> rows detected · <strong>{{ importValid.length }}</strong> valid · <strong>{{ (importRows?.length ?? 0) - importValid.length }}</strong> skipped.
          </template>
          <template v-else><strong>1,284</strong> rows detected · <strong>1,241</strong> valid · <strong>43</strong> skipped.</template>
          <template v-if="importList">Importing into <strong>{{ importList }}</strong>.</template>
        </MpAlert>
      </template>

      <template #footerStart>
        <p v-if="importStep === 1 && importBlockedReason" class="text-caption text-medium-emphasis mb-0">
          {{ importBlockedReason }}
        </p>
      </template>
      <template #footer>
        <v-btn v-if="importStep === 2" variant="text" class="text-none" @click="importStep = 1">Back</v-btn>
        <v-btn v-else variant="text" class="text-none" @click="importOpen = false">Cancel</v-btn>
        <v-btn
          v-if="importStep === 1"
          color="primary"
          variant="flat"
          class="text-none"
          :disabled="!canContinueImport"
          @click="importStep = 2"
        >
          Continue
        </v-btn>
        <v-btn v-else color="primary" variant="flat" class="text-none" prepend-icon="upload" @click="runImport">Start import</v-btn>
      </template>
    </MpDialog>

    <!-- Delete confirmation (row + bulk) -->
    <MpConfirmDialog
      v-model="deleteDialog"
      title="Delete contact?"
      :message="deleteMessage"
      confirm-label="Delete"
      danger
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped lang="scss">
.contacts-table :deep(thead th) {
  white-space: nowrap;
}

.contacts-table :deep(tbody tr) {
  cursor: pointer;
}

.contact-identity {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
}

.contact-link {
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--on-surface);
  cursor: pointer;
  font-family: inherit;
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-snug);
  padding: 0;
  text-align: left;
}

.contact-email {
  font-size: var(--mp-fontSize-12);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
}

/* At phone widths the identity cell is what forces the table to side-scroll: the
   email has no truncation, so its intrinsic width sets the column. Capping the
   block (a little under half of the viewport) and ellipsizing both lines keeps the
   name — the thing you scan for — fully legible. Wider viewports are untouched. */
@media (max-width: ($mp-layout-breakpointCompact - 0.02px)) {
  /* The avatar is a nice-to-have identifier next to the name it duplicates; at this
     width the space it costs is better spent on the name and status. */
  .contact-avatar {
    display: none;
  }

  .contact-identity {
    max-width: 45vw;
    min-width: 0;
  }

  .contact-link,
  .contact-email {
    display: block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.contact-link:hover,
.contact-link:focus-visible {
  color: var(--accent-default);
  text-decoration: underline;
  text-underline-offset: var(--mp-space-2);
}

.contact-link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-radius: var(--mp-radius-4);
}

.contact-score {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
}

.contact-score__dot {
  width: var(--mp-space-8);
  height: var(--mp-space-8);
  border-radius: var(--mp-radius-full);
}

.contact-score__dot--success { background: var(--pos); }
.contact-score__dot--warning { background: var(--warn); }
.contact-score__dot--error { background: var(--neg); }

.avatar-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--primary-container);
  color: var(--on-primary-container);
  font-weight: var(--mp-fontWeight-bold);
  font-size: var(--mp-fontSize-14);
}
</style>
