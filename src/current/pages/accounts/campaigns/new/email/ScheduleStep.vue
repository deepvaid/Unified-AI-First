<script setup lang="ts">
// Step 4, Schedule (from the September record). The fields follow the method: none for Send Now,
// date, time and Pre-Send Calculation for the dated methods (and before a method is picked), two
// panels for Recurring. Send Test waits for a recipient and Save for a change; neither does anything.
import { computed, onMounted, ref, watch } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import AudienceSelect from './AudienceSelect.vue'
import FieldTip from './FieldTip.vue'
import StepHeading from './StepHeading.vue'
import { LIST_OPTIONS, REPEAT_UNITS, SCHEDULE_METHODS, SCHEDULE_TIP, TIPS, WEEKDAYS, type Screen, type WizardForm } from './data'

const props = defineProps<{ form: WizardForm }>()
defineEmits<{ go: [screen: Screen] }>()

const recurring = computed(() => props.form.method === 'Recurring')
const dated = computed(() => props.form.method !== 'Send Now' && !recurring.value)
const hasRecipient = computed(() => props.form.testEmails.length + props.form.testLists.length > 0)

onMounted(() => {
  if (!props.form.testSubject) props.form.testSubject = `Test ${props.form.subject}`
})

const changed = ref(false)
watch(
  () => [props.form.method, props.form.date, props.form.time, props.form.preSend, props.form.recurrence,
    props.form.weekdays, props.form.weekTime, props.form.repeatUnit, props.form.repeatTime],
  () => (changed.value = true),
  { deep: true },
)
</script>

<template>
  <StepHeading title="Schedule" subtitle="Select a method for scheduling your campaign." />

  <MpFormGrid>
    <div class="mp-form-grid__trailing cur-email-hang">
      <v-select v-model="form.method" :items="SCHEDULE_METHODS" label="Schedule with *" />
      <FieldTip about="Schedule with">
        <p v-for="tip in SCHEDULE_TIP" :key="tip.method"><strong>{{ tip.method }}:</strong> {{ tip.text }}</p>
      </FieldTip>
    </div>

    <template v-if="dated">
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.date" label="Select Date *" hint="DD/MM/YYYY format" persistent-hint append-inner-icon="calendar" />
        <v-text-field v-model="form.time" label="Select Time *" append-inner-icon="clock" />
      </MpFormGrid>
      <div class="d-flex align-center ga-1">
        <v-switch v-model="form.preSend" label="Pre-Send Calculation" class="flex-grow-0" />
        <FieldTip about="Pre-Send Calculation" :text="TIPS.preSend" />
      </div>
    </template>

    <v-radio-group v-else-if="recurring" v-model="form.recurrence">
      <div class="d-flex flex-column ga-4 w-100">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <v-radio value="week" label="Select Day Of Week" />
          <div class="d-flex flex-wrap ga-4">
            <v-checkbox v-for="day in WEEKDAYS" :key="day" v-model="form.weekdays" :value="day" :label="day" />
          </div>
          <v-text-field v-model="form.weekTime" label="Select Time *" append-inner-icon="clock" />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <v-radio value="every" label="Repeat Every" />
          <!-- The interval select's own label was not recorded; the radio names it. -->
          <v-select v-model="form.repeatUnit" :items="REPEAT_UNITS" aria-label="Repeat Every" />
          <v-text-field v-model="form.repeatTime" label="Select Time *" append-inner-icon="clock" />
        </v-card>
      </div>
    </v-radio-group>
  </MpFormGrid>

  <MpFormSection
    title="Send Test Email"
    description="Select contacts to send test email. You can send test email to a maximum 10 emails and a total of 20 contacts in the list(s) added."
    :heading-level="2"
  >
    <MpFormGrid>
      <v-text-field v-model="form.testSubject" label="Subject *">
        <template #append-inner>
          <v-btn icon="smile" variant="text" size="small" aria-label="Insert emoji in Subject" />
        </template>
      </v-text-field>
      <v-combobox v-model="form.testEmails" :label="`Enter Email (${form.testEmails.length})`" multiple chips closable-chips />
      <div class="mp-form-grid__trailing cur-email-hang">
        <AudienceSelect v-model="form.testLists" :items="LIST_OPTIONS" label="Select List" />
        <FieldTip about="Select List" />
      </div>
    </MpFormGrid>
    <div>
      <v-btn variant="outlined" :disabled="!hasRecipient">Send Test</v-btn>
    </div>
  </MpFormSection>

  <div class="d-flex ga-2">
    <v-btn variant="outlined" @click="$emit('go', 'spam')">Back</v-btn>
    <v-btn color="primary" variant="flat" @click="$emit('go', 'review')">Review</v-btn>
    <v-btn variant="outlined" :disabled="!changed">Save</v-btn>
  </div>
</template>
