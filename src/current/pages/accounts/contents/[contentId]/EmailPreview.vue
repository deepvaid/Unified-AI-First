<script setup lang="ts">
// The sample email as a preview renders it: the blue header with the title and its line, the
// closing line, a rule, then the footer. The Liquid blocks render to nothing, as live's preview.
import EmailFooter from './EmailFooter.vue'
import { EMAIL_CLOSING, EMAIL_INTRO, EMAIL_TITLE } from './email'
</script>

<template>
  <div class="email-preview">
    <div class="email-preview__body">
      <div class="email-preview__hero">
        <p class="email-preview__title">{{ EMAIL_TITLE }}</p>
        <p>{{ EMAIL_INTRO }}</p>
      </div>
      <p class="email-preview__closing">{{ EMAIL_CLOSING }}</p>
    </div>
    <v-divider />
    <EmailFooter />
  </div>
</template>

<style scoped>
.email-preview {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

.email-preview__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  width: 100%;
  max-width: calc(var(--mp-space-80) * 7.5);
  margin-inline: auto;
}

.email-preview__hero {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  padding: var(--mp-space-24) var(--mp-space-20);
  text-align: center;
  font-size: var(--mp-fontSize-13);
  background: var(--tag-sky-container);
  color: var(--tag-sky-on-container);
}

.email-preview__title {
  font-size: var(--mp-fontSize-28);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.2;
}

.email-preview__closing {
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface);
}
</style>
