<script setup lang="ts">
import { computed, ref } from 'vue'
import { byDisplayDate } from '@/utils/displayDate'
import { useRouter } from 'vue-router'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MerchAddButton from '@/components/merchandising/MerchAddButton.vue'
import MerchLimitNote from '@/components/merchandising/MerchLimitNote.vue'
import { useMerchandisingStore, type SearchPin } from '@/stores/useMerchandising'

// As a tab of Default merchandising the page's own header is left out; the host's "Add new rule" calls create().
defineProps<{ embedded?: boolean }>()
const links = useMerchLinks()
const router = useRouter()
const store = useMerchandisingStore()
const search = ref('')

const headers = [
  { title: 'Query', key: 'query', sortable: true },
  { title: 'Pinned products', key: 'pinnedProductIds', sortable: false, hideBelow: 'sm' as const },
  { title: 'Updated', key: 'updatedAt', sortable: true, sort: byDisplayDate, align: 'end' as const, width: 160, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, width: 64 },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

const filteredPins = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return store.searchPinList
  return store.searchPinList.filter((pin) => pin.query.toLowerCase().includes(term))
})

// Full-page pin editor (Findify parity: query results grid w/ pin + drag rank)
function pinLocation(pinId: string) {
  return links.to('MerchandisingChannelSearchPinEdit', { pinId })
}
function openEditor(pinId: string) {
  router.push(pinLocation(pinId))
}

// ── Delete flow ──────────────────────────────────────────────────
const deleteDialog = ref(false)
const pinPendingDelete = ref<SearchPin | null>(null)

function askDelete(pin: SearchPin) {
  pinPendingDelete.value = pin
  deleteDialog.value = true
}

function confirmDelete() {
  if (pinPendingDelete.value) store.deleteSearchPin(pinPendingDelete.value.id)
  pinPendingDelete.value = null
}

const toCheck = (pin: SearchPin): number => (links.liveOnly ? 0 : store.searchPinsToCheck(pin))

defineExpose({ create: () => openEditor('new') })
</script>

<template>
  <div class="d-flex flex-column gap-5" :class="embedded ? 'flex-grow-1' : 'h-100'">
    <MpPageHeader
      v-if="!embedded"
      title="Pinning"
      :subtitle="`Fix products to the top of search results for ${store.activeStore.domain}`"
    >
      <template #actions>
        <MerchAddButton limit="search_pins" label="New pin" @click="openEditor('new')" />
      </template>
    </MpPageHeader>

    <MerchLimitNote limit="search_pins" />

    <v-card flat border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-model:search="search"
        title="Pinned queries"
        search-placeholder="Search query…"
        :total-count="filteredPins.length"
      />

      <v-data-table
        :headers="visibleHeaders"
        :items="filteredPins"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="15"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.query="{ item }">
          <router-link :to="pinLocation(item.id)" class="mp-link text-body-2 font-weight-bold pin-query" :class="{ 'text-break': !isVisible('pinnedProductIds') }">
            {{ item.query }}
          </router-link>
          <div v-if="toCheck(item)" class="pin-check text-caption">{{ toCheck(item) }} {{ toCheck(item) === 1 ? 'pin needs' : 'pins need' }} a look</div>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('pinnedProductIds')" class="text-caption text-medium-emphasis">{{ item.pinnedProductIds.length }} {{ item.pinnedProductIds.length === 1 ? 'pinned product' : 'pinned products' }}</div>
          <div v-if="!isVisible('updatedAt')" class="text-caption text-medium-emphasis">Updated {{ item.updatedAt }}</div>
        </template>

        <template #item.pinnedProductIds="{ item }">
          <v-chip size="x-small" variant="tonal" color="primary" class="font-weight-medium">
            {{ item.pinnedProductIds.length }} product{{ item.pinnedProductIds.length === 1 ? '' : 's' }}
          </v-chip>
        </template>

        <template #item.updatedAt="{ item }">
          <span class="text-body-2 text-medium-emphasis">{{ item.updatedAt }}</span>
        </template>

        <template #item.actions="{ item }">
          <MpRowActionsMenu :ariaLabel="`Actions for ${item.query}`">
            <MpMenuItem title="Edit" icon="pencil" @click="openEditor(item.id)" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="askDelete(item)" />
          </MpRowActionsMenu>
        </template>

        <template #no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="empty-generic"
            icon="pin"
            :title="search ? 'No pins match your search' : 'No pins yet'"
            :description="search ? 'Try a different keyword.' : 'Pin products to a search query so they always appear at the top of results.'"
            :action-label="!search ? 'New pin' : undefined"
            action-icon="plus"
            @action="openEditor('new')"
          />
        </template>
      </v-data-table>
    </v-card>

    <MpConfirmDialog
      v-model="deleteDialog"
      title="Delete pin?"
      :message="pinPendingDelete ? `Pinned products for “${pinPendingDelete.query}” will no longer be fixed to the top of search results.` : ''"
      confirm-label="Delete pin"
      danger
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.pin-check {
  color: var(--warn-ink);
}

.cursor-pointer {
  cursor: pointer;
}

.pin-query {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
}
</style>
