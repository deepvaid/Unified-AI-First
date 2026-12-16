<script setup lang="ts">
// The ⓘ beside a field: live's tooltip (`text`, or the default slot for a longer one), or for an ⓘ
// whose text was not recorded, the icon alone. A row with a field hangs it past the column
// (`mp-form-grid__trailing cur-email-hang`).
defineProps<{ about: string; text?: string }>()
</script>

<template>
  <v-tooltip v-if="text || $slots.default" location="bottom" max-width="360">
    <template #activator="{ props: tip }">
      <v-btn v-bind="tip" icon="info" variant="text" size="small" :aria-label="`About ${about}`" />
    </template>
    <slot>{{ text }}</slot>
  </v-tooltip>
  <v-btn v-else icon="info" variant="text" size="small" :aria-label="`About ${about}`" />
</template>
