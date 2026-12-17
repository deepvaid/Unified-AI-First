<script setup lang="ts">
// Merchandising › Recommendation Engines — live …/recommendations/engines
// (docs/current-app/specs/merchandising-unified.md, "Recommendation Engines"): the paragraph, New
// Engine and the table "All Engines": State · Engine Name · Page · Type · Last Update with a row's
// edit and delete. The engines are sample data (data.ts).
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
import { pageOf, typeOf, useStoreEngines, type Engine } from './data'

const { store, at, trail } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const state = useStoreEngines(store)
const listAt = at('recommendations/engines')
const editAt = (engine: Engine) => `${listAt}/${engine.id}/edit`

const headers = [
  { title: 'State', key: 'active', sortable: false },
  { title: 'Engine Name', key: 'name', sortable: false },
  { title: 'Page', key: 'page', sortable: false },
  { title: 'Type', key: 'type', sortable: false },
  { title: 'Last Update', key: 'updated', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

const doomed = ref<string | null>(null)
function remove() {
  state.rows = state.rows.filter((engine) => engine.id !== doomed.value)
  success('Recommendation successfully deleted')
  doomed.value = null
}
</script>

<template>
  <CurPage title="Recommendation Engines" :breadcrumb="trail('Recommendations', 'Recommendation Engines')">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="`${listAt}/create`">New Engine</v-btn>
    </template>

    <p class="text-body-2 text-medium-emphasis">
      Recommendations enables the utilization of enterprise-grade cross-sell and upsell capabilities. Our Artificial Intelligence algorithm will generate personalized recommendations such as 'You might also like', 'Frequently purchased together', and more. You can customize the look and feel of these widgets, and merchandise the displayed products as per your store's strategic goals.
    </p>

    <CurTable title="All Engines" :headers="headers" :items="state.rows" @click:row="(_: Event, { item }: { item: Engine }) => router.push(editAt(item))">
      <template #item.active="{ item }">
        <v-switch v-model="item.active" color="primary" hide-details inset density="compact" :aria-label="`${item.name} is on`" @click.stop @update:model-value="success('Recommendation successfully updated')" />
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link font-weight-medium" :to="editAt(item)" @click.stop>{{ item.name }}</router-link>
      </template>
      <template #item.page="{ item }"><v-chip size="small" variant="tonal">{{ pageOf(item.page) }}</v-chip></template>
      <template #item.type="{ item }">{{ typeOf(item.type) }}</template>
      <template #item.updated="{ item }">{{ liveDateTime(item.updated) }}</template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Engine actions" :itemLabel="item.name">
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
