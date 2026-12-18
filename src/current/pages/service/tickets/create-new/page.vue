<script setup lang="ts">
// Service › New Ticket — live /service/:accountId/tickets/create-new: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import TicketCreate from '@/views/Service/TicketCreate.vue'
</script>

<template>
  <TicketCreate />
</template>
