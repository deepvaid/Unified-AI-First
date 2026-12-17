<script setup lang="ts">
// Settings › Reply Templates — live /service/:accountId/settings/reply-templates: the target app's screen, shown in the replica at the product owner's ask
// (17 Dec 2026: Service and ticketing are the target's). Its links stay inside /current
// (kit/serviceLinks.ts, provided by shell/CurrentLayout.vue).
import ServiceReplyTemplatesPage from '@/views/Settings/pages/service/ServiceReplyTemplatesPage.vue'
</script>

<template>
  <ServiceReplyTemplatesPage />
</template>
