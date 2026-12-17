<script setup lang="ts">
// Navigation — live /commerce/:accountId/stores/:storeId/navigation (docs/current-app/specs/store-admin.md):
// the store's menus with their items, each on or off.
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpExpandableList from '@/components/MpExpandableList.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import type { StoreMenuRow } from '../../../../../kit/storeContent'
import { useStorePage } from '../../../../../kit/useStorePage'

const { admin, at } = useStorePage()
const router = useRouter()
const headers = [
  { title: 'Menu Name', key: 'name', sortable: false },
  { title: 'Menu Items', key: 'items', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
const to = (menu: StoreMenuRow) => at(`navigation/${menu.id}`)
const deleting = ref<StoreMenuRow | null>(null)
function remove() {
  admin.menus = admin.menus.filter((m) => m.id !== deleting.value?.id)
  deleting.value = null
}
</script>

<template>
  <CurPage title="Navigation">
    <template #actions><v-btn color="primary" variant="flat" prepend-icon="plus" :to="at('navigation/new')">Create a Menu</v-btn></template>
    <CurTable :headers="headers" :items="admin.menus" title="All menus" empty-text="No records found" @click:row="(_: unknown, { item }: { item: StoreMenuRow }) => router.push(to(item))">
      <template #item.name="{ item }"><router-link class="mp-link" :to="to(item)" @click.stop>{{ item.name }}</router-link></template>
      <template #item.items="{ item }"><MpExpandableList :items="item.items.map((i: { title: string }) => i.title)" :visible="3" empty-text="No items" @click.stop /></template>
      <template #item.status="{ item }"><MpStatusChip :status="item.status" type="general" size="sm" /></template>
      <template #item.actions="{ item }">
        <div class="d-flex justify-end" @click.stop>
          <MpRowActionsMenu ariaLabel="Menu actions" :itemLabel="item.name">
            <MpMenuItem title="Update Status" icon="toggle-left" @click="item.status = item.status === 'Active' ? 'Inactive' : 'Active'" />
            <MpMenuItem title="Edit" icon="pencil" :to="to(item)" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="deleting = item" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>
    <MpConfirmDialog :model-value="!!deleting" danger :title="`Delete ${deleting?.name}?`" message="The menu disappears wherever the theme shows it." confirm-label="Delete" @update:model-value="(open: boolean) => { if (!open) deleting = null }" @confirm="remove" />
  </CurPage>
</template>
