<script setup lang="ts">
// User Profile — live /profile, no account id (docs/current-app/specs/profile.md; the avatar menu's
// Timezone row lands here too, docs/current-app/specs/timezone.md). The title, then three tabs, each
// the address's `tab` query as live: Profile (none), Security (`?tab=security`), Preferences
// (`?tab=preferences`), each tab in one card. Nothing saves.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../kit/CurPage.vue'
import PreferencesTab from './PreferencesTab.vue'
import ProfileTab from './ProfileTab.vue'
import SecurityTab from './SecurityTab.vue'

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'security', label: 'Security' },
  { key: 'preferences', label: 'Preferences' },
]

const route = useRoute()
const router = useRouter()
const tab = computed(() => {
  const wanted = String(route.query.tab ?? '')
  return TABS.some((t) => t.key === wanted) ? wanted : 'profile'
})
function chooseTab(key: string) {
  void router.replace({ query: key === 'profile' ? {} : { tab: key } })
}
</script>

<template>
  <CurPage title="User Profile">
    <template #tabs>
      <MpFilterTabs :model-value="tab" :tabs="TABS" ariaLabel="User Profile" @update:model-value="chooseTab" />
    </template>

    <ProfileTab v-if="tab === 'profile'" />
    <SecurityTab v-else-if="tab === 'security'" />
    <PreferencesTab v-else />
  </CurPage>
</template>
