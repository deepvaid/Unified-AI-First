<script setup lang="ts">
// One setting of the editor's side panel: its name, which wraps when long ("Content area
// background color" in a 360px panel), and its control at the end of the row.
import MpListRow from '@/components/MpListRow.vue'

defineProps<{ label: string }>()
</script>

<template>
  <MpListRow variant="divided">
    <span class="setting-row__label">{{ label }}</span>
    <template #trailing><slot /></template>
  </MpListRow>
</template>

<style scoped>
.setting-row__label {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  line-height: var(--mp-lineHeight-snug);
  color: var(--text-primary);
}
</style>
