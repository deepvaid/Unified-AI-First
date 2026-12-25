<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import AppMark from '@/components/apps/AppMark.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'
import { appsFor } from '@/navigation/apps'
import { useAccountsStore } from '@/stores/useAccounts'

const route = useRoute()
const accounts = useAccountsStore()
const directory = computed(() => ({ name: 'AppStore', params: { accountId: String(route.params.accountId) } }))
</script>

<template>
  <div class="settings-page">
    <MpPageHeader :level="2" density="compact"
      title="Integrations"
      subtitle="The tools that work with Maropost, and which of them are connected."
    />

    <SettingsSection title="Integrations" description="The same apps as in the App Directory.">
      <div class="integration-grid">
        <div v-for="intg in appsFor(accounts.signedUp)" :key="intg.id" class="integration-card">
          <div class="integration-card__header">
            <AppMark :app="intg" />
            <MpStatusChip :status="intg.connected ? 'Connected' : 'Disconnected'" type="connection" size="sm" />
          </div>
          <div class="integration-card__name">{{ intg.name }}</div>
          <div class="integration-card__desc">{{ intg.desc }}</div>
        </div>
      </div>
      <RouterLink class="mp-link text-body-2 d-inline-block mt-4" :to="directory">Open the App Directory</RouterLink>
    </SettingsSection>
  </div>
</template>

<style scoped lang="scss">
.integration-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: var(--mp-component-card-gap);
}

/* Nested tile: hairline on the plain surface (no tint — a border or a fill, never both). */
.integration-card {
  display: flex;
  flex-direction: column;
  padding: var(--mp-space-16);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.integration-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: var(--mp-space-12);
}

.integration-card__name {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
  margin-bottom: var(--mp-space-4);
}

.integration-card__desc {
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
  line-height: var(--mp-lineHeight-compact);
}
</style>
