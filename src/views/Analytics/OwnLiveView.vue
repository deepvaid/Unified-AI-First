<script setup lang="ts">
// Live View in an account someone signed up for: what it sold today, from its own orders. Visits to its
// stores are not counted in this prototype, so there are no visitors, carts or map to show.
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'
import { localDateKey } from '@/utils/localDate'

const route = useRoute()
const accountId = computed(() => route.params.accountId as string)
const { orders } = useAccountRecords(accountId)

const RECENT = 10
const placed = computed(() => orders.value.filter((order) => order.date === localDateKey(new Date())).sort((a, b) => b.id - a.id))
const sales = computed(() => placed.value.reduce((sum, order) => sum + parseFloat(order.total), 0))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Live View" subtitle="What your stores sell today, as it happens" />

    <v-card v-if="!placed.length" flat border rounded="lg">
      <MpEmptyState
        emphasis="prominent"
        illustration="empty-reports"
        title="Nothing sold yet today"
        description="Orders show here the moment they are placed in one of your stores."
        action-label="Go to sales channels"
        @action="$router.push({ name: 'SalesChannels', params: { accountId } })"
      />
    </v-card>

    <template v-else>
      <v-row dense>
        <v-col cols="12" sm="6"><MpKpiCard label="Sales today" :value="formatCurrency(sales)" icon="receipt" color="success" /></v-col>
        <v-col cols="12" sm="6"><MpKpiCard label="Orders today" :value="placed.length.toLocaleString('en-US')" icon="package" color="secondary" /></v-col>
      </v-row>
      <v-card flat border rounded="lg" class="mp-card-inset">
        <MpSectionHeader title="Latest orders" />
        <MpListRow
          v-for="order in placed.slice(0, RECENT)"
          :key="order.id"
          variant="divided"
          :title="order.orderNumber"
          :subtitle="order.customer.name"
          :meta="formatCurrencyCents(parseFloat(order.total))"
          :to="{ name: 'OrderDetail', params: { accountId, orderId: String(order.id) } }"
        />
      </v-card>
    </template>
  </div>
</template>
