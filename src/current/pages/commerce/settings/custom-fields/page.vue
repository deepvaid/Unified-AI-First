<script setup lang="ts">
// Custom Fields — live /commerce/:accountId/settings/custom-fields (docs/current-app/specs/settings-custom-fields.md).
// The level select, in the table card's toolbar, filters the table (a "Filter by:" chip says which); New
// Custom Field opens its own page.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import CurFilterSelect from '../../../../kit/CurFilterSelect.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'

interface Row { id: number; name: string; level: string; type: string; status: string; updatedAt: string }

const route = useRoute()
const accountId = String(route.params.accountId)
const LEVELS: string[] = ['Product', 'Variants', 'Collections', 'Categories', 'Orders']
const level = ref<string | null>('Product')
const rows = ref<Row[]>([])
const shown = computed(() => rows.value.filter((r) => !level.value || r.level === level.value))
const recordsLabel = computed(() => `${shown.value.length} ${shown.value.length === 1 ? 'record' : 'records'}`)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Level', key: 'level', sortable: false, align: 'center' as const },
  { title: 'Type', key: 'type', sortable: false, align: 'center' as const },
  { title: 'Status', key: 'status', sortable: false, align: 'center' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false, align: 'center' as const },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
</script>

<template>
  <CurPage title="Custom Fields" eyebrow="Settings · Custom Fields" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template #actions>
      <v-btn color="primary" variant="flat" :to="cur(`/commerce/${accountId}/settings/custom-fields/new`)">New Custom Field</v-btn>
    </template>

    <CurTable :headers="headers" :items="shown" title="All custom fields" :meta="recordsLabel" empty-text="No records found">
      <template #actions>
        <CurFilterSelect v-model="level" :items="LEVELS" label="Level" />
      </template>
      <template v-if="level" #filters>
        <div class="d-flex align-center flex-wrap ga-2">
          <span class="text-body-2 text-medium-emphasis">Filter by:</span>
          <v-chip color="primary" variant="tonal" size="small" closable @click:close="level = null">Field type: {{ level }}</v-chip>
          <button type="button" class="mp-link text-body-2" @click="level = null">Clear</button>
        </div>
      </template>
    </CurTable>
  </CurPage>
</template>
