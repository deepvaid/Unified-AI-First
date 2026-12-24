<script setup lang="ts">
import { computed, ref } from 'vue'
import { byDisplayDate } from '@/utils/displayDate'
import { useRoute } from 'vue-router'
import { redirectAddress, redirectPath } from '@/storefront/search'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MerchLimitNote from '@/components/merchandising/MerchLimitNote.vue'
import { useToast } from '@/composables/useToast'
import { useDrawerGuard } from '@/composables/useDrawerGuard'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { useMerchandisingStore, type PageRedirect } from '@/stores/useMerchandising'

const store = useMerchandisingStore()
const toast = useToast()
const route = useRoute()

/** Where the row's link opens. A page of a store that runs in this app opens there; its public address is not a live site. */
function hrefOf(redirect: PageRedirect): string {
  const path = store.ownData ? redirectPath(redirect.leadsTo, store.activeStore.domain) : null
  return path ? `/accounts/${String(route.params.accountId)}/sales_channels/${store.activeChannelId}/storefront${path}` : redirectAddress(redirect.leadsTo) ?? redirect.leadsTo
}

const createOpen = ref(true)
const draftQueries = ref<string[]>([])
const draftQueryInput = ref('')
const draftUrl = ref('')

const search = ref('')

const headers = [
  { title: 'Queries', key: 'queries', sortable: false },
  { title: 'Lead to URL', key: 'leadsTo', sortable: false, hideBelow: 'md' as const },
  { title: 'Updated', key: 'updatedAt', sortable: true, sort: byDisplayDate, align: 'end' as const, width: 160, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const filteredRedirects = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return store.redirectList
  return store.redirectList.filter(
    (r) =>
      r.queries.some((qq) => qq.toLowerCase().includes(q)) ||
      r.leadsTo.toLowerCase().includes(q),
  )
})

function addQuery() {
  const trimmed = draftQueryInput.value.trim()
  if (!trimmed || draftQueries.value.includes(trimmed)) {
    draftQueryInput.value = ''
    return
  }
  draftQueries.value.push(trimmed)
  draftQueryInput.value = ''
}

function removeQuery(q: string) {
  draftQueries.value = draftQueries.value.filter((x) => x !== q)
}

/** What is wrong with a destination: it is a page of the store, or a full address. */
function urlError(typed: string): string {
  if (!typed.trim()) return 'Enter the page shoppers should land on'
  return redirectAddress(typed) ? '' : 'Enter a page of your store that starts with /, like /collections/sale, or a full address, like https://example.com/sale'
}

// A redirect needs at least one query and a destination; the empty one says so on the field itself.
const createSubmitted = ref(false)
const createQueriesMissing = computed(() => draftQueries.value.length === 0)
const createUrlError = computed(() => urlError(draftUrl.value))

function resetDraft() {
  draftQueries.value = []
  draftQueryInput.value = ''
  draftUrl.value = ''
  createSubmitted.value = false
}

function createRedirect() {
  // A query typed and not yet entered counts.
  addQuery()
  createSubmitted.value = true
  if (createQueriesMissing.value || createUrlError.value) return
  if (!store.createRedirect({ queries: [...draftQueries.value], leadsTo: redirectAddress(draftUrl.value)! })) return
  toast.info('Page redirect created')
  resetDraft()
  // The last one allowed turns the button off under the keyboard.
  void keepFocusOnPage()
}

// Delete confirms like Rules, Pinning and Synonyms. The target is kept after confirming so the dialog
// text does not blank while it animates out.
const confirmDeleteOpen = ref(false)
const pendingDelete = ref<PageRedirect | null>(null)
function askDelete(item: PageRedirect) {
  pendingDelete.value = item
  confirmDeleteOpen.value = true
}

function deleteRow() {
  if (!pendingDelete.value) return
  store.deleteRedirect(pendingDelete.value.id)
  toast.info('Page redirect deleted')
}

function duplicate(item: PageRedirect) {
  const copy = store.duplicateRedirect(item.id)
  if (copy) toast.info('Page redirect duplicated')
}

/* ── Edit drawer ───────────────────────────────────────────────── */
const editDrawer = ref(false)
const editTarget = ref<PageRedirect | null>(null)
const editQueries = ref<string[]>([])
const editQueryInput = ref('')
const editUrl = ref('')
const { dirty: editDirty, confirmDiscard, requestClose: requestEditClose, discard: discardEdit } = useDrawerGuard(
  editDrawer,
  () => [editQueries.value, editUrl.value, editQueryInput.value],
)
const editSubmitted = ref(false)
const editQueriesMissing = computed(() => editQueries.value.length === 0)
const editUrlError = computed(() => urlError(editUrl.value))

function openEdit(item: PageRedirect) {
  editTarget.value = item
  editQueries.value = [...item.queries]
  editUrl.value = item.leadsTo
  editQueryInput.value = ''
  editSubmitted.value = false
  editDrawer.value = true
}

function addEditQuery() {
  const trimmed = editQueryInput.value.trim()
  if (!trimmed || editQueries.value.includes(trimmed)) {
    editQueryInput.value = ''
    return
  }
  editQueries.value.push(trimmed)
  editQueryInput.value = ''
}

function removeEditQuery(q: string) {
  editQueries.value = editQueries.value.filter((x) => x !== q)
}

function submitEdit() {
  if (!editTarget.value) return
  addEditQuery()
  editSubmitted.value = true
  if (editQueriesMissing.value || editUrlError.value) return
  store.saveRedirect(editTarget.value.id, { queries: [...editQueries.value], leadsTo: redirectAddress(editUrl.value)! })
  editDrawer.value = false
  toast.info('Page redirect updated')
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Page Redirects"
      :subtitle="`Send shoppers to specific pages when they search for known queries on ${store.activeStore.domain}`"
    />

    <MerchLimitNote limit="redirects" />

    <!-- Create panel (a proper card, not a raw form) -->
    <v-card flat border rounded="lg">
      <div class="merch-create__header">
        <div>
          <h2 class="mp-section-title">Create new page redirect</h2>
          <div class="text-caption text-medium-emphasis mt-1">
            Type a query and press Enter to add it as a chip. Add multiple queries to trigger the same redirect.
          </div>
        </div>
        <v-tooltip :text="createOpen ? 'Collapse form' : 'Expand form'" location="bottom">
          <template #activator="{ props: tooltip }">
            <v-btn
              v-bind="tooltip"
              icon="chevron-down"
              variant="text"
              size="small"
              :aria-label="createOpen ? 'Collapse form' : 'Expand form'"
              :aria-expanded="createOpen"
              :style="{ transform: createOpen ? 'rotate(180deg)' : 'rotate(0deg)' }"
              @click="createOpen = !createOpen"
            />
          </template>
        </v-tooltip>
      </div>

      <v-expand-transition>
        <div v-show="createOpen" class="merch-create__body">
          <MpFormGrid :cols="2">
            <v-text-field
              v-model="draftQueryInput"
              label="Queries *"
              hint="Type a query, then press Enter"
              persistent-hint
              prepend-inner-icon="search"
              :error="createSubmitted && createQueriesMissing"
              :error-messages="createSubmitted && createQueriesMissing ? ['Add at least one query — type one and press Enter'] : []"
              @keydown.enter.prevent="addQuery"
            />
            <v-text-field
              v-model="draftUrl"
              label="Lead to URL *"
              placeholder="https://your-store.com/page"
              prepend-inner-icon="link"
              :error-messages="createSubmitted && createUrlError ? [createUrlError] : []"
            />
            <div v-if="draftQueries.length > 0" class="mp-form-grid__full d-flex flex-wrap gap-1">
              <v-chip
                v-for="q in draftQueries"
                :key="q"
                size="small"
                variant="tonal"
                color="default"
                closable
                @click:close="removeQuery(q)"
              >
                {{ q }}
              </v-chip>
            </div>
          </MpFormGrid>

          <div class="d-flex justify-end gap-2 mt-5">
            <v-btn variant="outlined" class="text-none" @click="resetDraft">Clear</v-btn>
            <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plus" :disabled="!store.roomFor('redirects')" @click="createRedirect">
              Create
            </v-btn>
          </div>
        </div>
      </v-expand-transition>
    </v-card>

    <!-- Table -->
    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        title="All page redirects"
        search-placeholder="Search queries or URLs…"
        :total-count="filteredRedirects.length"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="filteredRedirects"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="20"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.queries="{ item }">
          <div class="d-flex flex-wrap gap-1">
            <v-chip
              v-for="q in item.queries"
              :key="q"
              size="x-small"
              variant="tonal"
              color="default"
              class="font-weight-medium"
              :class="{ 'h-auto text-wrap text-break': !isVisible('leadsTo') }"
            >
              {{ q }}
            </v-chip>
          </div>
          <!-- What has no room for its own column is said here. -->
          <a v-if="!isVisible('leadsTo')" class="mp-link d-block text-body-2 text-break mt-1" :href="hrefOf(item)" target="_blank" rel="noopener noreferrer">{{ item.leadsTo }}</a>
          <div v-if="!isVisible('updatedAt')" class="text-caption text-medium-emphasis">Updated {{ item.updatedAt }}</div>
        </template>

        <template #item.leadsTo="{ item }">
          <a
            class="merch-link text-body-2 text-primary"
            :href="hrefOf(item)"
            target="_blank"
            rel="noopener noreferrer"
            :title="item.leadsTo"
          >
            {{ item.leadsTo }}
          </a>
        </template>

        <template #item.updatedAt="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.updatedAt }}</span>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu ariaLabel="Page redirect actions">
            <MpMenuItem icon="pencil" title="Edit" @click="openEdit(item)" />
            <MpMenuItem icon="copy" title="Duplicate" :disabled="!store.roomFor('redirects')" @click="duplicate(item)" />
            <v-divider class="my-1" />
            <MpMenuItem icon="trash-2" title="Delete" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            v-if="store.redirectList.length"
            icon="search-x"
            title="No page redirects match your search"
            description="Try another query or URL."
            action-label="Clear search"
            @action="search = ''"
          />
          <MpEmptyState
            v-else
            emphasis="prominent"
            illustration="empty-generic"
            icon="arrow-right"
            title="No page redirects yet"
            description="Send shoppers to landing pages, sale pages, or FAQs when they search for specific terms."
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Edit redirect drawer -->
    <MpDrawerWrapper v-model="editDrawer" title="Edit page redirect" subtitle="Update the queries and destination URL" :guarded="editDirty" @close="requestEditClose">
      <MpFormGrid>
        <v-text-field
          v-model="editQueryInput"
          label="Queries *"
          hint="Type a query, then press Enter"
          persistent-hint
          prepend-inner-icon="search"
          :error="editSubmitted && editQueriesMissing"
          :error-messages="editSubmitted && editQueriesMissing ? ['Add at least one query — type one and press Enter'] : []"
          @keydown.enter.prevent="addEditQuery"
        />
        <div v-if="editQueries.length > 0" class="d-flex flex-wrap gap-1">
          <v-chip
            v-for="q in editQueries"
            :key="q"
            size="small"
            variant="tonal"
            color="default"
            closable
            @click:close="removeEditQuery(q)"
          >
            {{ q }}
          </v-chip>
        </div>
        <v-text-field
          v-model="editUrl"
          label="Lead to URL *"
          placeholder="https://your-store.com/page"
          prepend-inner-icon="link"
          :error-messages="editSubmitted && editUrlError ? [editUrlError] : []"
        />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="requestEditClose">Cancel</v-btn>
        <v-btn
          color="primary"
          variant="flat"
          class="text-none"
          :disabled="editQueries.length === 0 || !editUrl.trim()"
          @click="submitEdit"
        >
          Save changes
        </v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDiscard"
      danger
      title="Discard redirect changes?"
      message="You have unsaved changes. Closing now will discard them."
      confirm-label="Discard changes"
      @confirm="discardEdit"
    />

    <MpConfirmDialog
      v-model="confirmDeleteOpen"
      title="Delete page redirect?"
      :message="`Searches for ${pendingDelete?.queries.join(', ') ?? 'these queries'} will no longer redirect shoppers. This cannot be undone.`"
      confirm-label="Delete"
      danger
      @confirm="deleteRow"
    />

  </div>
</template>

<style scoped lang="scss">
/* Card insets on component.card.*: the header band and the body share one
   inline inset; the body's top inset is the header's gap below the caption. */
.merch-create__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--mp-component-card-gap);
  padding: var(--mp-component-card-padding) var(--mp-component-card-padding) var(--mp-component-card-gap);
}

.merch-create__body {
  padding: 0 var(--mp-component-card-padding) var(--mp-component-card-padding);
}

.merch-link {
  text-decoration: none;
  max-width: var(--mp-component-state-measure);
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}

.merch-link:hover {
  text-decoration: underline;
}
</style>
