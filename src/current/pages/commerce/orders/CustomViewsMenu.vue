<script setup lang="ts">
// "Add filter +" and its Custom Views popover, as live: which saved views show as tabs; "+ New"
// opens the Filters drawer to make one.
import { ref } from 'vue'
import { VIEWS } from './data'

const shown = defineModel<string[]>({ required: true })
const emit = defineEmits<{ new: [] }>()

const open = ref(false)
const draft = ref<string[]>([])
function onOpen(value: boolean) {
  if (value) draft.value = [...shown.value]
}
function apply() {
  shown.value = VIEWS.map((view) => view.key).filter((key) => key === 'all' || draft.value.includes(key))
  open.value = false
}
function startNew() {
  open.value = false
  emit('new')
}
</script>

<template>
  <v-menu v-model="open" location="bottom start" :close-on-content-click="false" @update:model-value="onOpen">
    <template #activator="{ props: menuProps }">
      <v-btn v-bind="menuProps" variant="text" append-icon="plus" height="48" rounded="0" class="cur-add-filter">Add filter</v-btn>
    </template>
    <v-card width="400" class="mp-card-inset">
      <div class="d-flex align-start ga-2">
        <div class="flex-grow-1">
          <h2 class="text-h6">Custom Views</h2>
          <p class="text-body-2 text-medium-emphasis">Customise your view by selecting the sections you need most.</p>
        </div>
        <v-btn icon="x" variant="text" size="small" aria-label="Close" @click="open = false" />
      </div>
      <div class="py-2">
        <template v-for="view in VIEWS" :key="view.key">
          <v-checkbox v-if="view.key === 'all'" :model-value="true" :label="view.label" disabled hide-details density="compact" />
          <v-checkbox v-else v-model="draft" :value="view.key" :label="view.label" hide-details density="compact" />
        </template>
      </div>
      <div class="d-flex ga-2">
        <v-btn color="primary" variant="flat" @click="apply">Apply</v-btn>
        <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
        <v-btn variant="outlined" prepend-icon="plus" @click="startNew">New</v-btn>
      </div>
    </v-card>
  </v-menu>
</template>

<style scoped>
/* Drawn as one more tab of the row it ends: the tabs' height, type and quiet ink. */
.cur-add-filter {
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: 0;
  color: var(--text-secondary);
}
</style>
