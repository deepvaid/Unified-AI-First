<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCdpEntitiesStore, type CdpList } from '@/stores/useCdpEntities'
import { downloadCsv, type CsvColumn } from '@/utils/exportCsv'
import type { Contact } from '@/stores/useContacts'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { useToast } from '@/composables/useToast'
import { matchingRows } from '@/utils/matchingCount'
import { calendarDay } from '@/utils/displayDate'

const store = useCdpEntitiesStore()
const { own, contacts: accountContacts } = useAccountRecords(() => useAccountsStore().activeId)
const toast = useToast()
const route = useRoute()
const router = useRouter()
const search = ref('')

const headers = [
  { title: 'List Name', key: 'name', sortable: true },
  { title: 'Contacts', key: 'count', align: 'end' as const },
  { title: 'Brand', key: 'brand', hideBelow: 'lg' as const },
  { title: 'Type', key: 'type', hideBelow: 'sm' as const },
  { title: 'Created', key: 'created', hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 48 },
]

// Row identity + its headline count always show; supporting columns drop out
// progressively. The actions column is never tiered — the kebab must stay
// reachable at every width.
const { visibleHeaders } = useResponsiveTableHeaders(headers)
// What a row says is found too: what the list is for, and the date as it is written.
const searched = [...headers, { value: 'description' }, { value: (list: CdpList) => calendarDay(list.created) }]
const shownLists = computed(() => matchingRows(store.lists, searched, search.value))
const { loading } = useInitialLoad()

const contactCsvColumns: CsvColumn<Contact>[] = [
  { title: 'First Name', value: 'firstName' },
  { title: 'Last Name', value: 'lastName' },
  { title: 'Email', value: 'email' },
  { title: 'Phone', value: 'phone' },
  { title: 'Company', value: (r) => r.company ?? '' },
  { title: 'Status', value: 'status' },
]


// Create and edit are a full page (CreateList.vue), matching the source.
const createRoute = computed(() => ({ name: 'CreateList', params: { accountId: route.params.accountId } }))
function editRoute(list: CdpList) {
  return { name: 'EditList', params: { accountId: route.params.accountId, id: String(list.id) } }
}

function viewContacts() {
  router.push(`/accounts/${route.params.accountId}/contacts`)
}

function exportContacts(list: CdpList) {
  const rows = own.value ? accountContacts.value.filter((contact) => contact.listId === list.id) : accountContacts.value
  downloadCsv(`${list.name.replace(/\s+/g, '-').toLowerCase()}-contacts`, rows, contactCsvColumns)
  toast.success('Contacts exported')
}

function duplicate(list: CdpList) {
  store.duplicateList(list.id)
  toast.success('List duplicated')
}

// Delete
const deleteDialog = ref(false)
const pendingList = ref<CdpList | null>(null)
function askDelete(list: CdpList) { pendingList.value = list; deleteDialog.value = true }
function confirmDelete() {
  if (pendingList.value) { store.deleteList(pendingList.value.id); toast.success('List deleted') }
  pendingList.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Contact Lists"
      :subtitle="store.lists.length ? `${store.lists.length} ${store.lists.length === 1 ? 'list' : 'lists'}` : undefined"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" :to="createRoute">Create list</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="store.lists.length"
        v-model:search="search"
        title="All Lists"
        :total-count="shownLists.length"
      />

      <MpTableSkeleton v-if="loading" :rows="7" :columns="6" />

      <v-data-table v-else-if="store.lists.length"
        :headers="visibleHeaders"
        :items="shownLists"
        :search="search"
        no-filter
        :items-per-page="15"
        hover
        density="comfortable"
        fixed-header
        class="flex-grow-1"
      >
        <template v-slot:item.name="{ item }">
          <div>
            <RouterLink :to="editRoute(item)" class="mp-link text-break">{{ item.name }}</RouterLink>
            <div v-if="item.description" class="list-cell__about" :title="item.description">{{ item.description }}</div>
          </div>
        </template>
        <template v-slot:item.brand="{ item }">
          <span :class="{ 'text-medium-emphasis': !item.brand }">{{ item.brand || 'No brand' }}</span>
        </template>
        <template v-slot:item.created="{ item }">
          <span class="text-no-wrap">{{ calendarDay(item.created) }}</span>
        </template>
        <template v-slot:item.count="{ item }">
          <span class="text-body-2 font-weight-medium">{{ item.count.toLocaleString() }}</span>
        </template>
        <template v-slot:item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="List actions" :itemLabel="item.name">
            <MpMenuItem icon="users" title="View Contacts" @click="viewContacts" />
            <MpMenuItem icon="pencil" title="Edit" :to="editRoute(item)" />
            <MpMenuItem icon="share" title="Export Contacts" :disabled="own && !item.count" @click="exportContacts(item)" />
            <MpMenuItem icon="copy" title="Duplicate" @click="duplicate(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>

        <template v-slot:no-data>
          <MpEmptyState
            illustration="empty-contacts"
            icon="list"
            title="No lists match your search"
            description="Try a different search term."
            action-label="Create list"
            action-icon="plus"
            class="py-10"
            @action="router.push(createRoute)"
          />
        </template>
      </v-data-table>
      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-contacts"
        title="No contact lists yet"
        description="Create a list to organize your contacts and send targeted campaigns."
        action-label="Create list"
        action-icon="plus"
        class="py-10"
        @action="router.push(createRoute)"
      />
    </v-card>

    <MpConfirmDialog
      v-model="deleteDialog"
      title="Delete list?"
      :message="`Delete “${pendingList?.name}”? This does not delete the contacts, only the list.`"
      confirm-label="Delete"
      danger
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped lang="scss">
.list-cell__about {
  display: -webkit-box;
  overflow: hidden;
  margin-top: var(--mp-space-2);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  color: var(--on-surface-muted);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

/* A phone shows no title on hover, so there it has the lines it needs. */
@media (max-width: $mp-layout-breakpointCompact) {
  .list-cell__about {
    -webkit-line-clamp: 4;
  }
}
</style>
