<script setup lang="ts">
// Permitted SMS Sending Hours — live /accounts/:accountId/settings/sms-permitted-hours-settings
// (docs/current-app/specs/settings-permitted-sms-hours.md). A form card with a notice at its foot.
// Save leaves the values as typed; Cancel puts them back.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const accountId = String(useRoute().params.accountId)

const TIMES: string[] = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2)
  return `${h % 12 === 0 ? 12 : h % 12}:${i % 2 ? '30' : '00'} ${h < 12 ? 'AM' : 'PM'}`
})
const DEFAULTS = { basis: 'contact', start: '9:00 AM', end: '6:00 PM', journey: true, transactional: false }

const saved = ref({ ...DEFAULTS })
const basis = ref(saved.value.basis)
const start = ref<string>(saved.value.start)
const end = ref<string>(saved.value.end)
const journey = ref(saved.value.journey)
const transactional = ref(saved.value.transactional)

const changed = computed(
  () =>
    basis.value !== saved.value.basis || start.value !== saved.value.start || end.value !== saved.value.end ||
    journey.value !== saved.value.journey || transactional.value !== saved.value.transactional,
)

function resetTimes() {
  start.value = DEFAULTS.start
  end.value = DEFAULTS.end
}
function cancel() {
  basis.value = saved.value.basis
  start.value = saved.value.start
  end.value = saved.value.end
  journey.value = saved.value.journey
  transactional.value = saved.value.transactional
}
function save() {
  saved.value = { basis: basis.value, start: start.value, end: end.value, journey: journey.value, transactional: transactional.value }
}
</script>

<template>
  <CurPage title="Manage Permitted SMS Sending Hours Settings" eyebrow="Settings · Permitted SMS Sending Hours" :back-to="cur(`/accounts/${accountId}/settings`)" subtitle="Avoid sending messages to contacts at inappropriate times to ensure compliance with local SMS regulations.">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <MpSectionHeader title="Permitted Sending Hours" />
      <p class="text-medium-emphasis">
        Campaign/Journey timezone uses the campaign/journey's timezone. Contact timezone uses each contact's timezone based on their phone number country code.
        <a class="mp-link" href="#" @click.prevent>Learn More</a>
      </p>
      <!-- Live gives the choice no visible label: the group is named for assistive tech only. -->
      <v-radio-group v-model="basis" aria-label="Timezone basis" hide-details>
        <v-radio label="Campaign/Journey timezone based" value="campaign" />
        <v-radio label="Contact timezone based" value="contact" />
      </v-radio-group>
      <MpFormGrid :cols="2">
        <v-select v-model="start" :items="TIMES" label="Start Time*" append-inner-icon="clock" />
        <v-select v-model="end" :items="TIMES" label="End Time*" append-inner-icon="clock" />
      </MpFormGrid>
      <p class="text-medium-emphasis">The above times are based on each contact's timezone.</p>
      <div><v-btn variant="outlined" prepend-icon="refresh-cw" @click="resetTimes">Reset times to default</v-btn></div>
      <v-switch v-model="journey" label="Pause delivery of Journey SMSs in non-permitted sending hours" hide-details />
      <v-switch v-model="transactional" label="Pause delivery of Transactional SMSs in non-permitted sending hours" hide-details />
      <div class="d-flex ga-2">
        <v-btn variant="outlined" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save Changes</v-btn>
      </div>
      <MpAlert tone="info" live="off">The saved changes will not apply to the campaigns created in the past, unless you edit the campaign.</MpAlert>
    </v-card>
  </CurPage>
</template>
