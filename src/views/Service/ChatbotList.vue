<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useChatbotLinks } from '@/composables/useChatbotLinks'
import { useChatbotStore } from '@/stores/useChatbot'
import { useAccountsStore } from '@/stores/useAccounts'
import { demoChannelRecord } from '@/stores/useSalesChannels'
import { storeToRefs } from 'pinia'
import type { Chatbot } from '@/stores/useChatbot'
import ChannelMark from '@/components/saleschannels/ChannelMark.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpTableSkeleton from '@/components/MpTableSkeleton.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useInitialLoad } from '@/composables/useInitialLoad'
import { useDrawerGuard } from '@/composables/useDrawerGuard'

const route = useRoute()
const links = useChatbotLinks()
const router = useRouter()
const accountId = computed(() => route.params.accountId as string)

const cb = useChatbotStore()
const accounts = useAccountsStore()
const { chatbots } = storeToRefs(cb)

const hasChatbotAccess = computed(() => accounts.hasAnySubscription(['service', 'commerce']))
function viewPlans() { router.push(links.plans(accountId.value)) }

// How many chatbots there are and how many the account may have: one figure, here and on a store's Chatbot page.
const usage = computed(() => cb.usage)
const limitReached = computed(() => usage.value.limit !== -1 && usage.value.used >= usage.value.limit)
const usageText = computed(() => {
  const { used, limit } = usage.value
  return limit > 0 ? `${used} of ${limit} chatbots used` : `${used} chatbot${used === 1 ? '' : 's'}`
})

const active = computed(() => chatbots.value.filter(c => c.status !== 'Archived'))
const archivedCount = computed(() => chatbots.value.filter(c => c.status === 'Archived').length)

const tab = ref('all')
const filterTabs = computed(() => [
  { label: 'All', key: 'all', count: active.value.length },
  { label: 'Active', key: 'Active', count: active.value.filter(c => c.status === 'Active').length },
  { label: 'Inactive', key: 'Inactive', count: active.value.filter(c => c.status === 'Inactive').length },
  { label: 'Disabled', key: 'Disabled', count: active.value.filter(c => c.status === 'Disabled').length },
])

const search = ref('')
const { loading } = useInitialLoad()
const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return active.value.filter(c =>
    (tab.value === 'all' || c.status === tab.value) &&
    (!q || c.store.toLowerCase().includes(q) || c.storeUrl.toLowerCase().includes(q)),
  )
})

const headers = [
  { title: 'Store', key: 'store' },
  { title: 'Store URL', key: 'storeUrl', hideBelow: 'lg' as const },
  { title: 'Status', key: 'status', sortable: false, hideBelow: 'sm' as const },
  { title: 'Conversations', key: 'conversations', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Created on', key: 'createdOn', cellProps: { class: 'text-no-wrap' }, hideBelow: 'lg' as const },
  { title: 'Last Modified', key: 'lastModified', cellProps: { class: 'text-no-wrap' }, hideBelow: 'md' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

/** The store's mark, as Sales Channels draws it. A chatbot of a store that is no sales channel here has the store's initials. */
const markOf = (c: Chatbot) => ({ id: `chatbot-${c.id}`, type: 'web_store' as const, ...(c.channelId ? demoChannelRecord(c.channelId) : undefined), name: c.store })

// Editing lands on the Knowledge base — the part merchants keep coming back to.
// Appearance is set once, during creation, which keeps its own flow (doCreate).
const builderRoute = (c: Chatbot) => links.builder(accountId.value, c.id, 'knowledge')
function openBuilder(c: Chatbot) {
  router.push(builderRoute(c))
}
const conversationsRoute = (c: Chatbot) => links.conversations(accountId.value, c.id)
function toggleActive(c: Chatbot, on: boolean) {
  cb.setStatus(c.id, on ? 'Active' : 'Inactive')
}

// Archive confirm
const archiveTarget = ref<Chatbot | null>(null)
const confirmArchive = ref(false)
function askArchive(c: Chatbot) { archiveTarget.value = c; confirmArchive.value = true }
function doArchive() { if (archiveTarget.value) cb.archive(archiveTarget.value.id); archiveTarget.value = null }

// Create dialog
const createOpen = ref(false)
const form = ref({ store: '', storeUrl: '' })
const { dirty: createDirty, confirmDiscard, requestClose: requestCreateClose, discard: discardCreate } = useDrawerGuard(createOpen, () => form.value)
const canCreate = computed(() => form.value.store.trim() !== '')
function openCreate() { form.value = { store: '', storeUrl: '' }; createOpen.value = true }
function doCreate() {
  if (!canCreate.value) return
  const id = cb.create(form.value.store.trim(), form.value.storeUrl.trim())
  createOpen.value = false
  router.push(links.builder(accountId.value, id))
}
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Chatbots"
      :subtitle="hasChatbotAccess ? usageText : undefined"
    >
      <template v-if="hasChatbotAccess" #actions>
        <v-btn
          variant="text"
          class="text-none"
          prepend-icon="archive"
          :to="links.archived(accountId)"
        >
          Archived<span v-if="archivedCount"> ({{ archivedCount }})</span>
        </v-btn>
        <v-tooltip v-if="limitReached" text="Chatbot limit reached on your plan" location="top">
          <template #activator="{ props: tooltipProps }">
            <span v-bind="tooltipProps">
              <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" disabled>Create New Chatbot</v-btn>
            </span>
          </template>
        </v-tooltip>
        <v-btn v-else color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="openCreate">Create New Chatbot</v-btn>
      </template>
    </MpPageHeader>

    <MpFilterTabs v-if="hasChatbotAccess && active.length" v-model="tab" :tabs="filterTabs" aria-label="Filter chatbots by status" controls-id="chatbots-table" />

    <MpAlert v-if="hasChatbotAccess && limitReached" tone="warning">
      {{ usage.limit === 0 ? 'Your plan doesn’t include new chatbots.' : 'You’ve used all the chatbots on your plan.' }}
      <template #actions>
        <v-btn variant="text" size="small" class="text-none" @click="viewPlans">Upgrade</v-btn>
      </template>
    </MpAlert>

    <v-card v-if="!hasChatbotAccess" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column justify-center">
      <MpEmptyState
        emphasis="prominent"
        illustration="no-access"
        title="Not included in your plan"
        description="Chatbot is part of Service Cloud and Commerce Cloud. Upgrade your plan to build assistants for your stores."
        action-label="View plans"
        action-icon="arrow-right"
        @action="viewPlans"
      />
      <div class="d-flex justify-center pb-8">
        <v-btn variant="text" class="text-none" href="mailto:sales@maropost.com?subject=Chatbot%20%E2%80%94%20plan%20upgrade">Talk to sales</v-btn>
      </div>
    </v-card>

    <v-card v-else id="chatbots-table" variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="active.length"
        v-model:search="search"
        title="Chatbots"
        search-placeholder="Search by store or URL..."
        :total-count="rows.length"
      />

      <MpTableSkeleton v-if="loading" :rows="7" :columns="7" />

      <v-data-table
        v-else-if="active.length"
        :headers="visibleHeaders"
        :items="rows"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="10"
        fixed-header
        class="flex-grow-1 cbl-table"
        @click:row="(_e: unknown, r: { item: Chatbot }) => openBuilder(r.item)"
      >
        <template #item.store="{ item }">
          <div class="d-flex align-center ga-4 py-2 min-width-0">
            <ChannelMark :channel="markOf(item)" />
            <div class="min-width-0">
              <RouterLink :to="builderRoute(item)" class="mp-link text-body-2 font-weight-medium" @click.stop>{{ item.store }}</RouterLink>
              <!-- What has no room for its own column is said here. -->
              <div v-if="!isVisible('storeUrl')" class="text-caption text-medium-emphasis text-break">{{ item.storeUrl.replace(/^https?:\/\//, '') }}</div>
              <RouterLink v-if="!isVisible('conversations')" :to="conversationsRoute(item)" class="mp-link text-caption" @click.stop>{{ cb.conversationCount(item.id).toLocaleString() }} conversations</RouterLink>
              <div v-if="!isVisible('status')" class="d-flex align-center flex-wrap ga-2" @click.stop>
                <v-switch
                  :model-value="item.status === 'Active'"
                  :aria-label="`${item.store} active`"
                  :disabled="item.status === 'Disabled' || item.unpublished"
                  density="compact"
                  hide-details
                  class="flex-grow-0"
                  @update:model-value="(v: boolean | null) => toggleActive(item, !!v)"
                />
                <MpStatusChip :status="item.status" size="sm" />
                <span v-if="item.unpublished" class="text-caption text-medium-emphasis">Not published</span>
              </div>
            </div>
          </div>
        </template>
        <template #item.storeUrl="{ item }">
          <span class="text-medium-emphasis">{{ item.storeUrl }}</span>
        </template>
        <template #item.status="{ item }">
          <div class="d-flex align-center ga-3" @click.stop>
            <!-- `hide-details` is deliberate: this is a table-cell inline editor,
                 where a details slot would grow every row. -->
            <v-switch
              :model-value="item.status === 'Active'"
              :aria-label="`${item.store} active`"
              :disabled="item.status === 'Disabled' || item.unpublished"
              density="compact"
              hide-details
              @update:model-value="(v: boolean | null) => toggleActive(item, !!v)"
            />
            <MpStatusChip :status="item.status" size="sm" class="flex-shrink-0" />
            <span v-if="item.unpublished" class="text-caption text-medium-emphasis">Not published</span>
          </div>
        </template>
        <template #item.conversations="{ item }">
          <RouterLink
            :to="conversationsRoute(item)"
            class="mp-link num"
            :aria-label="`View ${cb.conversationCount(item.id).toLocaleString()} conversations for ${item.store}`"
            @click.stop
          >{{ cb.conversationCount(item.id).toLocaleString() }}</RouterLink>
        </template>
        <template #item.actions="{ item }">
          <div @click.stop>
            <MpRowActionsMenu ariaLabel="Chatbot actions" :itemLabel="item.store">
              <MpMenuItem icon="pencil" title="Edit" @click="openBuilder(item)" />
              <MpMenuItem icon="messages-square" title="View conversations" @click="router.push(conversationsRoute(item))" />
              <MpMenuItem
                v-if="item.status === 'Active'"
                icon="pause"
                title="Deactivate"
                @click="cb.setStatus(item.id, 'Inactive')"
              />
              <MpMenuItem
                v-else
                icon="play"
                :title="item.unpublished ? 'Activate (publish it first)' : 'Activate'"
                :disabled="item.unpublished"
                @click="cb.setStatus(item.id, 'Active')"
              />
              <v-divider class="my-1" />
              <MpMenuItem icon="archive" title="Archive" danger @click="askArchive(item)" />
            </MpRowActionsMenu>
          </div>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="search.trim()"
            icon="search-x"
            :title="`No chatbots match \u201C${search.trim()}\u201D`"
            description="Try a different search term, or clear it to see every chatbot."
            action-label="Clear search"
            @action="search = ''"
          />
          <MpEmptyState
            v-else
            icon="filter-x"
            title="No chatbots in this status"
            description="Choose a different status tab to see more chatbots."
          />
        </template>
      </v-data-table>

      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-messages"
        title="No chatbots yet"
        :description="limitReached ? 'You’ve reached the chatbot limit on your plan. Upgrade to create another.' : 'Create a chatbot for a store to start assisting and converting shoppers.'"
        :action-label="limitReached ? 'View plans' : 'Create New Chatbot'"
        :action-icon="limitReached ? 'arrow-right' : 'plus'"
        @action="limitReached ? viewPlans() : openCreate()"
      />
    </v-card>

    <MpConfirmDialog
      v-model="confirmArchive"
      title="Archive this chatbot?"
      :message="`“${archiveTarget?.store}” will be moved to Archived. You can restore it anytime.`"
      confirm-label="Archive"
      danger
      @confirm="doArchive"
    />

    <MpDrawerWrapper v-model="createOpen" title="Create new chatbot" size="sm" :guarded="createDirty" @close="requestCreateClose">
      <div class="text-body-2 text-medium-emphasis">Each chatbot powers one store. Add the store details to get started.</div>
      <MpFormGrid>
        <v-text-field v-model="form.store" label="Store name *" placeholder="e.g. Johny Style Store" autofocus />
        <v-text-field v-model="form.storeUrl" label="Store URL" placeholder="https://mystore.com" prepend-inner-icon="link" />
      </MpFormGrid>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="requestCreateClose">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" prepend-icon="plus" :disabled="!canCreate" @click="doCreate">Create &amp; customize</v-btn>
      </template>
    </MpDrawerWrapper>

    <MpConfirmDialog
      v-model="confirmDiscard"
      danger
      title="Discard this chatbot?"
      message="You have unsaved changes. Closing now will discard them."
      confirm-label="Discard changes"
      @confirm="discardCreate"
    />
  </div>
</template>

<style scoped>
.num { font-variant-numeric: tabular-nums; }
.cbl-table :deep(tbody tr) { cursor: pointer; }
</style>
