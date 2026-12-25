<script setup lang="ts">
// What the end of a free trial means, for an account someone signed up for: the target app's page. The
// live account has no trial.
import TrialEndedView from '@/views/Plg/TrialEndedView.vue'
import CurNotBuilt from '../../../kit/CurNotBuilt.vue'
import { useTrialAccount } from '../../../kit/trialAccount'

const { account } = useTrialAccount()
</script>

<template>
  <TrialEndedView v-if="account" />
  <CurNotBuilt v-else />
</template>
