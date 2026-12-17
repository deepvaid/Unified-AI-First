<script setup lang="ts">
// SMS Link Tracking Domains — live /accounts/:accountId/settings/sms-link-tracking-domains (docs/current-app/specs/settings-sms-link-tracking-domains.md).
// A table card, a kebab per row; New Domain opens its own page.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

interface Row { id: number; domain: string; status: string }

const route = useRoute()
const accountId = String(route.params.accountId)
const rows = ref<Row[]>([])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'SMS Link Tracking Domain', key: 'domain', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: Row) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage
    title="SMS Link Tracking Domains"
    eyebrow="Settings · SMS Link Tracking Domains"
    :back-to="cur(`/accounts/${accountId}/settings`)"
    subtitle="Set up and verify SMS link tracking domains for a better sending reputation and higher deliverability."
  >
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/settings/sms-link-tracking-domains/new`)">New Domain</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="SMS Link Tracking Domains" :meta="recordsLabel" empty-text="No SMS link tracking domains found">
      <template #item.domain="{ item }"><span>{{ item.domain }}</span></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Domain actions" :itemLabel="item.domain">
            <MpMenuItem title="Verify Domain" icon="refresh-cw" />
            <MpMenuItem title="Set as Default" icon="check" disabled />
            <MpMenuItem title="Delete Domain" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
