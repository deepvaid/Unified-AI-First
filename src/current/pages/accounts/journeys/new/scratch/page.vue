<script setup lang="ts">
// Journey Settings — live /accounts/:accountId/journeys/new/scratch, with or without ?buildWithAI=true
// (docs/current-app/specs/journey-selection.md; the September record docs/rebuild/new-journey/AUDIT.md §3).
// Opened by "Create from scratch" or Build with AI on Journey Selection, the same page either way;
// loaded by address without coming from there, it goes back to Journey Selection, as live's does.
// The post-Create AI experience is not verified. Do not route it through the manual builder.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import JourneySettingsForm from '../JourneySettingsForm.vue'
import { BUILD_WITH_AI, FROM_SCRATCH, blankSettings } from '../data'
import { takeJourney } from '../picked'
import { journeysFor } from '../../visit'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/journeys`)
const selectionPath = `${listPath}/new`
const crumbs = [
  { title: 'Journeys', to: listPath },
  { title: 'Journey Selection', to: selectionPath },
  { title: 'New Journey' },
]

const withAI = route.query.buildWithAI === 'true'
const cameFromSelection = takeJourney(accountId) === (withAI ? BUILD_WITH_AI : FROM_SCRATCH)
if (!cameFromSelection) void router.replace(selectionPath)

const settings = ref(blankSettings())
const valid = ref<boolean | null>(null)

function create() {
  if (withAI || !valid.value) return
  const id = journeysFor(accountId).create(settings.value)
  void router.push(`${listPath}/${id}/builder`)
}
</script>

<template>
  <CurPage v-if="cameFromSelection" title="Journey Settings" :breadcrumb="crumbs">
    <v-card flat border rounded="lg" class="mp-card-inset cur-journey-scratch">
      <JourneySettingsForm v-model="settings" v-model:valid="valid" />
      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="selectionPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="withAI || !valid" @click="create">Create</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-journey-scratch {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  max-width: var(--mp-component-dialog-width-lg);
}
</style>
