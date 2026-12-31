<script setup lang="ts">
// The account button in the app bar: the name and number of the account you are in, which opens
// the accounts you can switch to. On a computer only: on a tablet or a phone the account card at
// the top of the menu under your name (MpUserDropdown) is where you switch.
import { ref } from 'vue'
import { useAccountsStore, type Account } from '@/stores/useAccounts'
import AccountSwitchList from '@/components/account/AccountSwitchList.vue'

defineOptions({ inheritAttrs: false })

defineProps<{
  /** The accounts listed. Defaults to every account. */
  accounts?: Account[]
}>()

const store = useAccountsStore()
const open = ref(false)
</script>

<template>
  <v-menu v-model="open" location="bottom end" offset="8" :close-on-content-click="false">
    <template #activator="{ props: menuProps }">
      <button
        v-bind="{ ...$attrs, ...menuProps }"
        type="button"
        class="account-pill"
        aria-haspopup="dialog"
        :aria-label="`Switch account. You are in ${store.activeAccount.name}, account ${store.activeId}`"
      >
        <v-icon size="16" class="account-pill__icon">building-2</v-icon>
        <span class="account-pill__name">{{ store.activeAccount.name }}</span>
        <span class="account-pill__number">{{ store.activeId }}</span>
        <v-icon size="14" class="account-pill__icon">chevron-down</v-icon>
      </button>
    </template>
    <div class="account-panel" role="dialog" aria-label="Switch account">
      <AccountSwitchList :accounts="accounts" @close="open = false" />
    </div>
  </v-menu>
</template>

<style scoped lang="scss">
@use '../styles/account-pill';
</style>
