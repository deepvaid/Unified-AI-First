<script setup lang="ts">
// New Cleansing Rule › cleanse mega-openers — live /accounts/:accountId/cleansing_rules/new/mega
// (docs/current-app/specs/settings-cleansing-rules.md). Name and one condition, in one card; Save stays off until
// the name is typed and the number is 50 or more. Nothing is stored.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/cleansing_rules`)
const crumbs = [{ title: 'Cleansing Rules', to: listPath }, { title: 'New Cleansing Rule' }]

const TABS = [
  { key: 'non', label: 'cleanse non-openers' },
  { key: 'mega', label: 'cleanse mega-openers' },
]
const tab = ref('mega')
watch(tab, (key) => {
  if (key === 'non') void router.push(`${listPath}/new`)
})

const name = ref('')
const opens = ref('')
const canSave = computed(() => !!name.value.trim() && Number(opens.value) >= 50)
const done = () => void router.push(listPath)
</script>

<template>
  <CurPage title="New Cleansing Rule" :breadcrumb="crumbs">
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Rule type" />
    </template>
    <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
      <p class="text-body-2 text-medium-emphasis">To determine internet bots that record multiple opens for your email campaigns</p>
      <v-text-field v-model="name" label="Name*" />

      <MpFormSection title="Rule" />
      <div class="cur-rule">
        <div class="cur-rule__line">
          <span>Opened a Campaign more than</span>
          <v-text-field v-model="opens" label="Enter a Number*" type="number" />
          <span>Times</span>
        </div>
        <ul class="cur-rule__notes text-body-2 text-medium-emphasis">
          <li>Number of opens cannot be less than 50.</li>
          <li>Contacts with more than ‘N’ number of opens for any particular campaign will be added to the DNM List. They will also be unsubscribed from all lists with status updated as ‘Cleansed’.</li>
        </ul>
      </div>

      <div class="d-flex ga-2">
        <v-btn variant="outlined" @click="done">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!canSave" @click="done">Save</v-btn>
      </div>
    </v-card>
  </CurPage>
</template>

<style scoped>
.cur-rule {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-16);
  padding: var(--mp-space-16);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-secondary);
}

.cur-rule__line {
  display: flex;
  align-items: flex-end;
  gap: var(--mp-space-16);
}

/* The words sit on the field's box line, under its label. */
.cur-rule__line > span {
  line-height: var(--mp-component-control-height);
}

.cur-rule__line :deep(.v-input) {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
}

.cur-rule__notes {
  margin: 0;
  padding-inline-start: var(--mp-space-20);
}
</style>
