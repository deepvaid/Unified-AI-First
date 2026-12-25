<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useChatbotLinks } from '@/composables/useChatbotLinks'
import { useChatbotStore } from '@/stores/useChatbot'
import { storeToRefs } from 'pinia'
import type { Chatbot } from '@/stores/useChatbot'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'

const route = useRoute()
const links = useChatbotLinks()
const accountId = computed(() => route.params.accountId as string)

const cb = useChatbotStore()
const { chatbots } = storeToRefs(cb)
const search = ref('')

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return chatbots.value.filter(c =>
    c.status === 'Archived' &&
    (!q || c.store.toLowerCase().includes(q) || c.storeUrl.toLowerCase().includes(q)),
  )
})
const archivedCount = computed(() => chatbots.value.filter(c => c.status === 'Archived').length)

const headers = [
  { title: 'Store', key: 'store' },
  { title: 'Store URL', key: 'storeUrl', hideBelow: 'md' as const },
  { title: 'Status', key: 'status', sortable: false, hideBelow: 'md' as const },
  { title: 'Conversations', key: 'conversations', align: 'end' as const, hideBelow: 'sm' as const },
  { title: 'Archived on', key: 'archivedOn', nowrap: true, hideBelow: 'sm' as const },
  { title: 'Actions', key: 'actions', headerProps: { class: 'mp-th-sr' }, sortable: false, align: 'end' as const },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(headers)

function restore(c: Chatbot) { cb.restore(c.id) }
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      title="Archived Chatbots"
      :subtitle="archivedCount ? `${archivedCount} chatbot${archivedCount === 1 ? '' : 's'}` : undefined"
      :back-to="links.list(accountId)"
    />

    <v-card variant="flat" border rounded="lg" class="flex-grow-1 d-flex flex-column overflow-hidden">
      <MpDataTableToolbar
        v-if="archivedCount"
        v-model:search="search"
        title="Archived"
        search-placeholder="Search archived chatbots..."
        :total-count="rows.length"
      />

      <v-data-table
        v-if="archivedCount"
        :headers="visibleHeaders"
        :items="rows"
        item-value="id"
        hover
        density="comfortable"
        :items-per-page="10"
        fixed-header
        class="flex-grow-1"
      >
        <template #item.store="{ item }">
          <span class="font-weight-medium">{{ item.store }}</span>
          <!-- What has no room for its own column is said here. -->
          <div v-if="!isVisible('storeUrl')" class="text-caption text-medium-emphasis">{{ item.storeUrl }}</div>
        </template>
        <template #item.storeUrl="{ item }">
          <span class="text-medium-emphasis">{{ item.storeUrl }}</span>
        </template>
        <template #item.status>
          <MpStatusChip status="Archived" size="sm" />
        </template>
        <template #item.conversations="{ item }">
          <span class="num">{{ cb.conversationCount(item.id).toLocaleString() }}</span>
        </template>
        <template #item.archivedOn="{ item }">
          <span>{{ item.archivedOn ?? '—' }}</span>
        </template>
        <template #item.actions="{ item }">
          <v-btn variant="tonal" color="primary" size="small" class="text-none" prepend-icon="rotate-ccw" @click="restore(item)">Restore</v-btn>
        </template>
        <template #no-data>
          <MpEmptyState
            icon="archive"
            title="No archived chatbots match your search"
            description="Try a different search term."
            action-label="Clear search"
            action-icon="x"
            @action="search = ''"
          />
        </template>
      </v-data-table>

      <MpEmptyState
        v-else
        emphasis="prominent"
        illustration="empty-generic"
        title="No archived chatbots"
        description="Chatbots you archive from the list will appear here, ready to restore."
      />
    </v-card>
  </div>
</template>

<style scoped>
.num { font-variant-numeric: tabular-nums; }
</style>
