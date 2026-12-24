<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useRetailStore } from '@/stores/useRetail'
import { useCommerceStore } from '@/stores/useCommerce'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import StoreDay from '@/components/retail/StoreDay.vue'

const route = useRoute()
const store = useRetailStore()
const commerce = useCommerceStore()
const accountId = computed(() => route.params.accountId as string)
const to = (name: string) => ({ name, params: { accountId: accountId.value } })

/* ── Setup, until it is done ──────────────────────────────────── */
// Read from the account where it can be: a store with sales has run its test sale.
const setup = computed(() => {
  const steps = [
    { title: 'Pair your first register', done: store.registerList.length > 0, page: 'RetailRegisters' },
    { title: 'Add someone who works the register', done: store.staffList.length > 0, page: 'RetailStaff' },
    { title: 'Choose a receipt template', done: Object.keys(store.receiptAssignments).length > 0, page: 'RetailReceipts' },
    { title: 'Pair a payment terminal', done: store.registerList.some((r) => r.pairedTerminal), page: 'RetailPayments' },
    { title: 'Ring up a test sale', done: commerce.posOrders.length > 0, page: 'RetailPosPreview' },
  ]
  return { done: steps.filter((step) => step.done).length, total: steps.length, next: steps.find((step) => !step.done) }
})
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <!-- The rail owns location scope; the header restates it. -->
    <MpPageHeader title="Retail" :subtitle="store.isAllLocations ? `All ${store.storeLocations.length} stores` : store.activeLocation.name">
      <template #actions>
        <v-btn variant="outlined" prepend-icon="bar-chart-3" :to="`/accounts/${accountId}/dashboard/${accountId}-retail`">Retail dashboard</v-btn>
        <v-btn variant="flat" color="primary" prepend-icon="tablet-smartphone" :to="to('RetailPosPreview')">Launch POS</v-btn>
      </template>
    </MpPageHeader>

    <MpProgressCard
      v-if="setup.next"
      title="Finish setting up your registers"
      :caption="`Next: ${setup.next.title}`"
      :done="setup.done"
      :total="setup.total"
      action-label="Do this step"
      :to="to(setup.next.page)"
    />

    <StoreDay :location-ids="store.scopedLocationIds" @pick="store.setActiveLocation" />
  </div>
</template>
