<script setup lang="ts">
// The Calendar widget: a month with Today, and the chosen day's campaigns beside it.
import { computed, ref } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import { TODAY, campaignsOn, daysAgoOf, longDay } from './data'

const picked = ref<Date>(TODAY)
const month = ref(TODAY.getMonth())
const year = ref(TODAY.getFullYear())

function today() {
  picked.value = TODAY
  month.value = TODAY.getMonth()
  year.value = TODAY.getFullYear()
}

const campaigns = computed(() => campaignsOn(daysAgoOf(picked.value)))
</script>

<template>
  <v-row>
    <v-col cols="12" md="7" class="d-flex flex-column">
      <div class="d-flex justify-end">
        <v-btn variant="outlined" @click="today">Today</v-btn>
      </div>
      <v-date-picker
        v-model="picked"
        v-model:month="month"
        v-model:year="year"
        hide-header
        show-adjacent-months
        width="100%"
      />
    </v-col>
    <v-col cols="12" md="5" class="border-s">
      <h3 class="mp-section-title">{{ longDay(picked) }}</h3>
      <MpListRow variant="divided" :title="`${campaigns} Campaigns`">
        <template #lead><v-icon size="16" class="text-medium-emphasis" aria-hidden="true">dot</v-icon></template>
      </MpListRow>
    </v-col>
  </v-row>
</template>
