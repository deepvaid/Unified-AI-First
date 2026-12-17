<script setup lang="ts">
// "Add filter +" and its Custom Views popover, as live: only "All", checked and disabled;
// "+ New" opens the Filters drawer.
import { ref } from 'vue'

const emit = defineEmits<{ new: [] }>()
const open = ref(false)
function startNew() {
  open.value = false
  emit('new')
}
</script>

<template>
  <v-menu v-model="open" location="bottom start" :close-on-content-click="false">
    <template #activator="{ props: menuProps }">
      <v-btn v-bind="menuProps" variant="text" append-icon="plus" height="48" rounded="0" class="cur-add-filter">Add filter</v-btn>
    </template>
    <v-card width="400" class="mp-card-inset">
      <div class="d-flex align-start ga-2">
        <div class="flex-grow-1">
          <h2 class="text-h6">Custom Views</h2>
          <p class="text-body-2 text-medium-emphasis">Customise your view by selecting the sections you need</p>
        </div>
        <v-btn icon="x" variant="text" size="small" aria-label="Close" @click="open = false" />
      </div>
      <div class="py-2">
        <v-checkbox :model-value="true" label="All" disabled hide-details density="compact" />
      </div>
      <div class="d-flex ga-2">
        <v-btn color="primary" variant="flat" @click="open = false">Apply</v-btn>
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
