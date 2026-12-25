<script setup lang="ts">
// Opening a link to an account you are not a user of: said plainly, with the way back to your own.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { useAccountsStore } from '@/stores/useAccounts'

const route = useRoute()
const router = useRouter()
const accounts = useAccountsStore()
const own = computed(() => accounts.activeAccount)
</script>

<template>
  <v-card variant="flat" border rounded="lg">
    <MpEmptyState
      icon="lock"
      :heading-level="1"
      :title="`You aren’t a user of account ${route.params.accountId}`"
      description="Ask someone in that account to add you, or go back to your own account."
      :action-label="`Go to ${own.name} (${own.id})`"
      @action="router.push({ name: 'Dashboard', params: { accountId: own.id } })"
    />
  </v-card>
</template>
