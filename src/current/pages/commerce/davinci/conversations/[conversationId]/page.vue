<script setup lang="ts">
// DaVinci AI › Conversations with one open — live /commerce/:accountId/davinci/conversations/:id
// (docs/current-app/specs/davinci-conversations.md, screenshot --detail).
import { useRoute } from 'vue-router'
import ConversationsChat from '../../ConversationsChat.vue'

const route = useRoute()
</script>

<template>
  <ConversationsChat :conversation-id="String(route.params.conversationId)" />
</template>
