<script setup lang="ts">
// The partner's own company with Maropost, a tab for each part: its details and what a payout needs, its documents,
// the roles its team can have, and the partner agreement.
import { computed } from 'vue'
import type { Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import SettingsAgreement from './settings/SettingsAgreement.vue'
import SettingsCompany from './settings/SettingsCompany.vue'
import SettingsDocuments from './settings/SettingsDocuments.vue'
import SettingsRoles from './settings/SettingsRoles.vue'

const route = useRoute()
const router = useRouter()

const TABS: { key: string; label: string; page: Component }[] = [
  { key: 'company', label: 'Company', page: SettingsCompany },
  { key: 'documents', label: 'Documents', page: SettingsDocuments },
  { key: 'roles', label: 'Roles', page: SettingsRoles },
  { key: 'agreement', label: 'Agreement', page: SettingsAgreement },
]
const tab = computed({
  get: () => TABS.find((one) => one.key === route.query.tab)?.key ?? 'company',
  set: (key) => void router.replace({ query: key === 'company' ? {} : { tab: key } }),
})
const page = computed(() => TABS.find((one) => one.key === tab.value)!.page)
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Settings" subtitle="Your company with Maropost">
      <template #tabs><MpFilterTabs v-model="tab" :tabs="TABS.map(({ key, label }) => ({ key, label }))" aria-label="Parts of the settings" controls-id="partner-settings" /></template>
    </MpPageHeader>
    <div id="partner-settings" class="settings-body"><component :is="page" /></div>
  </div>
</template>

<style scoped>
.settings-body {
  max-width: 920px;
}
</style>
