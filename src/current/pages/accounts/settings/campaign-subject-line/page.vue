<script setup lang="ts">
// Test Campaign Subject Line — live /accounts/:accountId/settings/campaign-subject-line
// (docs/current-app/specs/settings-test-campaign-subject-line.md). A switch, the subject (max 25) and
// Save Changes in one card, off until something changes. Save keeps what was typed; nothing is stored.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const crumbs = [{ title: 'Settings', to: cur(`/accounts/${String(route.params.accountId)}/settings`) }, { title: 'Test Campaign Subject Line' }]

const saved = ref({ on: true, subject: 'TEST' })
const on = ref(saved.value.on)
const subject = ref(saved.value.subject)
const changed = computed(() => on.value !== saved.value.on || subject.value !== saved.value.subject)
function save() {
  saved.value = { on: on.value, subject: subject.value }
}
</script>

<template>
  <CurPage title="Test Campaign Subject Line" :breadcrumb="crumbs">
    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="cur-form d-flex flex-column ga-4">
        <v-switch v-model="on" label="Include Custom Email Subject Line in all Test Campaigns" hide-details />
        <v-text-field v-model="subject" label="Test Campaign Email Subject Line" counter="25" persistent-counter maxlength="25" />
        <div>
          <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save Changes</v-btn>
        </div>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-form {
  max-width: var(--mp-component-dialog-width-md);
}
</style>
