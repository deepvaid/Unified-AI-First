<script setup lang="ts">
// Web Analytics Query Parameters — live /accounts/:accountId/settings/web-analytics-query-parameters
// (docs/current-app/specs/settings-web-analytics-query-parameters.md). Empty box, then Add Parameter
// swaps it for the form and puts Cancel and Save in the title row; the box and the form are one card.
// Save keeps the rows; Cancel goes back to the empty box.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const accountId = String(useRoute().params.accountId)

const CAMPAIGN_TAG = '{' + '{campaign.name}' + '}'
interface Param { id: number; name: string; value: string }
let next = 1
const rows = ref<Param[]>([])
const editing = ref(false)
const showForm = computed(() => editing.value || rows.value.length > 0)

function add() {
  editing.value = true
  rows.value = [...rows.value, { id: next++, name: '', value: '' }]
}
function remove(id: number) {
  rows.value = rows.value.filter((r) => r.id !== id)
}
function cancel() {
  rows.value = []
  editing.value = false
}
function save() {
  editing.value = false
}
</script>

<template>
  <CurPage title="Web Analytics Query Parameters" eyebrow="Settings · Web Analytics Query Parameters" :back-to="cur(`/accounts/${accountId}/settings`)">
    <template v-if="editing" #actions>
      <v-btn variant="outlined" @click="cancel">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
    </template>

    <div class="d-flex flex-column ga-4">
      <p class="text-medium-emphasis">
        Each provided name and value pair will be appended as a query string parameter at the end of all website link URLs in the content. Click to read more about
        <a class="mp-link" href="#" @click.prevent>Web Analytics Query Parameters.</a>
      </p>
      <MpAlert tone="info" :icon="false" live="off">
        <p>Note: In order to see conversion events captured in Google Analytics to be attributed to Maropost, please ensure the following query parameters are present with the values indicated:</p>
        <p>utm_source: maropost<br />utm_medium: email<br />utm_campaign: {{ CAMPAIGN_TAG }}</p>
      </MpAlert>

      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <MpEmptyState
          v-if="!showForm"
          title="No query parameters configured"
          description="Click &quot;Add Parameter&quot; to get started"
          action-label="Add Parameter"
          @action="add"
        />
        <template v-else>
          <MpSectionHeader title="Default Parameters">
            <template #actions><v-btn variant="outlined" size="small" @click="add">Add Parameter</v-btn></template>
          </MpSectionHeader>
          <div v-for="row in rows" :key="row.id" class="cur-param">
            <v-text-field v-model="row.name" label="Name" placeholder="Name" />
            <v-text-field v-model="row.value" label="Value" placeholder="Value" />
            <v-btn icon="trash-2" variant="text" size="small" aria-label="Delete parameter" @click="remove(row.id)" />
          </div>
        </template>
      </v-card>
    </div>
  </CurPage>
</template>

<style scoped>
/* Name and Value share the row; the delete button sits on the fields' box line, under the labels. */
.cur-param {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  align-items: end;
  gap: var(--mp-component-field-groupGap);
}
</style>
