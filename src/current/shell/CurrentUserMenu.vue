<script setup lang="ts">
// The live app's user menu (docs/current-app/specs/shell.md › Top bar › Avatar): identity, Personal,
// Account with the account switcher, the help links, Theme and Sign Out. The rows are this app's
// user-menu rows (_user-menu-rows.scss). Sample identity; the accounts are the live switcher's.
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useAppTheme, type ThemeMode } from '@/composables/useAppTheme'
import { cur } from '../paths'
import { SAMPLE_USER } from '../kit/seed'
import { useTrialAccount } from '../kit/trialAccount'
import { CURRENT_ACCOUNT_ID } from '../paths'

const props = defineProps<{ accountId: string }>()
const router = useRouter()
const { mode, setMode } = useAppTheme()

const LIVE_ACCOUNTS = [
  { id: '2000290', name: 'MMC-MSC-MCC Scooter Village' },
  { id: '2002172', name: 'MRC QA 2026-Aug 001' },
  { id: '1400', name: 'Old Code Cloud-UAT 1400' },
  { id: '116000', name: 'Regular UID Cloud-UAT - 116000' },
]
// An account someone signed up for is on screen as itself: its owner, its name, and a way to end the trial.
const { account: trialAccount, running, exit } = useTrialAccount()
// The switcher lists a running trial from the live accounts too, so there is a way back to it.
const listed = computed(() => trialAccount.value ?? running.value)
const accounts = computed(() => (listed.value ? [{ id: listed.value.id, name: listed.value.name }, ...LIVE_ACCOUNTS] : LIVE_ACCOUNTS))
const user = computed(() => {
  const owner = trialAccount.value?.owner
  if (!trialAccount.value || !owner) return SAMPLE_USER
  return { name: owner.name ?? trialAccount.value.name, email: owner.email, initials: initials(owner.name ?? trialAccount.value.name) }
})
function exitTrial() {
  exit.value?.()
  close()
  void router.push(cur(`/accounts/${CURRENT_ACCOUNT_ID}/dashboard`))
}
// Where each row goes live (docs/current-app/specs/profile.md and the account pages' specs).
const PERSONAL = computed(() => [
  { title: 'Profile', sub: 'View and edit your info', icon: 'user', to: cur('/profile') },
  { title: 'Timezone', sub: 'Manage timezone preferences', icon: 'globe', to: cur('/profile?tab=preferences') },
])
const ACCOUNT_BEFORE = computed(() => [
  { title: 'Account & Billing', sub: 'Company, users, permissions', icon: 'settings', to: cur(`/accounts/${props.accountId}/account-&-billing`) },
  { title: 'Users & Permissions', sub: 'Manage users and permissions', icon: 'users', to: cur(`/accounts/${props.accountId}/users-&-permissions`) },
])
const ACCOUNT_AFTER = computed(() => [
  { title: 'Connections', sub: 'Manage connected services', icon: 'plug', to: cur(`/accounts/${props.accountId}/connections`) },
  { title: 'Process Queue', sub: 'View background processes', icon: 'list-checks', to: cur(`/accounts/${props.accountId}/process-queue`) },
])
const HELP = [
  { title: 'Support', sub: 'Get help and support', icon: 'headset', href: 'https://portal.maropost.com/support' },
  { title: 'Maropost Galaxy', sub: 'Cross-product workspace', icon: 'orbit', href: 'https://galaxy.maropost.com/s/' },
  { title: 'Roadmap', sub: 'Planned product work', icon: 'signpost', href: 'https://www.maropost.com/coming-soon/' },
  { title: 'System Status', sub: 'Trust and availability', icon: 'shield-check', href: 'https://status.maropost.com' },
]

const open = ref(false)
const switcherOpen = ref(false)
const search = ref('')
const account = computed(() => accounts.value.find((a) => a.id === props.accountId) ?? { id: props.accountId, name: `Account ${props.accountId}` })
const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return accounts.value.filter((a) => !q || a.name.toLowerCase().includes(q) || a.id.includes(q))
})
const initials = (name: string) => name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

function close() {
  open.value = false
  switcherOpen.value = false
}

// On a narrow screen the account list takes the menu's place, so the focus goes with it: to Back when
// the list opens, and to the account's row on the way back. Side by side, Back is hidden and the focus stays.
const accountRow = ref<HTMLButtonElement | null>(null)
const backButton = ref<HTMLButtonElement | null>(null)
async function toggleSwitcher() {
  switcherOpen.value = !switcherOpen.value
  await nextTick()
  const target = switcherOpen.value ? backButton.value : accountRow.value
  if (target?.offsetParent) target.focus()
}
function go(to: string) {
  close()
  void router.push(to)
}
function switchTo(id: string) {
  close()
  if (id !== props.accountId) void router.push(cur(`/accounts/${id}/dashboard`))
}
</script>

<template>
  <v-menu v-model="open" location="bottom end" offset="8" :close-on-content-click="false" @update:model-value="(v: boolean) => !v && (switcherOpen = false)">
    <template #activator="{ props: menuProps }">
      <button v-bind="menuProps" type="button" class="cur-avatar" aria-label="Open user menu">
        <span aria-hidden="true">{{ user.initials }}</span>
      </button>
    </template>

    <div class="cur-user-wrap" :class="{ 'cur-user-wrap--switching': switcherOpen }">
      <div v-if="switcherOpen" class="cur-user-card cur-user-card--switcher">
        <div class="um-section cur-user-back">
          <button ref="backButton" type="button" class="um-item" @click="toggleSwitcher">
            <v-icon class="um-item__icon" size="20">chevron-left</v-icon>
            <div class="um-item__body"><div class="um-item__title">Back</div></div>
          </button>
        </div>
        <div class="um-subheader">All accounts</div>
        <div class="px-3 pb-2">
          <v-text-field
            v-model="search"
            prepend-inner-icon="search"
            placeholder="Search accounts..."
            aria-label="Search accounts"
            density="compact"
            hide-details
          />
        </div>
        <div class="um-section um-section--last">
          <button
            v-for="entry in filtered"
            :key="entry.id"
            type="button"
            class="um-item"
            :class="{ 'um-item--active': entry.id === accountId }"
            :aria-pressed="entry.id === accountId"
            @click="switchTo(entry.id)"
          >
            <v-avatar size="28" variant="tonal" color="primary" rounded="lg" class="um-item__avatar flex-shrink-0">{{ initials(entry.name) }}</v-avatar>
            <div class="um-item__body">
              <div class="um-item__title">{{ entry.name }}</div>
              <div class="um-item__sub">Account #{{ entry.id }}</div>
            </div>
            <v-icon v-if="entry.id === accountId" size="16" color="primary" class="ml-auto">check</v-icon>
          </button>
          <div class="um-item__sub px-3 py-2">Loading...</div>
        </div>
      </div>

      <div class="cur-user-card cur-user-card--menu">
        <div class="cur-user-head">
          <span class="cur-avatar cur-avatar--lg" aria-hidden="true">{{ user.initials }}</span>
          <div class="min-width-0">
            <div class="cur-user-head__name">{{ user.name }}</div>
            <div class="um-item__sub">{{ user.email }}</div>
          </div>
        </div>
        <div class="um-divider" />

        <div class="um-section">
          <div class="um-subheader">Personal</div>
          <button v-for="row in PERSONAL" :key="row.title" type="button" class="um-item" @click="go(row.to)">
            <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
            <div class="um-item__body"><div class="um-item__title">{{ row.title }}</div><div class="um-item__sub">{{ row.sub }}</div></div>
          </button>
        </div>
        <div class="um-divider" />

        <div class="um-section">
          <div class="um-subheader">Account</div>
          <button v-for="row in ACCOUNT_BEFORE" :key="row.title" type="button" class="um-item" @click="go(row.to)">
            <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
            <div class="um-item__body"><div class="um-item__title">{{ row.title }}</div><div class="um-item__sub">{{ row.sub }}</div></div>
          </button>
          <button ref="accountRow" type="button" class="um-item" :aria-expanded="switcherOpen" @click="toggleSwitcher">
            <v-avatar size="28" variant="tonal" color="primary" rounded="lg" class="um-item__avatar flex-shrink-0">{{ initials(account.name) }}</v-avatar>
            <div class="um-item__body"><div class="um-item__title">{{ account.name }}</div><div class="um-item__sub">Account #{{ account.id }}</div></div>
            <v-icon size="16" class="ml-auto">chevron-right</v-icon>
          </button>
          <button v-for="row in ACCOUNT_AFTER" :key="row.title" type="button" class="um-item" @click="go(row.to)">
            <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
            <div class="um-item__body"><div class="um-item__title">{{ row.title }}</div><div class="um-item__sub">{{ row.sub }}</div></div>
          </button>
        </div>
        <div class="um-divider" />

        <div class="um-section">
          <a v-for="row in HELP" :key="row.title" :href="row.href" target="_blank" rel="noopener noreferrer" class="um-item">
            <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
            <div class="um-item__body"><div class="um-item__title">{{ row.title }}</div><div class="um-item__sub">{{ row.sub }}</div></div>
          </a>
          <div class="um-item">
            <v-icon class="um-item__icon" size="20">sun-moon</v-icon>
            <div class="um-item__body"><div class="um-item__title">Theme</div><div class="um-item__sub">Toggle light or dark mode</div></div>
            <MpSegmentedControl
              :model-value="mode"
              ariaLabel="Theme"
              class="ml-auto"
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
            <div class="um-item__body"><div class="um-item__title">Exit trial session</div><div class="um-item__sub">Removes this trial account</div></div>
          </button>
          <button type="button" class="um-item" @click="close">
            <v-icon class="um-item__icon" size="20">log-out</v-icon>
            <div class="um-item__body"><div class="um-item__title">Sign Out</div></div>
          </button>
        </div>
      </div>
    </div>
  </v-menu>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';

.min-width-0 {
  min-width: 0;
}

.cur-avatar {
  display: inline-flex;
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
  flex-shrink: 0;
}

.cur-user-wrap {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
}

.cur-user-card {
  width: var(--mp-component-menu-panelWidth);
  max-width: 100%;
  max-height: calc(100vh - var(--mp-space-80));
  overflow-y: auto;
  background: var(--surface-primary);
  color: var(--on-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  box-shadow: var(--elevation-overlay);
}

.cur-user-card--switcher {
  width: var(--mp-component-toolbar-searchWidth);
  padding-top: var(--mp-space-8);
}

.cur-user-back {
  display: none;
}

/* No room for both side by side: the account list takes the menu's place, with a way back. */
@media (max-width: $mp-layout-breakpointCompact) {
  .cur-user-card--switcher {
    width: var(--mp-component-menu-panelWidth);
  }

  .cur-user-back {
    display: block;
  }

  .cur-user-wrap--switching .cur-user-card--menu {
    display: none;
  }
}

.cur-user-head {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
  padding: var(--mp-space-16);
}

.cur-user-head__name {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
