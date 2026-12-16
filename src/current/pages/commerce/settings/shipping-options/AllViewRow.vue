<script setup lang="ts">
// The row above a Shipping Configuration table: the one saved view "All" and "Add filter +". The
// capture did not open Add filter; it opens the tab's Filters drawer (Shipping Methods has no Filter
// button, yet the spec lists its filters).
import MpFilterTabs from '@/components/MpFilterTabs.vue'

const emit = defineEmits<{ add: [] }>()
const VIEWS = [{ key: 'all', label: 'All' }]
</script>

<template>
  <div class="d-flex align-center ga-2">
    <MpFilterTabs model-value="all" :tabs="VIEWS" aria-label="Views" />
    <v-btn variant="text" append-icon="plus" @click="emit('add')">Add filter</v-btn>
  </div>
</template>
