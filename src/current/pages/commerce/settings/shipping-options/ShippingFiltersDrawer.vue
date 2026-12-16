<script setup lang="ts">
// A Shipping Configuration tab's Filters drawer, as live (docs/current-app/specs/settings-shipping-settings.md
// › Filter): the tab's selects, then Cancel, Apply and Save (live's Save keeps a filter view; here it
// applies, as nothing is stored).
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import type { AppliedFilters, FilterField } from './data'

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ fields: FilterField[]; applied: AppliedFilters }>()
const emit = defineEmits<{ apply: [filters: AppliedFilters] }>()

const draft = ref<AppliedFilters>({})
watch(open, (isOpen) => {
  if (isOpen) draft.value = Object.fromEntries(props.fields.map((field) => [field.key, props.applied[field.key] ?? null]))
})

function apply() {
  emit('apply', { ...draft.value })
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-for="field in fields" :key="field.key" v-model="draft[field.key]" :items="field.items" :label="field.label" clearable />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
