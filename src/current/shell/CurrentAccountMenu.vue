<script setup lang="ts">
// The account button in the bar: the name and number of the account you are in, which opens the accounts
// you can switch to. The new account menu's (docs/current-app/specs/shell.md › Deviations); live has none.
// The bar shows it where there is room; below that, Switch in the menu under the name is the way.
import { ref } from 'vue'
import CurrentAccountList from './CurrentAccountList.vue'
import { useCurrentAccounts } from './accounts'

const props = defineProps<{ accountId: string }>()
const { account } = useCurrentAccounts(() => props.accountId)
const open = ref(false)
</script>

<template>
  <v-menu v-model="open" location="bottom end" offset="8" :close-on-content-click="false">
    <template #activator="{ props: menuProps }">
      <button
        v-bind="menuProps"
        type="button"
        class="cur-account"
        aria-haspopup="dialog"
        :aria-label="`Switch account. You are in ${account.name}, account ${account.id}`"
      >
        <v-icon size="16" class="cur-account__quiet">building-2</v-icon>
        <span class="cur-account__name">{{ account.name }}</span>
        <span class="cur-account__quiet cur-account__number">{{ account.id }}</span>
        <v-icon size="14" class="cur-account__quiet">chevron-down</v-icon>
      </button>
    </template>
    <div class="cur-panel" role="dialog" aria-label="Switch account">
      <CurrentAccountList :account-id="accountId" @close="open = false" />
    </div>
  </v-menu>
</template>

<style scoped lang="scss">
@use './bar-panel';

.cur-account {
  display: inline-flex;
  align-items: center;
  /* Where the bar is full the name gives way, never the buttons after it. */
  min-width: 0;
  gap: var(--mp-space-6);
  height: var(--mp-component-control-height);
  padding-inline: var(--mp-component-listItem-paddingInline);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-full);
  background: var(--surface-primary);
  color: var(--text-primary);
  font: inherit;
  font-size: var(--mp-fontSize-13);
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease);
}

.cur-account:hover {
  border-color: var(--border-hover);
}

.cur-account:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.cur-account__quiet {
  flex-shrink: 0;
  color: var(--muted);
}

.cur-account__number {
  font-variant-numeric: tabular-nums;
}

.cur-account__name {
  /* A measure in characters: a long name is cut here and read in full in the panel. */
  min-width: 0;
  max-width: 25ch;
  overflow: hidden;
  font-weight: var(--mp-fontWeight-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
