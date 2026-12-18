<script setup lang="ts">
// SMS Campaign Compliance — live /accounts/:accountId/settings/sms-compliance-settings
// (docs/current-app/specs/settings-sms-campaign-compliance.md). A two-column form with blank values;
// Organization Name and Company Information Link are required, and say so once left empty (live paints
// them red before anyone types). Upload Logo opens nothing. Save Changes stays off until something changes.
// The form and Save Changes sit in one card, as the target app's settings forms do.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const crumbs = [{ title: 'Settings', to: cur(`/accounts/${String(route.params.accountId)}/settings`) }, { title: 'Manage SMS Campaign Compliance Settings' }]

const BLANK = { org: '', link: '', phone: '', email: '', description: '' }
const saved = ref({ ...BLANK })
const form = ref({ ...BLANK })
const changed = computed(() => (Object.keys(BLANK) as (keyof typeof BLANK)[]).some((k) => form.value[k] !== saved.value[k]))
const save = () => {
  saved.value = { ...form.value }
}
</script>

<template>
  <CurPage
    title="Manage SMS Campaign Compliance Settings"
    subtitle="These settings will be used for all SMS Campaigns. Default values are taken from Settings. If you want to change these values for a specific campaign, go to the SMS Compliance tab within that campaign and adjust the values there."
    :breadcrumb="crumbs"
  >
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-6">
      <MpFormGrid :cols="2">
        <v-text-field v-model="form.org" label="Organization Name *" :rules="[(v: string) => !!v || 'Organization name is required.']" />
        <v-text-field
          v-model="form.link"
          label="Company Information Link *"
          :rules="[(v: string) => !!v || 'Company information link is required.']"
        />
        <v-text-field v-model="form.phone" label="Phone Number" />
        <v-text-field v-model="form.email" label="Email" />
        <v-text-field v-model="form.description" label="Description" />
        <div class="d-flex align-center ga-3">
          <v-avatar color="surface-variant" icon="circle-user" />
          <v-btn variant="outlined" prepend-icon="upload" class="flex-grow-1 cur-upload">
            <span class="d-flex flex-column text-start">
              <span>Upload Logo</span>
              <span class="text-caption text-medium-emphasis">PNG, JPEG and JPG up to (224x224px)</span>
            </span>
          </v-btn>
        </div>
      </MpFormGrid>
      <div>
        <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save Changes</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-upload {
  height: auto;
  padding-block: var(--mp-space-6);
}
</style>
