<script setup lang="ts">
// Service › a ticket on its own page — /service/:accountId/tickets/:id: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import TicketDetail from '@/views/Service/TicketDetail.vue'
</script>

<template>
  <TicketDetail />
</template>
