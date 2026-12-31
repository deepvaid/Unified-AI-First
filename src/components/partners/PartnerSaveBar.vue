<script setup lang="ts">
// Save and Discard for a long form, at the foot of the window while something is not saved: they never scroll away.
defineProps<{
  /** What saving does, in a few words. */
  note: string
}>()
defineEmits<{ save: []; discard: [] }>()
</script>

<template>
  <div class="partner-save" role="region" aria-label="Changes not saved">
    <span class="partner-save__note">{{ note }}</span>
    <v-btn variant="text" class="text-none" @click="$emit('discard')">Discard</v-btn>
    <v-btn color="primary" variant="flat" class="text-none" @click="$emit('save')">Save changes</v-btn>
  </div>
</template>

<style scoped>
.partner-save {
  position: sticky;
  bottom: var(--mp-space-16);
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--mp-space-8);
  padding: var(--mp-space-12) var(--mp-component-card-padding);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
}

/* A field reached with Tab stops above the bar, not behind it. */
:global(html:has(.partner-save)) {
  scroll-padding-bottom: calc(var(--mp-space-80) + var(--mp-space-24));
}

.partner-save__note {
  flex: 1 1 200px;
  font-size: var(--mp-fontSize-14);
}
</style>
