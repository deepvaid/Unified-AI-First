<script setup lang="ts">
// Edit Journey Settings — live /accounts/:accountId/journeys/:journeyId/edit, from the Journeys row menu
// (docs/current-app/specs/journey-selection.md; the September record docs/rebuild/new-journey/AUDIT.md §3,
// last bullet). Live's Journey Settings form filled with the journey's settings, Update for Create and
// Cancel back to Journeys, in one card. Update does nothing: nothing is saved.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import JourneySettingsForm from '../../new/JourneySettingsForm.vue'
import { blankSettings } from '../../new/data'
import { journeyRows } from '../../data'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/journeys`)
const crumbs = [{ title: 'Journeys', to: listPath }, { title: 'Edit Journey' }]

const journey = journeyRows.find((row) => row.id === Number(route.params.journeyId)) ?? journeyRows[0]!
const settings = ref({ ...blankSettings(), name: journey.name, active: journey.enabled })
const valid = ref<boolean | null>(null)
</script>

<template>
  <CurPage title="Journey Settings" :breadcrumb="crumbs">
    <v-card flat border rounded="lg" class="mp-card-inset cur-journey-edit">
      <JourneySettingsForm v-model="settings" v-model:valid="valid" />
      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="valid === false">Update</v-btn>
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
