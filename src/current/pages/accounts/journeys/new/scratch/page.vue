<script setup lang="ts">
// Journey Settings — live /accounts/:accountId/journeys/new/scratch, with or without ?buildWithAI=true
// (docs/current-app/specs/journey-selection.md; the September record docs/rebuild/new-journey/AUDIT.md §3).
// Opened by "Create from scratch" or Build with AI on Journey Selection, the same page either way;
// loaded by address without coming from there, it goes back to Journey Selection, as live's does.
// The form is one card. Create waits for a valid name, then does nothing: live's creates a journey.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import JourneySettingsForm from '../JourneySettingsForm.vue'
import { blankSettings } from '../data'
import { journeyTitle } from '../picked'

const route = useRoute()
const router = useRouter()
const listPath = cur(`/accounts/${String(route.params.accountId)}/journeys`)
const selectionPath = `${listPath}/new`
const crumbs = [
  { title: 'Journeys', to: listPath },
  { title: 'Journey Selection', to: selectionPath },
  { title: 'New Journey' },
]

const cameFromSelection = journeyTitle.value !== null
if (!cameFromSelection) void router.replace(selectionPath)

const settings = ref(blankSettings())
const valid = ref<boolean | null>(null)
</script>

<template>
  <CurPage v-if="cameFromSelection" title="Journey Settings" :breadcrumb="crumbs">
    <v-card flat border rounded="lg" class="mp-card-inset cur-journey-scratch">
      <JourneySettingsForm v-model="settings" v-model:valid="valid" />
      <div class="d-flex ga-2">
        <v-btn variant="outlined" :to="selectionPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!valid">Create</v-btn>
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
