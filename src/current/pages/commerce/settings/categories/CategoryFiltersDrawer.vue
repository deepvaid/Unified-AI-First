<script setup lang="ts">
// The Filters drawer, as live (docs/current-app/specs/settings-product-categories.md › Filter):
// Status, Visibility and Parent Category; Cancel and Apply.
import { ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import { PARENT_OPTIONS, STATUS_OPTIONS, VISIBILITY_OPTIONS } from './data'

export interface CategoryFilters {
  status: string | null
  visibility: string | null
  parent: string | null
}

const open = defineModel<boolean>({ required: true })
const props = defineProps<{ applied: CategoryFilters }>()
const emit = defineEmits<{ apply: [filters: CategoryFilters] }>()

const draft = ref<CategoryFilters>({ ...props.applied })
// Opening shows what is applied; Cancel leaves it as it was.
watch(open, (isOpen) => {
  if (isOpen) draft.value = { ...props.applied }
})

function apply() {
  emit('apply', { ...draft.value })
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Filters" size="sm">
    <MpFormGrid>
      <v-select v-model="draft.status" :items="STATUS_OPTIONS" label="Status" clearable />
      <v-select v-model="draft.visibility" :items="VISIBILITY_OPTIONS" label="Visibility" clearable />
      <v-select v-model="draft.parent" :items="PARENT_OPTIONS" label="Parent Category" clearable />
    </MpFormGrid>
    <template #footer>
      <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
    </template>
  </MpDrawerWrapper>
</template>
