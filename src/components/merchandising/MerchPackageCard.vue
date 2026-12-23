<script setup lang="ts">
// The package a store's Merchandising runs on and the sessions it has used, on the store's Overview.
import MpUsageMeter from '@/components/MpUsageMeter.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { usePlgStore } from '@/stores/usePlg'

const plg = usePlgStore()
const { plan, planName, plansLink, sessions } = useMerchPackage()
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset merch-package">
    <div class="merch-package__copy">
      <div class="text-caption text-medium-emphasis">Merchandising package</div>
      <div class="text-body-1 font-weight-bold">{{ planName }}</div>
      <div class="text-body-2 text-medium-emphasis">
        {{ plan === 'trial' ? `${plg.daysLeft} ${plg.daysLeft === 1 ? 'day' : 'days'} left` : plan === 'basic' ? 'Included with this store' : 'For this store' }}
      </div>
    </div>
    <MpUsageMeter
      class="merch-package__meter"
      :label="plan === 'trial' ? 'Sessions in your trial' : 'Sessions this month'"
      :used="sessions.used"
      :limit="sessions.allowed"
      hint="A session is one shopper’s visit to the store."
    />
    <v-btn variant="outlined" color="primary" class="text-none" :to="plansLink">See packages</v-btn>
  </v-card>
</template>

<style scoped>
.merch-package {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-component-card-gap) var(--mp-space-32);
}

.merch-package__copy {
  flex: 0 1 auto;
}

.merch-package__meter {
  flex: 1 1 var(--mp-component-toolbar-searchMinWidth);
}
</style>
