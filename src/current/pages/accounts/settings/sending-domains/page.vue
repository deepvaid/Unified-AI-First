<script setup lang="ts">
// Sending Domains — live /accounts/:accountId/settings/sending-domains
// (docs/current-app/specs/settings-sending-domains.md). A notice, a table card, a kebab per row.
// New Domain and the domain link open their own pages.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

interface Row { id: number; domain: string; status: string; isDefault: boolean }

const route = useRoute()
const accountId = String(route.params.accountId)
const rows = ref<Row[]>([{ id: 1, domain: 'mail.example.com', status: 'Verified', isDefault: true }])
const recordsLabel = computed(() => `${rows.value.length} ${rows.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Sending Domain', key: 'domain', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const verifyTo = (row: Row) => cur(`/accounts/${accountId}/settings/sending-domains/${row.id}/verify`)
function setDefault(row: Row) {
  rows.value = rows.value.map((r) => ({ ...r, isDefault: r.id === row.id }))
}
function remove(row: Row) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage
    title="Sending Domains"
    eyebrow="Settings · Sending Domains"
    :back-to="cur(`/accounts/${accountId}/settings`)"
    subtitle="Set up and verify sending domains for a better sending reputation and higher deliverability."
  >
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/accounts/${accountId}/settings/sending-domains/new`)">New Domain</v-btn>
    </template>

    <MpAlert tone="info" live="off">
      New sending domains should be warmed up gradually. Follow the instructions and recommended sending schedule provided
      <a class="mp-link" href="#" @click.prevent>here</a> before ramping up volume.
    </MpAlert>

    <CurTable :headers="headers" :items="rows" title="Sending Domains" :meta="recordsLabel" empty-text="No sending domains found">
      <template #item.domain="{ item }">
        <div class="d-flex align-center ga-2">
          <router-link class="mp-link" :to="verifyTo(item)">{{ item.domain }}</router-link>
          <MpStatusChip v-if="item.isDefault" status="Default" size="sm" />
        </div>
      </template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" variant="outlined" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Domain actions" :itemLabel="item.domain">
            <MpMenuItem title="Verify Domain" icon="refresh-cw" :to="verifyTo(item)" />
            <MpMenuItem title="Set as Default" icon="check" :disabled="item.isDefault" @click="setDefault(item)" />
            <MpMenuItem title="Delete Domain" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
