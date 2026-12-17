<script setup lang="ts">
// Archives — live /accounts/:accountId/archive (docs/current-app/specs/settings-archives.md).
// A type select at the title row's right; this account has nothing archived, so the page is the empty state.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'

interface Row { id: number; name: string; status: string; createdAt: string; archivedAt: string }

const TYPES: string[] = ['Campaign Tag', 'Contact List', 'Segment', 'Content', 'Dynamic Content']
const route = useRoute()
const accountId = String(route.params.accountId)
// The links from Email Content, Contact Lists, Segments and Campaign Tags carry ?filter=; read it as a type.
const fromQuery = (): string => {
  const raw = String(route.query.filter ?? '').toLowerCase().replace(/[^a-z]/g, '')
  return TYPES.find((t) => t.toLowerCase().replace(/[^a-z]/g, '') === raw)
    ?? TYPES.find((t) => raw !== '' && t.toLowerCase().replace(/[^a-z]/g, '').startsWith(raw.replace(/s$/, '')))
    ?? 'Campaign Tag'
}
const type = ref<string | null>(fromQuery())
const rows = ref<Row[]>([])

const headers = computed(() => [
  { title: `${type.value} Name`, key: 'name', sortable: false },
  { title: 'Status', key: 'status', sortable: false, align: 'center' as const },
  { title: 'Created At', key: 'createdAt', sortable: false, align: 'center' as const },
  { title: 'Archived At', key: 'archivedAt', sortable: false, align: 'center' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
])
</script>

<template>
  <CurPage title="Archives" eyebrow="Settings · Archives" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template #actions>
      <!-- no label: live shows the chosen type only; hide-details: no message line -->
      <v-select v-model="type" :items="TYPES" aria-label="Archive type" hide-details class="cur-archive-type" />
    </template>
    <CurTable v-if="rows.length" :headers="headers" :items="rows" title="Archives" :meta="`${rows.length} records`" empty-text="No records found" />
    <MpEmptyState v-else emphasis="prominent" illustration="empty-generic" title="You have no archived items." description="Archive outdated content or campaigns to keep your workspace up-to-date." />
  </CurPage>
</template>

<style scoped>
.cur-archive-type {
  min-width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
