<script setup lang="ts">
// The row above a Shipping Configuration table: the one saved view "All" and "Add filter +", drawn as
// one more tab of the row, as Products' is. The capture did not open Add filter; it opens the tab's
// Filters drawer (Shipping Methods has no Filter button, yet the spec lists its filters).
import MpFilterTabs from '@/components/MpFilterTabs.vue'

const emit = defineEmits<{ add: [] }>()
const VIEWS = [{ key: 'all', label: 'All' }]
</script>

<template>
  <div class="cur-views d-flex align-center ga-2">
    <MpFilterTabs model-value="all" :tabs="VIEWS" aria-label="Views" />
    <v-btn variant="text" append-icon="plus" height="48" rounded="0" class="cur-add-filter" @click="emit('add')">Add filter</v-btn>
  </div>
</template>

<style scoped>
/* The tabs' own space below goes, as in CurPage's tab row, so the row centres on one line. */
.cur-views :deep(.mp-filter-tabs) {
  margin-bottom: 0 !important;
}

/* Drawn as one more tab of the row it ends: the tabs' height, type and quiet ink. */
.cur-add-filter {
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: 0;
  color: var(--text-secondary);
}
</style>
