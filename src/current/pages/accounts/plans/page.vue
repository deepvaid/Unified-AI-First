<script setup lang="ts">
// Subscription plans, for an account someone signed up for: the target app's page, shown as it is, its
// links kept inside /current (kit/plgLinks.ts). The live account's own plans page was not captured.
import PlansView from '@/views/Plg/PlansView.vue'
import CurNotBuilt from '../../../kit/CurNotBuilt.vue'
import { useTrialAccount } from '../../../kit/trialAccount'

const { account } = useTrialAccount()
</script>

<template>
  <PlansView v-if="account" />
  <CurNotBuilt v-else />
</template>
