<script setup lang="ts">
// The Calendar widget: a month with Today, a dot on each day with a campaign, and the chosen day's
// campaigns beside it (sent before today, scheduled from today on), each with its time and figures.
// A day without one offers the last and the next campaign day.
import { computed, ref } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { TODAY, calendarCampaigns, campaignsOn, dateAgo, daysAgoOf, longDay } from './data'

const picked = ref<Date>(TODAY)
const month = ref(TODAY.getMonth())
const year = ref(TODAY.getFullYear())

function show(date: Date) {
  picked.value = date
  month.value = date.getMonth()
  year.value = date.getFullYear()
}

/** A dot under each day a campaign goes out; the picker hands over "2026-12-14". */
const hasCampaign = (iso: unknown) => typeof iso === 'string' && campaignsOn(daysAgoOf(new Date(`${iso}T00:00:00`))) > 0

const pickedAgo = computed(() => daysAgoOf(picked.value))
const campaigns = computed(() => calendarCampaigns(pickedAgo.value))

/** The nearest campaign day before and after the chosen one (campaigns go out twice a week). */
function nearest(step: 1 | -1) {
  for (let d = pickedAgo.value + step, i = 0; i < 14; d += step, i++) {
    const found = calendarCampaigns(d)[0]
    if (found) return { date: dateAgo(d), name: found.name }
  }
  return null
}
const around = computed(() => [
  { label: 'Last campaign', at: nearest(1) },
  { label: 'Next campaign', at: nearest(-1) },
])
</script>

<template>
  <v-row>
    <v-col cols="12" md="7" class="d-flex flex-column">
      <div class="d-flex justify-end">
        <v-btn variant="outlined" @click="show(TODAY)">Today</v-btn>
      </div>
      <v-date-picker
        :model-value="picked"
        v-model:month="month"
        v-model:year="year"
        :events="hasCampaign"
        event-color="primary"
        hide-header
        show-adjacent-months
        width="100%"
        class="dash-calendar"
        @update:model-value="show"
      />
    </v-col>
    <v-col cols="12" md="5" class="border-s">
      <h3 class="mp-section-title">{{ longDay(picked) }}</h3>
      <p class="text-body-2 text-medium-emphasis mb-2">{{ campaigns.length }} {{ campaigns.length === 1 ? 'Campaign' : 'Campaigns' }}</p>
      <div v-if="campaigns.length" role="list" :aria-label="`Campaigns on ${longDay(picked)}`">
        <MpListRow
          v-for="campaign in campaigns"
          :key="campaign.name"
          role="listitem"
          variant="divided"
          :title="campaign.name"
          :subtitle="`${campaign.time} · ${campaign.detail}`"
        >
          <template #trailing>
            <MpStatusChip :status="campaign.status" type="campaign" size="sm" />
          </template>
        </MpListRow>
      </div>
      <template v-else>
        <p class="text-body-2 text-medium-emphasis mb-2">No campaigns on this day. A dot marks the days with one.</p>
        <template v-for="item in around" :key="item.label">
          <MpListRow v-if="item.at" variant="divided" clickable :title="item.at.name" :eyebrow="item.label" :meta="longDay(item.at.date)" @click="show(item.at.date)" />
        </template>
      </template>
    </v-col>
  </v-row>
</template>

<style scoped lang="scss">
/* A phone's card is narrower than the picker's own width: the month takes the card's, edge to edge,
   so its seven days all show. */
@media (max-width: $mp-layout-breakpointCompact) {
  .dash-calendar,
  .dash-calendar :deep(.v-picker__body),
  .dash-calendar :deep(.v-date-picker-month) {
    min-width: 0;
    max-width: 100%;
  }

  .dash-calendar :deep(.v-date-picker-month) {
    padding-inline: 0;
  }
}
</style>
