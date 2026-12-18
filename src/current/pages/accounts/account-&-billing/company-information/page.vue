<script setup lang="ts">
// Account & Billing › Company Information — live /accounts/:accountId/account-&-billing/company-information
// (docs/current-app/specs/account-billing.md). Account Information (the account id, the read-only
// names, Industry, Language, Website), then Address with its note, then Save Changes, off until
// something changes. Nothing is stored. Account Name's ⓘ tooltip was not captured, so none is drawn.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import BillingPage from '../BillingPage.vue'
import { COMPANY, COUNTRIES, INDUSTRIES, LANGUAGES, STATES } from '../data'

const route = useRoute()
const accountId = String(route.params.accountId)

const BLANK = {
  industry: null as string | null,
  language: null as string | null,
  website: COMPANY.website,
  address1: '',
  address2: '',
  country: null as string | null,
  state: null as string | null,
  city: '',
  zip: '',
}
const form = ref({ ...BLANK })
const saved = ref({ ...BLANK })
const changed = computed(() => (Object.keys(BLANK) as (keyof typeof BLANK)[]).some((k) => form.value[k] !== saved.value[k]))
function save() {
  saved.value = { ...form.value }
}

const NONE: string[] = []
const states = computed(() => (form.value.country ? (STATES[form.value.country] ?? NONE) : NONE))
function chooseCountry(country: string | null) {
  form.value.country = country
  form.value.state = null
}
</script>

<template>
  <BillingPage tab="company-information">
    <div class="d-flex flex-column ga-6">
      <MpFormSection title="Account Information" :heading-level="2">
        <dl class="mp-label-value mp-label-value--inline">
          <div><dt>Account ID</dt><dd>{{ accountId }}</dd></div>
        </dl>
        <MpFormGrid :cols="2">
          <MpFormGrid>
            <div class="mp-form-grid__trailing">
              <v-text-field :model-value="COMPANY.accountName" label="Account Name" readonly class="mp-field-readonly" />
              <span class="d-flex align-center justify-center">
                <v-icon icon="info" size="20" class="text-medium-emphasis" aria-hidden="true" />
              </span>
            </div>
          </MpFormGrid>
          <v-text-field :model-value="COMPANY.clientName" label="Client Name" readonly class="mp-field-readonly" />
          <v-select v-model="form.industry" :items="INDUSTRIES" label="Industry" />
          <v-select v-model="form.language" :items="LANGUAGES" label="Language" />
          <v-text-field v-model="form.website" label="Website" />
        </MpFormGrid>
      </MpFormSection>

      <MpFormSection
        title="Address"
        :heading-level="2"
        description="This address will be available to use as part of your email footer. This will not overwrite your current address within footer management. To change your footer email please adjust within footer management."
      >
        <MpFormGrid :cols="2">
          <v-text-field v-model="form.address1" label="Address Line 1" />
          <v-text-field v-model="form.address2" label="Address Line 2" />
          <v-select :model-value="form.country" :items="COUNTRIES" label="Country" @update:model-value="chooseCountry" />
          <v-select v-model="form.state" :items="states" label="State/Province" />
          <v-text-field v-model="form.city" label="City" />
          <v-text-field v-model="form.zip" label="Zip/Postal Code" />
        </MpFormGrid>
      </MpFormSection>

      <div>
        <v-btn color="primary" variant="flat" :disabled="!changed" @click="save">Save Changes</v-btn>
      </div>
    </div>
  </BillingPage>
</template>
