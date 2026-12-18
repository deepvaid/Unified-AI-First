<script setup lang="ts">
// The default footer under every sample email: who it was sent to, the address tag, and the
// unsubscribe and spam links. The content page's preview and the editor's Footer tab show it.
import { FOOTER_ADDRESS, FOOTER_LINKS, FOOTER_SENT_TO } from './email'
</script>

<template>
  <div class="email-footer">
    <p>
      <template v-for="part in FOOTER_SENT_TO" :key="part.text">
        <strong v-if="part.strong">{{ part.text }}</strong>
        <template v-else>{{ part.text }}</template>
      </template>
    </p>
    <p>{{ FOOTER_ADDRESS }}</p>
    <p class="d-flex justify-center ga-3">
      <a v-for="link in FOOTER_LINKS" :key="link" class="mp-link" href="#" @click.prevent>{{ link }}</a>
    </p>
  </div>
</template>

<style scoped>
.email-footer {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  text-align: center;
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface);
}
</style>
