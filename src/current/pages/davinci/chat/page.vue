<script setup lang="ts">
import { inject } from 'vue'
import { CURRENT_ACCOUNT } from '../../../shell/currentAccount'
import ChatPanel from './ChatPanel.vue'

const accountId = inject(CURRENT_ACCOUNT)!
</script>

<template>
  <h1 class="d-sr-only">Ask DaVinci</h1>
  <ChatPanel :key="accountId" :account-id="accountId" />
</template>
