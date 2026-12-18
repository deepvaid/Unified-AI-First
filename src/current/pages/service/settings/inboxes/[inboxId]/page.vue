<script setup lang="ts">
// Settings › an inbox — /service/:accountId/settings/inboxes/:inboxId: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import ServiceInboxPage from '@/views/Settings/pages/service/ServiceInboxPage.vue'
</script>

<template>
  <ServiceInboxPage />
</template>
