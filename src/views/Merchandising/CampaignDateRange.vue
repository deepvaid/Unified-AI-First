<script setup lang="ts">
// A campaign's (or one of its rules') dates as the new Merchandising UI takes them: one "Date" field
// that opens "Select date range", a calendar for the two days and the times they run between, all
// day by default. Days are ISO ("2026-12-01"), times "HH:mm".
import { computed, ref, watch } from 'vue'
import MpAlert from '@/components/MpAlert.vue'
import MpDialog from '@/components/MpDialog.vue'
import { ALL_DAY, rangeLabel, timeZoneLabel, type CampaignSpan } from '@/merchandising/campaigns'
import { isoDay } from '@/stores/useMerchandising'

const props = withDefaults(defineProps<{
  modelValue: CampaignSpan
  label?: string
  /** The first and last day that can be picked (a rule stays inside its campaign). */
  min?: string
  max?: string
  error?: string
  hint?: string
  disabled?: boolean
}>(), { label: 'Date *' })

const emit = defineEmits<{ 'update:modelValue': [span: CampaignSpan] }>()

const open = ref(false)
const picked = ref<Date[]>([])
const allDay = ref(true)
const startTime = ref(ALL_DAY.startTime)
const endTime = ref(ALL_DAY.endTime)

const atNoon = (day: string) => new Date(`${day}T12:00:00`)
// The dialog starts from what the field holds each time it opens.
watch(open, (isOpen) => {
  if (!isOpen) return
  const { start, end } = props.modelValue
  picked.value = start && end ? [atNoon(start), atNoon(end)] : []
  startTime.value = props.modelValue.startTime ?? ALL_DAY.startTime
  endTime.value = props.modelValue.endTime ?? ALL_DAY.endTime
  allDay.value = startTime.value === ALL_DAY.startTime && endTime.value === ALL_DAY.endTime
})
watch(allDay, (on) => { if (on) { startTime.value = ALL_DAY.startTime; endTime.value = ALL_DAY.endTime } })

const shown = computed(() => (props.modelValue.start && props.modelValue.end ? rangeLabel(props.modelValue.start, props.modelValue.end) : ''))
const first = computed(() => picked.value[0])
const last = computed(() => picked.value[picked.value.length - 1])
const ready = computed(() => !!first.value && !!last.value && !!startTime.value && !!endTime.value)

function apply() {
  if (!ready.value) return
  emit('update:modelValue', { start: isoDay(first.value), end: isoDay(last.value), startTime: startTime.value, endTime: endTime.value })
  open.value = false
}
</script>

<template>
  <div>
    <!-- Readonly: the dates are picked in the dialog, which a click or Enter opens. -->
    <v-text-field
      :model-value="shown"
      :label="label"
      placeholder="Select date range"
      prepend-inner-icon="calendar"
      readonly
      :disabled="disabled"
      :error-messages="error"
      :hint="hint"
      :persistent-hint="!!hint"
      aria-haspopup="dialog"
      @click="open = true"
      @keydown.enter.prevent="open = true"
    />

    <MpDialog v-model="open" title="Select date range" size="sm">
      <MpAlert tone="info" live="off">
        Scheduling uses your time zone ({{ timeZoneLabel() }}): {{ allDay ? '00:00 on the start date to 23:59 on the end date' : `${startTime} on the start date to ${endTime} on the end date` }}.
      </MpAlert>
      <v-date-picker
        v-model="picked"
        multiple="range"
        :min="min"
        :max="max"
        hide-header
        show-adjacent-months
        color="primary"
        class="campaign-range__calendar"
      />
      <div>
        <div class="mp-meta-label text-medium-emphasis mb-2">Select time</div>
        <div class="d-flex flex-wrap align-center ga-3">
          <v-text-field v-model="startTime" type="time" label="Start time" class="campaign-range__time" :disabled="allDay" />
          <v-text-field v-model="endTime" type="time" label="End time" class="campaign-range__time" :disabled="allDay" />
          <!-- Beside two labelled fields: `hide-details` keeps the switch on their line. -->
          <v-switch v-model="allDay" label="All day" color="primary" density="compact" hide-details class="mt-5" />
        </div>
      </div>
      <template #footerStart>
        <v-btn variant="outlined" class="text-none" @click="picked = []">Clear</v-btn>
      </template>
      <template #footer>
        <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!ready" @click="apply">Apply</v-btn>
      </template>
    </MpDialog>
  </div>
</template>

<style scoped>
.campaign-range__calendar {
  width: 100%;
  align-self: center;
}

.campaign-range__time {
  flex: 0 1 var(--mp-component-toolbar-titleMinWidth);
}
</style>
