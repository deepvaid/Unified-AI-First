<script setup lang="ts">
// A colour setting of the editor's panels: a swatch of the colour beside its value ("#ffffff",
// "transparent"). The design system has no colour field, so it is a text field with the swatch
// inside; no picker opens (live's picker was not captured).
defineProps<{
  ariaLabel: string
  value: string
  /** A theme colour for the swatch; none for transparent. */
  swatch?: string
}>()
</script>

<template>
  <!-- A panel setting: its label is the row's, so the field has none and no message line. -->
  <v-text-field :model-value="value" :aria-label="ariaLabel" readonly hide-details class="color-field">
    <template #prepend-inner>
      <v-sheet :color="swatch" border rounded class="color-field__swatch" />
    </template>
  </v-text-field>
</template>

<style scoped>
.color-field {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) + var(--mp-space-48));
}

/* The value in the panel's small type, so "transparent" fits beside its swatch. */
.color-field :deep(input) {
  font-size: var(--mp-fontSize-12);
}

.color-field__swatch {
  width: var(--mp-space-20);
  height: var(--mp-space-20);
}
</style>
