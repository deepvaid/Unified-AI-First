<script setup lang="ts">
// Users & permissions — live /accounts/:accountId/users-&-permissions (docs/current-app/specs/users-permissions.md).
// New layout: title, a "Users" heading with Invite at its right, one table card (no search, no
// filters, no selection). The first row, the account Admin, has no row menu.
import { ref } from 'vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurPage from '../../../kit/CurPage.vue'
import CurTable from '../../../kit/CurTable.vue'
import AddUserDrawer from './AddUserDrawer.vue'
import { ACCESS_ICON, userRows, type UserRow } from './data'

const rows = ref<UserRow[]>([...userRows])
const inviteOpen = ref(false)

const headers = [
  { title: 'Email', key: 'email', sortable: false },
  { title: 'Access', key: 'access', sortable: false },
  { title: 'Role', key: 'role', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'center' as const },
]

function remove(row: UserRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <CurPage title="Users & permissions">
    <MpSectionHeader title="Users">
      <template #actions>
        <v-btn color="primary" variant="flat" @click="inviteOpen = true">Invite</v-btn>
      </template>
    </MpSectionHeader>

    <CurTable :headers="headers" :items="rows">
      <template #item.access="{ item }">
        <div class="d-flex align-center ga-3">
          <template v-for="(a, i) in item.access" :key="a">
            <span v-if="Number(i) > 0" class="text-medium-emphasis" aria-hidden="true">|</span>
            <span class="d-inline-flex align-center ga-1"><v-icon size="18" color="primary">{{ ACCESS_ICON[a] }}</v-icon>{{ a }}</span>
          </template>
        </div>
      </template>
      <template #item.actions="{ item }">
        <div v-if="item.role !== 'Admin'" class="d-flex justify-center">
          <MpRowActionsMenu ariaLabel="User actions" :itemLabel="item.email">
            <MpMenuItem title="Edit" icon="pencil" />
            <MpMenuItem title="Deactivate" icon="user-x" />
            <MpMenuItem title="Duplicate" icon="users" />
            <MpMenuItem title="Delete" icon="trash-2" @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <AddUserDrawer v-model="inviteOpen" />
  </CurPage>
</template>
