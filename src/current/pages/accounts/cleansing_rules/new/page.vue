<script setup lang="ts">
// New Cleansing Rule › cleanse non-openers — live /accounts/:accountId/cleansing_rules/new
// (docs/current-app/specs/settings-cleansing-rules.md). Name, then four conditions joined by AND.
// The mega-openers tab opens its own address, as live. Save closes to the list; nothing is stored.
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/cleansing_rules`)
const crumbs = [{ title: 'Cleansing Rules', to: listPath }, { title: 'New Cleansing Rule' }]

const TABS = [
  { key: 'non', label: 'cleanse non-openers' },
  { key: 'mega', label: 'cleanse mega-openers' },
]
const tab = ref('non')
watch(tab, (key) => {
  if (key === 'mega') void router.push(`${listPath}/new/mega`)
})

const name = ref('')
const subscribedDays = ref('')
const receivedCampaigns = ref('')
const receivedDays = ref('')
const notOpenedDays = ref('')
const domains = ref('')
const done = () => void router.push(listPath)
</script>

<template>
  <CurPage title="New Cleansing Rule" :breadcrumb="crumbs">
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Rule type" />
    </template>
    <p class="text-body-2 text-medium-emphasis">To determine inactive subscribers who do not open your email campaigns</p>
    <v-text-field v-model="name" label="Name*" />

    <MpFormSection title="Rule" />
    <div class="cur-rule">
      <div class="cur-rule__band">
        <span class="cur-rule__text">Subscribed AT LEAST</span>
        <v-text-field v-model="subscribedDays" label="Enter a Number*" type="number" />
        <span class="cur-rule__text">Days Ago</span>
      </div>
      <div class="cur-rule__and">AND</div>
      <div class="cur-rule__band">
        <span class="cur-rule__text">Received AT LEAST</span>
        <v-text-field v-model="receivedCampaigns" label="Enter a Number*" type="number" />
        <span class="cur-rule__text">Campaigns IN Past</span>
        <v-text-field v-model="receivedDays" label="Enter a Number*" type="number" />
        <span class="cur-rule__text">Days</span>
      </div>
      <div class="cur-rule__and">AND</div>
      <div class="cur-rule__band">
        <span class="cur-rule__text">Did Not Open ANY Campaign IN Past</span>
        <v-text-field v-model="notOpenedDays" label="Enter a Number*" type="number" />
        <span class="cur-rule__text">Days</span>
      </div>
      <div class="cur-rule__and">AND</div>
      <div class="cur-rule__band cur-rule__band--wrap">
        <span class="cur-rule__text">Contact Domain Name is</span>
        <v-text-field
          v-model="domains"
          label="Enter a Name"
          hint="Enter one or more domain names separated by comma (Example: yahoo.com, gmail.com)"
          persistent-hint
        />
        <ul class="cur-rule__notes text-body-2 text-medium-emphasis">
          <li>Leave blank if you want to select all domain names</li>
          <li>You can use astrisk (*) as wildcard to get a range of domain names (Example: yahoo.co.*, gmail.*)</li>
        </ul>
      </div>
    </div>

    <div class="d-flex ga-2">
      <v-btn variant="text" @click="done">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="done">Save</v-btn>
    </div>
  </CurPage>
</template>

<style scoped>
.cur-rule {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
}

.cur-rule__band {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: var(--mp-space-16);
  padding: var(--mp-space-16);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-container, rgb(var(--v-theme-surface-variant)));
}

.cur-rule__band :deep(.v-input) {
  flex: 0 1 var(--mp-component-toolbar-search-width);
}

.cur-rule__text {
  align-self: center;
  min-width: var(--mp-component-toolbar-title-min-width);
}

.cur-rule__and {
  font-weight: 600;
}

.cur-rule__notes {
  flex-basis: 100%;
  margin: 0;
  padding-inline-start: var(--mp-space-20);
}
</style>
