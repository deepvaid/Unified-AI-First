<script setup lang="ts">
// Merchandising › Collections — live …/smart-collections/collections
// (docs/current-app/specs/merchandising-unified.md, "Collections"): the paragraph, the search
// "Filter collections", Create collection and the table Status · Collection · Filters type · Last
// update with a row's edit and delete. The rows are the store's own collections (data.ts).
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import { liveDateTime } from '../../../../../../kit/seed'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useToast } from '@/composables/useToast'
import { useMerchPage } from '../../../merch'
import { useStoreCollections, type SmartCollection } from './data'

const { store, merch, at, trail } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const state = useStoreCollections(store, merch)
const listAt = at('smart-collections/collections')
const editAt = (row: SmartCollection) => `${listAt}/edit/${row.id}`

const headers = [
  { title: 'Status', key: 'active', sortable: false },
  { title: 'Collection', key: 'name', sortable: false },
  { title: 'Filters type', key: 'filtersType', sortable: false },
  { title: 'Last update', key: 'updated', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const toggled = (row: SmartCollection) => success(row.active ? 'Collection successfully enabled' : 'Collection successfully disabled')

const doomed = ref<string | null>(null)
function remove() {
  state.rows = state.rows.filter((row) => row.id !== doomed.value)
  success('Collection successfully deleted')
  doomed.value = null
}
</script>

<template>
  <CurPage title="Collections" :breadcrumb="trail('Smart Collections', 'Collections')">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="`${listAt}/create`">Create collection</v-btn>
    </template>

    <p class="text-body-2 text-medium-emphasis">
      Smart Collections allow you to add advanced, dynamic filtering capabilities to your categories in order to help your customers find their desired items as quickly as possible. This solution utilizes our enterprise-grade Artificial Intelligence algorithm, which means products are ranked based on their trend score, and personalized per customer (based on their behavior). You can also use our advanced merchandizing suite to tailor Smart Collections to your specific business needs.
    </p>

    <CurTable
      :headers="headers"
      :items="state.rows"
      searchable
      search-placeholder="Filter collections"
      @click:row="(_: Event, { item }: { item: SmartCollection }) => router.push(editAt(item))"
    >
      <template #item.active="{ item }">
        <v-switch v-model="item.active" color="primary" hide-details inset density="compact" :aria-label="`${item.name} is enabled`" @click.stop @update:model-value="toggled(item)" />
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link font-weight-medium" :to="editAt(item)" @click.stop>{{ item.name }}</router-link>
        <div class="text-caption text-medium-emphasis">{{ item.url }}</div>
      </template>
      <template #item.updated="{ item }">{{ liveDateTime(item.updated) }}</template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Collection actions" :itemLabel="item.name">
          <MpMenuItem title="Edit" icon="pencil" :to="editAt(item)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="doomed = item.id" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <MpConfirmDialog
      :model-value="!!doomed"
      title="Are you sure to delete?"
      message="Are you sure you want to delete this? Warning: You cannot undo this action."
      confirm-label="Delete"
      danger
      @update:model-value="doomed = null"
      @confirm="remove"
    />
  </CurPage>
</template>
