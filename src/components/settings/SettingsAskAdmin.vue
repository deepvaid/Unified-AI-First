<script setup lang="ts">
// A settings page as a member of the account sees it: what the page is for, and who can open it.
// Nothing is hidden from the menu, and what the page holds is not shown.
import { computed } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import SettingsSection from './SettingsSection.vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useRbacStore } from '@/stores/useRbac'

defineProps<{ title: string; subtitle: string }>()

const accounts = useAccountsStore()
const rbac = useRbacStore()
const admin = computed(() => rbac.users.find((user) => user.status === 'active' && user.roleIds.includes('role-platform-admin')))
</script>

<template>
  <div class="settings-page">
    <MpPageHeader :level="2" density="compact" :title="title" :subtitle="subtitle" />
    <SettingsSection>
      <MpEmptyState
        icon="lock"
        :heading-level="3"
        title="For the account owner and Admins"
        :description="`You are a member of ${accounts.activeAccount.name}. Ask ${admin ? `${admin.name}, an Admin,` : 'the account owner'} for what you need, or to change your role.`"
      />
    </SettingsSection>
  </div>
</template>
