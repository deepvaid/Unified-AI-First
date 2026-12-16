<script setup lang="ts">
// Notifications — live /accounts/:accountId/notifications, the bell panel's "See all"
// (docs/current-app/specs/notifications.md). A Back link, the title, Mark All as Read, and one table
// card with its record count. Sample rows are the bell panel's kinds, more of them.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import { notificationRows, type NotificationRow } from './data'

const router = useRouter()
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
  <div class="d-flex flex-column ga-1">
    <div>
      <v-btn variant="text" prepend-icon="arrow-left" @click="router.back()">Back</v-btn>
    </div>
    <CurPage title="Notifications">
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
  </div>
</template>
