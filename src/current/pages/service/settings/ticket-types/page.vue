<script setup lang="ts">
// Settings › Ticket Types — live /service/:accountId/settings/ticket-types: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import ServiceTicketTypesPage from '@/views/Settings/pages/service/ServiceTicketTypesPage.vue'
</script>

<template>
  <ServiceTicketTypesPage />
</template>
