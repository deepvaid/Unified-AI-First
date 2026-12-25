<script setup lang="ts">
// How many of a thing a trial store has used, and what to do once it has them all. A store on a
// package has no number on them, so it shows nothing.
import { computed } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { TRIAL_LIMITS, type MerchLimit } from '@/plg/merchandising'

const props = withDefaults(defineProps<{
  limit: MerchLimit
  /** How a merchant makes room without upgrading. */
  makeRoom?: string
}>(), { makeRoom: 'Delete one to make room' })

const { limitFor, plansFor } = useMerchPackage()
const state = computed(() => limitFor(props.limit))
const things = computed(() => (state.value.max === 1 ? TRIAL_LIMITS[props.limit].one : TRIAL_LIMITS[props.limit].many))
</script>

<template>
  <MpAlert v-if="state.reached" tone="warning">
    {{ state.max === 1 ? `You have used the one ${things} in your free trial.` : `You have used all ${state.max} ${things} in your free trial.` }}
    {{ makeRoom }}, or choose a package to add more.
    <template #actions>
      <v-btn variant="text" size="small" class="text-none" :to="plansFor(TRIAL_LIMITS[limit].feature)">See packages</v-btn>
    </template>
  </MpAlert>
  <p v-else-if="state.max !== -1" class="text-body-2 text-medium-emphasis">
    {{ state.used }} of {{ state.max }} {{ things }} used in your free trial
  </p>
</template>
