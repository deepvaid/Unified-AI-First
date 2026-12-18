<script setup lang="ts">
// The Message box both drawers share: a textarea, its Click Tracking toggle, emoji and Keywords
// buttons, and the "1 SMS" / "0/160" count under it.
const message = defineModel<string>({ default: '' })
const tracking = defineModel<boolean>('tracking', { default: true })
</script>

<template>
  <div class="d-flex flex-column ga-2">
    <v-textarea v-model="message" label="Message *" rows="5" />
    <div class="d-flex align-center ga-2">
      <v-switch v-model="tracking" label="Click Tracking" hide-details />
      <v-spacer />
      <v-btn icon="smile" variant="text" aria-label="Emoji" />
      <v-btn variant="text" prepend-icon="briefcase">Keywords</v-btn>
    </div>
    <div class="d-flex align-center justify-end ga-1 text-medium-emphasis">
      <span>1 SMS</span>
      <v-icon icon="info" size="small" aria-label="SMS segments" />
      <span>{{ message.length }}/160</span>
    </div>
  </div>
</template>
