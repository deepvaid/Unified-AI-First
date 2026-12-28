<script setup lang="ts">
// Dashboard › Retail (docs/current-app/specs/dashboard-retail.md), in the target look: the frame
// with the register count under the title and, in its filter row, the date button (a month calendar
// with Cancel and Apply) and the Location select; four stat cards from the demo business's in-store
// sales, and Quick actions.
import { computed, ref, watch } from 'vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import DashCard from './DashCard.vue'
import DashboardFrame from './DashboardFrame.vue'
import { LOCATIONS, REGISTER_COUNT, TODAY, dMonYyyy, retailDay } from './data'

const date = ref<Date>(TODAY)
const draft = ref<Date>(TODAY)
const dateOpen = ref(false)
watch(dateOpen, (open) => {
  if (open) draft.value = date.value
})
function apply() {
  date.value = draft.value
  dateOpen.value = false
}

const location = ref('all')
const LOCATION_ITEMS = [{ title: 'All Locations', value: 'all' }, ...LOCATIONS.map((l) => ({ title: l.name, value: l.id }))]
const locationTitle = computed(() => (location.value === 'all' ? 'All locations' : LOCATION_ITEMS.find((l) => l.value === location.value)?.title ?? ''))

const day = computed(() => retailDay(date.value, location.value))
const cards = computed(() => [
  { label: 'Sales today', period: 'All locations', icon: 'chart-column', color: 'success', value: day.value.sales, trend: `${day.value.salesCount} sales today` },
  { label: 'Transactions', period: 'Completed today', icon: 'receipt', color: 'info', value: String(day.value.transactions), trend: `${day.value.returns} returns` },
  { label: 'Average basket', period: 'Per sale', icon: 'shopping-basket', color: 'warning', value: day.value.basket, trend: `${day.value.refundPerBasket} avg refund per basket` },
  { label: 'Connected registers', period: 'Across all locations', icon: 'wifi', color: 'analytics', value: String(day.value.registers), trend: `${day.value.locations} linked locations` },
])
</script>

<template>
  <DashboardFrame :subtitle="`${REGISTER_COUNT} connected registers across all locations.`">
    <template #filters>
      <v-menu v-model="dateOpen" :close-on-content-click="false" location="bottom start">
        <template #activator="{ props: activator }">
          <v-btn v-bind="activator" variant="tonal" prepend-icon="calendar" :append-icon="dateOpen ? 'chevron-up' : 'chevron-down'">
            {{ dMonYyyy(date) }}
          </v-btn>
        </template>
        <v-date-picker v-model="draft" :max="TODAY" hide-header>
          <template #actions>
            <v-btn variant="text" @click="dateOpen = false">Cancel</v-btn>
            <v-btn variant="text" color="primary" @click="apply">Apply</v-btn>
          </template>
        </v-date-picker>
      </v-menu>
      <v-menu location="bottom start">
        <template #activator="{ props: activator }">
          <v-btn
            v-bind="activator"
            variant="tonal"
            prepend-icon="map-pin"
            append-icon="chevron-down"
            aria-haspopup="menu"
            :aria-label="`Location: ${locationTitle}`"
            class="dash-location-select"
          >
            {{ locationTitle }}
          </v-btn>
        </template>
        <v-list density="compact" role="menu" aria-label="Location">
          <MpMenuItem v-for="item in LOCATION_ITEMS" :key="item.value" :title="item.title" :active="item.value === location" color="primary" @click="location = item.value" />
        </v-list>
      </v-menu>
    </template>

    <v-row>
      <v-col v-for="card in cards" :key="card.label" cols="12" sm="6" lg="3">
        <MpKpiCard
          :label="card.label"
          :period="card.period"
          :icon="card.icon"
          :color="card.color"
          :value="card.value"
          :trend="card.trend"
        />
      </v-col>

      <v-col cols="12">
        <DashCard title="Quick actions" subtitle="Jump to common tasks">
          <v-row>
            <v-col cols="12" md="6">
              <MpOptionCard title="View transactions" description="Search and refund POS sales" icon="list" />
            </v-col>
            <v-col cols="12" md="6">
              <MpOptionCard title="Add register" description="Pair a new device to a store" icon="tablet" />
            </v-col>
          </v-row>
        </DashCard>
      </v-col>
    </v-row>
  </DashboardFrame>
</template>
