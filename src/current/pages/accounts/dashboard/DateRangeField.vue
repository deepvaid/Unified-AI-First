<script setup lang="ts">
// Recent Updated Lists' dates ("2026-11-15 – 2026-12-15"): one small tonal pill with the calendar
// mark, opening a calendar where the first click picks the start and the second the end. One pill,
// so the two dates never wrap onto two lines in a narrow card.
import { computed, ref } from 'vue'
import { isoDate } from '../../../kit/seed'

const from = defineModel<string>('from', { required: true })
const to = defineModel<string>('to', { required: true })
defineProps<{ ariaLabel: string }>()

const open = ref(false)
const DAY = 24 * 60 * 60 * 1000
const day = (iso: string) => new Date(`${iso}T00:00:00`)

/** Every day of the range, as the range picker shows a chosen range. */
const picked = computed({
  get: () => {
    const start = day(from.value).getTime()
    const end = day(to.value).getTime()
    return Array.from({ length: Math.round((end - start) / DAY) + 1 }, (_, i) => new Date(start + i * DAY))
  },
  set: (dates: Date[]) => {
    // The first click gives one day; the range is set on the second.
    if (dates.length < 2) return
    from.value = isoDate(dates[0]!)
    to.value = isoDate(dates[dates.length - 1]!)
    open.value = false
  },
})
</script>

<template>
  <v-menu v-model="open" :close-on-content-click="false" location="bottom start">
    <template #activator="{ props: activator }">
      <v-btn v-bind="activator" variant="tonal" size="small" prepend-icon="calendar" aria-haspopup="dialog" :aria-label="`${ariaLabel}: ${from} to ${to}`">
        {{ from }} – {{ to }}
      </v-btn>
    </template>
    <v-date-picker v-model="picked" multiple="range" title="Select dates" show-adjacent-months>
      <!-- The range itself, where the picker would say "31 selected"; Vuetify's own header type. -->
      <template #header>
        <div class="v-date-picker-header">
          <div class="v-date-picker-header__content dash-range-header">{{ from }} – {{ to }}</div>
        </div>
      </template>
    </v-date-picker>
  </v-menu>
</template>

<style scoped>
/* Two dates on one line: a size under the picker's single-date headline. */
.dash-range-header {
  font-size: var(--mp-fontSize-20);
  white-space: nowrap;
}
</style>
