<script setup lang="ts">
// Live's ⓘ after a title or in a field: its sentence on hover and on focus.
defineProps<{
  text: string
  /** What the sentence is about, for the button's name ("About Visits"). */
  about: string
}>()
</script>

<template>
  <v-tooltip :text="text" location="top" max-width="320">
    <template #activator="{ props: on }">
      <v-btn v-bind="on" icon="info" variant="text" size="small" class="text-medium-emphasis" :aria-label="`About ${about}`" />
    </template>
  </v-tooltip>
</template>
