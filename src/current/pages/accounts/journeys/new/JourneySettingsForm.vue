<script setup lang="ts">
// The journey settings fields (September record, docs/rebuild/new-journey/AUDIT.md §2 step 1 and §3):
// Journey Name, End Date and End Time, Enable Journey and Retrigger Journey. Shared by the template
// wizard's first step, Create from scratch and Edit Journey Settings; each page puts its own buttons
// under it. As live: a date fills the first open time, a time fills today's date, clearing one
// clears the other, and the slots already past are closed while the date is today.
import { computed, useId, watch } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import {
  END_DATE_HINT, END_TIMES, ENABLE_TEXT, NAME_HINT, NAME_RULES, RETRIGGER_TEXT, TODAY, isPastSlot, type JourneySettings,
} from './data'

const settings = defineModel<JourneySettings>({ required: true })
/** The form's validity, as v-form reports it: null until the name has been checked. */
const valid = defineModel<boolean | null>('valid', { default: null })

const timeItems = computed(() =>
  END_TIMES.map((time, slot) => ({ title: time, value: time, props: { disabled: isPastSlot(settings.value.endDate, slot) } })),
)
const firstOpenTime = () => END_TIMES.find((_, slot) => !isPastSlot(settings.value.endDate, slot)) ?? null

watch(() => settings.value.endDate, (date) => {
  if (!date) settings.value.endTime = null
  else if (!settings.value.endTime) settings.value.endTime = firstOpenTime()
})
watch(() => settings.value.endTime, (time) => {
  if (!time) settings.value.endDate = null
  else if (!settings.value.endDate) settings.value.endDate = TODAY
})

const enableId = useId()
const retriggerId = useId()
</script>

<template>
  <v-form v-model="valid" class="cur-journey-settings" @submit.prevent>
    <MpFormGrid :cols="2">
      <v-text-field
        v-model="settings.name"
        label="Journey Name *"
        :rules="NAME_RULES"
        :hint="NAME_HINT"
        persistent-hint
        class="mp-form-grid__full"
      />
      <v-text-field
        v-model="settings.endDate"
        label="End Date"
        type="date"
        :min="TODAY"
        clearable
        :hint="END_DATE_HINT"
        persistent-hint
      />
      <v-select v-model="settings.endTime" :items="timeItems" label="End Time" prepend-inner-icon="clock" clearable />
    </MpFormGrid>

    <div class="cur-journey-settings__option">
      <v-checkbox v-model="settings.active" label="Enable Journey" :aria-describedby="enableId" />
      <p :id="enableId" class="text-body-2 text-medium-emphasis">{{ ENABLE_TEXT }}</p>
    </div>
    <div class="cur-journey-settings__option">
      <v-checkbox v-model="settings.retrigger" label="Retrigger Journey" :aria-describedby="retriggerId" />
      <p :id="retriggerId" class="text-body-2 text-medium-emphasis">{{ RETRIGGER_TEXT }}</p>
    </div>
  </v-form>
</template>

<style scoped lang="scss">
.cur-journey-settings {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-groupGap);
}

/* Live's checkbox with its explanation beside it, the explanation level with the label. */
.cur-journey-settings__option {
  display: grid;
  grid-template-columns: calc(var(--mp-space-80) * 2.5) minmax(0, 1fr);
  align-items: center;
  gap: var(--mp-space-16);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .cur-journey-settings__option {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mp-space-4);
  }
}
</style>
