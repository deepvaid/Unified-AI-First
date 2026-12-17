<script setup lang="ts">
// Settings › Inboxes — live /service/:accountId/settings/inboxes: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import ServiceInboxesPage from '@/views/Settings/pages/service/ServiceInboxesPage.vue'
</script>

<template>
  <ServiceInboxesPage />
</template>
