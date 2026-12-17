<script setup lang="ts">
// Notifications — live /accounts/:accountId/notifications, the bell panel's "See all"
// (docs/current-app/specs/notifications.md). The title with live's Back as its back link, Mark All as Read,
// and one table card with its record count. Sample rows are the bell panel's kinds, more of them.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { cur } from '../../../paths'
import { notificationRows, type NotificationRow } from './data'

const accountId = String(useRoute().params.accountId)

// Live's Back goes one step back in history; the design system's back link does the same through the
// router's record of the previous page, or opens the dashboard when there is none in /current.
const previous = (window.history.state as { back?: unknown } | null)?.back
const backTo = typeof previous === 'string' && previous.startsWith(cur('/')) ? previous : cur(`/accounts/${accountId}/dashboard`)
const rows = ref<NotificationRow[]>([...notificationRows])
const meta = computed(() => `${rows.value.length} records`)

const headers = [
  { title: 'Message', key: 'message', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
  { title: 'Duration', key: 'duration', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Notifications" :back-to="backTo">
    <template #actions>
      <v-btn variant="outlined">Mark All as Read</v-btn>
    </template>

    <CurTable title="Notifications" :meta="meta" :headers="headers" :items="rows">
      <template #item.status="{ item }">
        <MpStatusChip :status="item.status" size="sm" variant="outlined" />
      </template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <v-btn icon="download" variant="text" size="small" :aria-label="`Download ${item.message}`" />
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
