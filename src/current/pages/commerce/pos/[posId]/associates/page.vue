<script setup lang="ts">
// POS channel editor › Associates — live /commerce/:accountId/pos/:id/associates (docs/current-app/specs/sales-channel-edit.md).
// Eyebrow, title, sub line and New Associate; one table: Name (link), Role, Active, Created At, Updated At, Actions (Edit).
import { useRoute } from 'vue-router'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../../kit/seed'
import { cur } from '../../../../../paths'
import PosEditorShell from '../PosEditorShell.vue'
import { associateRows } from './data'

const route = useRoute()
const base = (path: string) => cur(`/commerce/${String(route.params.accountId)}/pos/${String(route.params.posId)}${path}`)
const associatePath = (id: number) => base(`/associates/${id}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Role', key: 'role', sortable: false },
  { title: 'Active', key: 'active', sortable: false },
  { title: 'Created At', key: 'created', sortable: false },
  { title: 'Updated At', key: 'updated', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <PosEditorShell>
    <CurPage
      title="Associates"
      eyebrow="Sales Channels · POS · Associates"
      subtitle="Control which associates are available in which sales channels"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" :to="base('/associates/new')">New Associate</v-btn>
      </template>

      <CurTable :headers="headers" :items="associateRows">
        <template #item.name="{ item }">
          <router-link v-if="item.name" class="mp-link" :to="associatePath(item.id)">{{ item.name }}</router-link>
        </template>
        <template #item.role><MpStatusChip status="Sales Associate" type="general" size="sm" variant="outlined" /></template>
        <template #item.active="{ item }">
          <MpStatusChip :status="item.active ? 'Active' : 'Inactive'" size="sm" variant="outlined" />
        </template>
        <template #item.created="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.created)) }}</span></template>
        <template #item.updated="{ item }"><span class="text-no-wrap">{{ liveDateTime(new Date(item.updated)) }}</span></template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end">
            <MpRowActionsMenu ariaLabel="Associate actions" :itemLabel="item.name || 'associate'">
              <MpMenuItem title="Edit" icon="pencil" :to="associatePath(item.id)" />
            </MpRowActionsMenu>
          </div>
        </template>
      </CurTable>
    </CurPage>
  </PosEditorShell>
</template>
