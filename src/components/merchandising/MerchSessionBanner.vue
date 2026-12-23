<script setup lang="ts">
// Above every Merchandising page of a store whose sessions are running out or used up.
import { computed } from 'vue'
import MpBanner from '@/components/MpBanner.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'

const { plan, plansLink, sessions } = useMerchPackage()
const amount = new Intl.NumberFormat('en-US')
const over = computed(() => sessions.value.state === 'over')
const message = computed(() => {
  const { used, allowed } = sessions.value
  if (!over.value) return `This store has used ${amount.format(used)} of its ${amount.format(allowed)} sessions.`
  return plan.value === 'trial'
    ? `This store has used the ${amount.format(allowed)} sessions in your free trial. Shoppers can still search and buy. Your rules, promo cards and recommendations are paused until you choose a package.`
    : `This store has used the ${amount.format(allowed)} sessions in its package this month.`
})
</script>

<template>
  <MpBanner v-if="sessions.state !== 'ok'" :tone="over && plan === 'trial' ? 'error' : 'warning'" :message="message">
    <template #actions>
      <v-btn size="small" color="primary" variant="flat" class="text-none" :to="plansLink">See packages</v-btn>
    </template>
  </MpBanner>
</template>
