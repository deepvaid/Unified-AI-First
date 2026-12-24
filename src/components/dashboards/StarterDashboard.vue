<script setup lang="ts">
// The dashboard of an account someone signed up for: how far its setup is, and what it has so far.
// The charts come with sales; until then they would be the demo company's.
import { computed } from 'vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { usePlgLinks } from '@/composables/usePlgLinks'
import { useOnboardingStore } from '@/stores/useOnboarding'

const props = defineProps<{ accountId: string }>()

const onboarding = useOnboardingStore()
const links = usePlgLinks()
const { products, orders, contacts } = useAccountRecords(() => props.accountId)
const sales = computed(() => orders.value.reduce((sum, order) => sum + Number.parseFloat(order.total), 0))
const kpis = computed(() => [
  { label: 'Products', value: products.value.length, icon: 'package', color: 'primary' },
  { label: 'Orders', value: orders.value.length, icon: 'shopping-cart', color: 'commerce' },
  { label: 'Sales', value: sales.value.toLocaleString('en-US', { style: 'currency', currency: 'USD' }), icon: 'banknote', color: 'success' },
  { label: 'Contacts', value: contacts.value.length, icon: 'users', color: 'analytics' },
])
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Dashboard" subtitle="Charts and reports appear here as your store sells." />
    <MpProgressCard
      v-if="onboarding.totalCount && !onboarding.allResolved"
      :done="onboarding.doneCount"
      :total="onboarding.totalCount"
      caption="Finish setting up to start selling."
      action-label="Open Get started"
      :to="links.getStarted(accountId)"
    />
    <v-row dense>
      <v-col v-for="kpi in kpis" :key="kpi.label" cols="12" sm="6" lg="3">
        <MpKpiCard :label="kpi.label" :value="kpi.value" :icon="kpi.icon" :color="kpi.color" />
      </v-col>
    </v-row>
  </div>
</template>
