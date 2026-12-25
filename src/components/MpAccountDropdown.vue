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
.account-pill {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--mp-space-6);
  height: var(--mp-component-control-height);
  padding-inline: var(--mp-component-listItem-paddingInline);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  appearance: none;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease);
}

.account-pill:hover {
  border-color: var(--border-hover);
}

.account-pill:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.account-pill__icon,
.account-pill__number {
  color: var(--muted);
}

.account-pill__name {
  /* A measure: a long account name is cut here and read in full in the panel. */
  max-width: 200px;
  overflow: hidden;
  font-weight: var(--mp-fontWeight-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-pill__number {
  font-variant-numeric: tabular-nums;
}

.account-panel {
  width: 320px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
}

/* Dark: --surface-primary is the surface this floats over, so the panel is lifted. */
.v-theme--maropostDark .account-panel {
  background: var(--surface-overlay);
}
</style>
