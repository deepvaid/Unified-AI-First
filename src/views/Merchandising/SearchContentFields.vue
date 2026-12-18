<script setup lang="ts">
import { ref } from 'vue'
import { CONTENT_FLAGS, allHaveFlag, setFlag, type ContentField, type ContentFlag } from '@/merchandising/contentSearch'

// A content's field configuration: one row per field, a switch per flag. Selecting rows shows
// one switch per flag that sets it on every selected field (the Figma's "3 selected" row).
const fields = defineModel<ContentField[]>({ required: true })
const selected = ref<string[]>([])

const headers = [
  { title: 'Name', key: 'name', sortable: true },
  ...CONTENT_FLAGS.map(({ key, label }) => ({ title: label, key, sortable: false, align: 'center' as const })),
]

function set(names: string[], flag: ContentFlag, value: boolean | null) {
  fields.value = setFlag(fields.value, names, flag, !!value)
}
</script>

<template>
  <v-card flat border rounded="lg" class="overflow-hidden">
    <div v-if="selected.length > 0" role="group" aria-label="Change the selected fields" class="d-flex flex-wrap align-center ga-4 px-4 py-2">
      <span class="text-body-2 font-weight-medium text-primary">{{ selected.length }} selected</span>
      <!-- A row of switches: `hide-details` is deliberate so the row stays one line tall. -->
      <v-switch
        v-for="flag in CONTENT_FLAGS"
        :key="flag.key"
        :model-value="allHaveFlag(fields, selected, flag.key)"
        :label="flag.label"
        density="compact"
        hide-details
        @update:model-value="set(selected, flag.key, $event)"
      />
    </div>
    <v-divider v-if="selected.length > 0" />

    <v-data-table
      v-model="selected"
      :headers="headers"
      :items="fields"
      item-value="name"
      show-select
      density="comfortable"
      :items-per-page="-1"
      hide-default-footer
      class="content-fields"
    >
      <!-- Labelled select boxes (WCAG W-04). aria-checked is dropped: Vuetify's "mixed" is invalid on a native checkbox. -->
      <template #header.data-table-select="{ allSelected, selectAll, someSelected }">
        <v-checkbox-btn
          :model-value="allSelected"
          :indeterminate="someSelected && !allSelected"
          :aria-checked="undefined"
          aria-label="Select all fields"
          @update:model-value="selectAll(!allSelected)"
        />
      </template>
      <template #item.data-table-select="{ internalItem, isSelected, toggleSelect }">
        <v-checkbox-btn
          :model-value="isSelected(internalItem)"
          :aria-label="`Select field ${internalItem.raw.name}`"
          @update:model-value="toggleSelect(internalItem)"
        />
      </template>

      <template #item.name="{ item }">
        <code class="text-body-2">{{ item.name }}</code>
      </template>

      <!-- Table-cell switches: `hide-details` is deliberate, a cell has no message to show. -->
      <template v-for="flag in CONTENT_FLAGS" :key="flag.key" #[`item.${flag.key}`]="{ item }">
        <v-switch
          :model-value="item[flag.key]"
          :aria-label="`${flag.label}: ${item.name}`"
          class="d-inline-flex"
          density="compact"
          hide-details
          @update:model-value="set([item.name], flag.key, $event)"
        />
      </template>
    </v-data-table>
  </v-card>
</template>

<style scoped>
/* Six columns in a drawer: the cells take the compact inset, so the four switch columns fit. */
.content-fields :deep(:is(th, td)) {
  padding-inline: var(--mp-component-table-cellPaddingInlineCompact) !important;
}
</style>
