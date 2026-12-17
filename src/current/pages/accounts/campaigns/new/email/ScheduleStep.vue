<script setup lang="ts">
// Step 4, Schedule (from the September record). The fields follow the method: none for Send Now,
// date, time and Pre-Send Calculation for the dated methods, two panels for Recurring. Live's ⓘ list
// of methods is the chosen method's own hint. Send Test waits for a recipient.
import { computed, onMounted } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { useToast } from '@/composables/useToast'
import AudienceSelect from './AudienceSelect.vue'
import EmojiButton from './EmojiButton.vue'
import { LIST_OPTIONS, REPEAT_UNITS, SCHEDULE_METHODS, SCHEDULE_TIP, TIPS, WEEKDAYS, isDated, type WizardForm } from './data'

const props = defineProps<{ form: WizardForm }>()
const { success } = useToast()

const recurring = computed(() => props.form.method === 'Recurring')
const about = computed(() => SCHEDULE_TIP.find((tip) => props.form.method && tip.method.includes(props.form.method))?.text)
const recipients = computed(() => props.form.testEmails.length + props.form.testLists.length)

onMounted(() => {
  if (!props.form.testSubject) props.form.testSubject = `Test ${props.form.subject}`
})
</script>

<template>
  <MpFormGrid>
    <v-select v-model="form.method" :items="SCHEDULE_METHODS" label="Schedule with *" :hint="about" persistent-hint />

    <template v-if="isDated(form.method)">
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.date" type="date" label="Select Date *" />
        <v-text-field v-model="form.time" type="time" label="Select Time *" />
      </MpFormGrid>
      <v-switch v-model="form.preSend" label="Pre-Send Calculation" :hint="TIPS.preSend" persistent-hint />
    </template>

    <v-radio-group v-else-if="recurring" v-model="form.recurrence">
      <div class="d-flex flex-column ga-4 w-100">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <v-radio value="week" label="Select Day Of Week" />
          <div class="d-flex flex-wrap ga-4">
            <v-checkbox v-for="day in WEEKDAYS" :key="day" v-model="form.weekdays" :value="day" :label="day" :disabled="form.recurrence !== 'week'" />
          </div>
          <v-text-field v-model="form.weekTime" type="time" label="Select Time *" :disabled="form.recurrence !== 'week'" />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <v-radio value="every" label="Repeat Every" />
          <MpFormGrid :cols="2">
            <!-- The interval select's own label was not recorded; the radio names it. -->
            <v-select v-model="form.repeatUnit" :items="REPEAT_UNITS" label="Interval" :disabled="form.recurrence !== 'every'" />
            <v-text-field v-model="form.repeatTime" type="time" label="Select Time *" :disabled="form.recurrence !== 'every'" />
          </MpFormGrid>
        </v-card>
      </div>
    </v-radio-group>

    <MpFormSection
      title="Send Test Email"
      description="Select contacts to send test email. You can send test email to a maximum 10 emails and a total of 20 contacts in the list(s) added."
    />
    <v-text-field v-model="form.testSubject" label="Subject *">
      <template #append-inner><EmojiButton field="the test subject" @pick="form.testSubject += $event" /></template>
    </v-text-field>
    <MpFormGrid :cols="2">
      <v-combobox v-model="form.testEmails" :label="`Enter Email (${form.testEmails.length})`" hint="Press Enter after each address" persistent-hint multiple chips closable-chips />
      <AudienceSelect v-model="form.testLists" :items="LIST_OPTIONS" label="Select List" />
    </MpFormGrid>
    <div>
      <v-btn variant="outlined" prepend-icon="send" :disabled="!recipients" @click="success('Test email sent.')">Send Test</v-btn>
    </div>
  </MpFormGrid>
</template>
