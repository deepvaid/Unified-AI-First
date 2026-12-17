<script setup lang="ts">
// The editor's Custom Row Categories tab: a name and Create (off until a name is typed) beside the
// table of categories, empty on the account. Create adds the category to the table for this visit.
import { computed, ref } from 'vue'
import CurTable from '../../../../../kit/CurTable.vue'
import { SAMPLE_TODAY, liveDateTime } from '../../../../../kit/seed'

interface Category { id: number; name: string; createdAt: string }

const name = ref('')
const rows = ref<Category[]>([])
const selected = ref<number[]>([])
const canCreate = computed(() => name.value.trim().length > 0)

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Created At', key: 'createdAt', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function create() {
  rows.value = [...rows.value, { id: rows.value.length + 1, name: name.value.trim(), createdAt: liveDateTime(SAMPLE_TODAY) }]
  name.value = ''
}
function remove(row: Category) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
</script>

<template>
  <v-row>
    <v-col cols="12" md="3">
      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <h2 class="mp-section-title">Custom Row Categories</h2>
        <v-text-field v-model="name" label="Row Category Name *" />
        <div>
          <v-btn color="primary" variant="flat" :disabled="!canCreate" @click="create">Create</v-btn>
        </div>
      </v-card>
    </v-col>
    <v-col cols="12" md="9">
      <CurTable v-model="selected" :headers="headers" :items="rows" show-select>
        <template #item.actions="{ item }">
          <v-btn icon="trash-2" size="small" variant="text" :aria-label="`Delete ${item.name}`" @click="remove(item)" />
        </template>
      </CurTable>
    </v-col>
  </v-row>
</template>
