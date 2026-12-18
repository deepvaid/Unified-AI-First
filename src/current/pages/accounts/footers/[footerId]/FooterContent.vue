<script setup lang="ts">
// The default footer as it renders: a thin rule over who the email was sent to, the address tag,
// and the 1-Click Unsubscribe and Report Spam links. The details page's preview and the editor's
// canvas show it.
import EmailFooter from '../../contents/[contentId]/EmailFooter.vue'
</script>

<template>
  <div class="footer-content">
    <v-divider class="border-opacity-100" />
    <EmailFooter />
  </div>
</template>

<style scoped>
.footer-content {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
}
</style>
