<script setup lang="ts">
// Edit Journey Settings — live /accounts/:accountId/journeys/:journeyId/edit, from the Journeys row menu
// (docs/current-app/specs/journey-selection.md; the September record docs/rebuild/new-journey/AUDIT.md §3,
// last bullet). Live's Journey Settings form filled with the journey's settings, Update for Create and
// Cancel back to Journeys, in one card. Only Update changes the visit's record.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import JourneySettingsForm from '../../new/JourneySettingsForm.vue'
import { blankSettings } from '../../new/data'
import { journeysFor, updateSettings } from '../../visit'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/journeys`)
const crumbs = [{ title: 'Journeys', to: listPath }, { title: 'Edit Journey' }]

const journey = journeysFor(accountId).find(String(route.params.journeyId))
if (!journey) void router.replace(listPath)
const settings = ref(journey ? {
  name: journey.name, active: journey.enabled, endDate: journey.endDate,
  endTime: journey.endTime, retrigger: journey.retrigger,
} : blankSettings())
const valid = ref<boolean | null>(null)

function update() {
  if (!journey || valid.value === false) return
  updateSettings(journey, settings.value)
  void router.push(listPath)
}
</script>

<template>
  <CurPage v-if="journey" title="Journey Settings" :breadcrumb="crumbs">
    <v-card flat border rounded="lg" class="mp-card-inset cur-journey-edit">
      <JourneySettingsForm v-model="settings" v-model:valid="valid" />
      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="valid === false" @click="update">Update</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-journey-edit {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  max-width: var(--mp-component-dialog-width-lg);
}
</style>
