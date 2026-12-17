<script setup lang="ts">
// New Footer — live /accounts/:accountId/footers/new (docs/current-app/specs/footer-management.md),
// first screen: Fill out Details, in one card. Next waits for a name; Cancel goes back to the list. Nothing is stored.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/footers`)
const crumbs = [{ title: 'Footer Management', to: listPath }, { title: 'New Footer' }]

const name = ref('')
const editor = ref('Drag & Drop')
const PAGES = ['Default']
const pickers = ref([
  { label: 'Select 1-Click Unsubscribe Page', value: 'Default' },
  { label: 'Select Report Spam Page', value: 'Default' },
  { label: 'Select Manage Subscription Page', value: 'Default' },
  { label: 'Select Edit Profile Page', value: 'Default' },
])
</script>

<template>
  <CurPage title="Fill out Details" :breadcrumb="crumbs">
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <v-text-field v-model="name" label="Name *" />
      <MpFormSection title="Preference Page Type" />
      <MpFormGrid :cols="2">
        <div v-for="picker in pickers" :key="picker.label" class="cur-picker">
          <v-select v-model="picker.value" class="flex-grow-1" :items="PAGES" :label="picker.label" />
          <v-btn icon="eye" variant="text" :aria-label="`Preview ${picker.label}`" />
        </div>
      </MpFormGrid>
      <MpFormSection title="Select Editor Type" />
      <!-- No label of its own: the section heading above names it; no message line. -->
      <v-radio-group v-model="editor" inline hide-details aria-label="Select Editor Type">
        <v-radio label="Drag & Drop" value="Drag & Drop" />
        <v-radio label="WYSIWYG" value="WYSIWYG" />
      </v-radio-group>
      <div class="d-flex ga-3">
        <v-btn variant="outlined" :to="listPath">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!name.trim()">Next</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-picker {
  display: flex;
  align-items: flex-end;
  gap: var(--mp-space-8);
}
</style>
