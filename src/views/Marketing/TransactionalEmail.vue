<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useContentStore } from '@/stores/useContent'
import { useSmsStore } from '@/stores/useSms'
import { storeToRefs } from 'pinia'
import EmailThumb from '@/components/marketing/EmailThumb.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { shortDate } from '@/utils/displayDate'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const store = useSmsStore()
const contentStore = useContentStore()
const { transactionalEmails } = storeToRefs(store)
const search = ref('')

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return transactionalEmails.value
  return transactionalEmails.value.filter(f => f.name.toLowerCase().includes(q) || f.subject.toLowerCase().includes(q))
})

const headers = [
  { title: 'Transactional Event', key: 'name', sortable: true },
  { title: 'Sends', key: 'sends', align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)
const shownFlows = computed(() => matchingRows(filtered.value, headers, search.value))

const editorOf = (id: number) => ({ name: 'CreateTransactional', params: { accountId: route.params.accountId as string }, query: { id } })

function newFlow() {
  router.push({ name: 'CreateTransactional', params: { accountId: route.params.accountId } })
}

const deleteTarget = ref<{ id: number; name: string } | null>(null)
function confirmDelete() {
  if (!deleteTarget.value) return
  store.deleteTransactionalEmails([deleteTarget.value.id])
  deleteTarget.value = null
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Transactional Email"
      :subtitle="transactionalEmails.length ? `${transactionalEmails.length} transactional ${transactionalEmails.length === 1 ? 'flow' : 'flows'}` : undefined"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" :to="{ name: 'CreateTransactional', params: { accountId: $route.params.accountId } }">New Flow</v-btn>
      </template>
    </MpPageHeader>

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="transactionalEmails.length"
        v-model:search="search"
        title="Flows"
        search-placeholder="Search flows..."
        :total-count="shownFlows.length"
      />

      <v-data-table v-if="transactionalEmails.length" :headers="visibleHeaders" :items="shownFlows" :search="search" no-filter hover density="comfortable" :items-per-page="15" fixed-header class="flex-grow-1">
        <template v-slot:item.name="{ item }">
          <div class="d-flex align-center ga-3">
            <EmailThumb size="sm" :blocks="contentStore.emailsOf({ contentId: item.contentId ?? undefined })[0]?.blocks" />
            <div class="min-width-0">
              <RouterLink :to="editorOf(item.id)" class="mp-link font-weight-medium text-body-2 text-break">{{ item.name }}</RouterLink>
              <div class="text-caption text-medium-emphasis">{{ item.subject }}</div>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!isVisible('updatedAt')" class="text-caption text-medium-emphasis">Updated {{ shortDate(item.updatedAt) }}</div>
            </div>
          </div>
        </template>
        <template v-slot:item.sends="{ item }">
          <span class="num">{{ item.sends.toLocaleString() }}</span>
        </template>
        <template v-slot:item.updatedAt="{ item }">{{ shortDate(item.updatedAt) }}</template>

        <template v-slot:item.actions="{ item }">
          <div class="d-flex justify-end pr-2">
            <MpRowActionsMenu :ariaLabel="`Actions for ${item.name}`">
              <MpMenuItem title="Edit" icon="pencil" @click="router.push(editorOf(item.id))" />
              <MpMenuItem title="Duplicate" icon="copy" @click="store.duplicateTransactionalEmail(item.id)" />
              <v-divider class="my-1" />
              <MpMenuItem title="Delete" icon="trash-2" danger @click="deleteTarget = { id: item.id, name: item.name }" />
            </MpRowActionsMenu>
          </div>
        </template>
        <template #no-data>
          <MpEmptyState
            :emphasis="search ? 'default' : 'prominent'"
            illustration="empty-campaigns"
            icon="mail"
            :title="search ? 'No flows match your search' : 'No transactional flows yet'"
            :description="search ? 'Try a different search term.' : 'Create a triggered flow like an order confirmation or password reset.'"
            action-label="New Flow"
            action-icon="plus"
            @action="newFlow"
          />
        </template>
      </v-data-table>

      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-campaigns"
        title="No transactional flows yet"
        description="Create a triggered flow like an order confirmation or password reset."
        action-label="New Flow"
        action-icon="plus"
        @action="newFlow"
      />
    </v-card>

    <MpConfirmDialog
      :model-value="!!deleteTarget"
      title="Delete this transactional flow?"
      :message="`“${deleteTarget?.name}” will be permanently deleted. This can't be undone.`"
      confirm-label="Delete"
      danger
      @update:model-value="(v) => { if (!v) deleteTarget = null }"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.num { font-variant-numeric: tabular-nums; }
</style>
