<script setup lang="ts">
// The menu under the name, in the new account menu's shape (docs/current-app/specs/shell.md › Deviations):
// who you are, the account you are in with a way to switch, this account's pages with Settings among them,
// your own, and Sign Out. The rows keep live's names, so a row and the page it opens say the same thing.
// Help is in CurrentHelpMenu.
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useAppTheme, type ThemeMode } from '@/composables/useAppTheme'
import CurrentAccountList from './CurrentAccountList.vue'
import { useCurrentAccounts } from './accounts'
import { useTrialAccount } from '../kit/trialAccount'
import { CURRENT_ACCOUNT_ID, cur } from '../paths'

const props = defineProps<{ accountId: string }>()
const router = useRouter()
const { mode, setMode } = useAppTheme()
const { account, user } = useCurrentAccounts(() => props.accountId)

const { exit } = useTrialAccount()
function exitTrial() {
  exit.value?.()
  close()
  void router.push(cur(`/accounts/${CURRENT_ACCOUNT_ID}/dashboard`))
}

// Where each row goes live (docs/current-app/specs/profile.md and the account pages' specs).
const ACCOUNT_PAGES = computed(() => [
  { title: 'Account & Billing', icon: 'credit-card', to: cur(`/accounts/${props.accountId}/account-&-billing`) },
  { title: 'Users & Permissions', icon: 'users', to: cur(`/accounts/${props.accountId}/users-&-permissions`) },
  { title: 'Connections', icon: 'plug', to: cur(`/accounts/${props.accountId}/connections`) },
  { title: 'Process Queue', icon: 'list-checks', to: cur(`/accounts/${props.accountId}/process-queue`) },
  { title: 'All Settings', icon: 'settings', to: cur(`/accounts/${props.accountId}/settings`) },
])
const YOUR_PAGES = [
  { title: 'Profile', icon: 'user', to: cur('/profile') },
  { title: 'Timezone', icon: 'globe', to: cur('/profile?tab=preferences') },
]

const open = ref(false)
const switcherOpen = ref(false)
function close() {
  open.value = false
  switcherOpen.value = false
}

// The focus goes with the account list: to Back where it shows (a narrow screen, where the list takes the
// menu's place), else to the search, and to Switch on the way back.
const switchButton = ref<HTMLButtonElement | null>(null)
const switcher = ref<HTMLElement | null>(null)
async function toggleSwitcher() {
  switcherOpen.value = !switcherOpen.value
  await nextTick()
  if (!switcherOpen.value) return switchButton.value?.focus()
  const controls = [...(switcher.value?.querySelectorAll<HTMLElement>('button, input') ?? [])]
  controls.find((control) => control.offsetParent)?.focus()
}
</script>

<template>
  <v-menu v-model="open" location="bottom end" offset="8" :close-on-content-click="false" @update:model-value="(v: boolean) => !v && (switcherOpen = false)">
    <template #activator="{ props: menuProps }">
      <button v-bind="menuProps" type="button" class="cur-avatar" aria-label="Open user menu" aria-haspopup="dialog">
        <span aria-hidden="true">{{ user.initials }}</span>
      </button>
    </template>

    <div class="cur-user-wrap" :class="{ 'cur-user-wrap--switching': switcherOpen }" role="dialog" aria-label="User menu">
      <div v-if="switcherOpen" ref="switcher" class="cur-panel">
        <div class="um-section cur-user-back">
          <button type="button" class="um-item" @click="toggleSwitcher">
            <v-icon class="um-item__icon" size="20">chevron-left</v-icon>
            <span class="um-item__body um-item__title">Back</span>
          </button>
        </div>
        <CurrentAccountList :account-id="accountId" @close="close" />
      </div>

      <div class="cur-panel cur-user-menu">
        <div class="cur-user-head">
          <span class="cur-avatar cur-avatar--lg" aria-hidden="true">{{ user.initials }}</span>
          <div class="min-width-0">
            <div class="cur-user-head__name">{{ user.name }}</div>
            <div class="um-item__sub cur-user-head__email">{{ user.email }}</div>
          </div>
        </div>

        <button ref="switchButton" type="button" class="cur-user-account" :aria-expanded="switcherOpen" @click="toggleSwitcher">
          <v-icon class="um-item__icon" size="20">building-2</v-icon>
          <span class="um-item__body">
            <span class="um-item__title d-block">{{ account.name }}</span>
            <span class="um-item__sub d-block">Account #{{ account.id }}</span>
          </span>
          <span class="cur-user-account__switch">Switch <v-icon size="14">chevron-right</v-icon></span>
        </button>
        <div class="um-divider" />

        <div class="um-section">
          <div class="um-subheader">This account</div>
          <router-link v-for="row in ACCOUNT_PAGES" :key="row.title" class="um-item" :to="row.to" @click="close">
            <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
            <span class="um-item__body um-item__title">{{ row.title }}</span>
          </router-link>
        </div>
        <div class="um-divider" />

        <div class="um-section">
          <div class="um-subheader">You</div>
          <router-link v-for="row in YOUR_PAGES" :key="row.title" class="um-item" :to="row.to" @click="close">
            <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
            <span class="um-item__body um-item__title">{{ row.title }}</span>
          </router-link>
          <div class="um-item cur-user-theme">
            <v-icon class="um-item__icon" size="20">sun-moon</v-icon>
            <span class="um-item__body um-item__title">Theme</span>
            <MpSegmentedControl
              :model-value="mode"
              size="sm"
              ariaLabel="Theme"
              :items="[
                { value: 'light', icon: 'sun', label: 'Light theme' },
                { value: 'dark', icon: 'moon', label: 'Dark theme' },
              ]"
              @update:model-value="(v) => { if (v) setMode(v as ThemeMode) }"
            />
          </div>
        </div>
        <div class="um-divider" />

        <div class="um-section um-section--last">
          <button v-if="exit" type="button" class="um-item" @click="exitTrial">
            <v-icon class="um-item__icon" size="20">door-open</v-icon>
            <span class="um-item__body">
              <span class="um-item__title d-block">Exit trial session</span>
              <span class="um-item__sub d-block">Removes this trial account</span>
            </span>
          </button>
          <button type="button" class="um-item um-item--danger" @click="close">
            <v-icon class="um-item__icon" size="20">log-out</v-icon>
            <span class="um-item__body um-item__title">Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  </v-menu>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';
@use './bar-panel';

.min-width-0 {
  min-width: 0;
}

.cur-avatar {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  border: 0;
  border-radius: var(--r-pill);
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  cursor: pointer;
}

.cur-avatar:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.cur-avatar--lg {
  width: var(--mp-space-48);
  height: var(--mp-space-48);
  font-size: var(--mp-fontSize-16);
  cursor: default;
}

.cur-user-wrap {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
}

.cur-user-menu {
  width: var(--mp-component-menu-panelWidth);
}

/* One-line rows are menu rows: denser than a page's. */
.cur-user-menu .um-section > .um-item {
  min-height: var(--mp-component-menu-itemHeight);
  padding-block: var(--mp-component-menu-itemPaddingBlock);
}

.cur-user-back {
  display: none;
}

/* No room for both side by side: the account list takes the menu's place, with a way back. */
@media (max-width: $mp-layout-breakpointCompact) {
  .cur-user-wrap .cur-panel {
    width: var(--mp-component-menu-panelWidth);
  }

  .cur-user-back {
    display: block;
    border-bottom: 1px solid var(--border-subtle);
  }

  .cur-user-wrap--switching .cur-user-menu {
    display: none;
  }
}

.cur-user-head {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
  padding: var(--mp-space-16) var(--mp-component-card-padding) var(--mp-space-12);
}

.cur-user-head__name {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
}

.cur-user-head__name,
.cur-user-head__email {
  overflow-wrap: anywhere;
}

/* The account you are in, as one button that opens the others. */
.cur-user-account {
  display: flex;
  align-items: center;
  gap: var(--mp-component-listItem-gap);
  width: calc(100% - 2 * var(--mp-space-12));
  margin: 0 var(--mp-space-12) var(--mp-space-12);
  padding: var(--mp-space-10) var(--mp-space-12);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease);
}

.cur-user-account:hover,
.cur-user-account[aria-expanded='true'] {
  border-color: var(--border-hover);
}

.cur-user-account:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.cur-user-account .um-item__title {
  font-weight: var(--mp-fontWeight-semibold);
}

.cur-user-account__switch {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--mp-space-2);
  color: var(--accent-default);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

/* Not a button: the switch in it is. */
.cur-user-theme {
  cursor: default;
}

.cur-user-theme:hover {
  background: none;
}

.cur-user-theme:active {
  transform: none;
}
</style>
