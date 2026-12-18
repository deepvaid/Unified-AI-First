<script setup lang="ts">
// Settings › Agent Settings — live /service/:accountId/settings/agents: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import ServiceAgentsPage from '@/views/Settings/pages/service/ServiceAgentsPage.vue'
</script>

<template>
  <ServiceAgentsPage />
</template>
