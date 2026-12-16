<script setup lang="ts">
// New Form — live /accounts/:accountId/acquisition/forms/create, step 1 of 5
// (docs/current-app/specs/acquisition-form-builder.md). Steps 2 to 5 were not recorded, so Next stays
// disabled as it is on live with an empty name. Back returns to Form Selection.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormSection from '@/components/MpFormSection.vue'
import MpWizardSteps from '@/components/MpWizardSteps.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/acquisition/forms`)
const selectPath = cur(`/accounts/${accountId}/acquisition/forms/select`)

// Live shows the five steps as numbers only.
const STEPS: string[] = ['', '', '', '', '']
const NO_LISTS: string[] = []

const name = ref('')
const lists = ref<string[]>([])
const domain = ref('')
// Live keeps Next disabled until the form can go on; a name and a list are required.
const canContinue = computed(() => !!name.value.trim() && lists.value.length > 0)
</script>

<template>
  <CurPage
    title="New Form"
    subtitle="Enter the details of your form."
    :breadcrumb="[
      { title: 'My Acquisition Forms', to: listPath },
      { title: 'Form Selection', to: selectPath },
      { title: 'New Form' },
    ]"
  >
    <template #above-title>
      <MpWizardSteps :steps="STEPS" :current="1" />
    </template>

    <div class="cur-form-create">
      <v-text-field v-model="name" label="Name *" />

      <MpFormSection title="Subscription Lists" description="Select the lists that you want to add your subscribers to.">
        <v-select v-model="lists" :items="NO_LISTS" label="List * (0)" multiple />
      </MpFormSection>

      <MpFormSection
        title="Domains"
        description="Domain names validate forms and protect them from being used elsewhere. You can add as many domain names as you want."
      >
        <div class="d-flex align-end ga-4">
          <v-text-field v-model="domain" label="Domain Name" class="flex-grow-1" />
          <v-btn variant="outlined">Add Domain</v-btn>
        </div>
      </MpFormSection>

      <div class="cur-form-create__actions d-flex ga-2">
        <v-btn variant="outlined" :to="selectPath">Back</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!canContinue">Next</v-btn>
      </div>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-form-create {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-groupGap);
}

.cur-form-create__actions {
  margin-block-start: calc(var(--mp-component-field-sectionGap) - var(--mp-component-field-groupGap));
}
</style>
