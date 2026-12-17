<script setup lang="ts">
// Settings › Inboxes › new inbox — live /service/:accountId/settings/inboxes/create: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import ServiceInboxCreatePage from '@/views/Settings/pages/service/ServiceInboxCreatePage.vue'
</script>

<template>
  <ServiceInboxCreatePage />
</template>
