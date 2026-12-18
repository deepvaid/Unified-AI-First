<script setup lang="ts">
// POS channel editor › Associates — live /commerce/:accountId/pos/:id/associates (docs/current-app/specs/sales-channel-edit.md).
// Eyebrow, back link to Sales Channels, title, sub line and New Associate; one table card with its title:
// Name (link), Role, Active, Created At, Updated At, Actions (Edit).
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import AssociateDrawer from './AssociateDrawer.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../../kit/seed'
import { cur } from '../../../../../paths'
import PosEditorShell from '../PosEditorShell.vue'
import { associateRows, type AssociateRow } from './data'

const route = useRoute()
const listPath = cur(`/commerce/${String(route.params.accountId)}/sales-channel`)

// Live opens both forms as a drawer over this list; the address does not change.
const drawer = ref<'new' | 'edit' | null>(null)
const picked = ref<AssociateRow | null>(null)
const drawerOpen = ref(false)
function openDrawer(mode: 'new' | 'edit', row: AssociateRow | null = null) {
  drawer.value = mode
  picked.value = row
  drawerOpen.value = true
}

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
      :back-to="listPath"
    >
      <template #actions>
        <v-btn color="primary" variant="flat" @click="openDrawer('new')">New Associate</v-btn>
      </template>

      <CurTable :headers="headers" :items="associateRows" title="All associates">
        <template #item.name="{ item }">
          <a v-if="item.name" class="mp-link" href="#" @click.prevent="openDrawer('edit', item)">{{ item.name }}</a>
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
              <MpMenuItem title="Edit" icon="pencil" @click="openDrawer('edit', item)" />
            </MpRowActionsMenu>
          </div>
        </template>
      </CurTable>
    </CurPage>
    <AssociateDrawer v-model="drawerOpen" :mode="drawer ?? 'new'" :name="picked?.name" :active="picked?.active" />
  </PosEditorShell>
</template>
