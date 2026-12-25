<script setup lang="ts">
// The menu under your name, the same in every product and every account (One account menu
// proposal, December 2026): who you are, which account you are in and a way to switch, the
// account's own pages, your own settings, and Sign out. Its items never follow the account's
// products or the role: a page that a member may not change says so, and who to ask. Help is
// in MpHelpMenu. Store-driven like MpNotificationsMenu: it reads the active account, the
// visitor's profile and the theme itself.
//
// `#extra` is a place before Sign out for rows the app adds (AppBar puts its demo controls
// there). It receives `close`, which closes the menu.
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { roleIn, useAccountsStore, type Account } from '@/stores/useAccounts'
import { LANGUAGES, LANGUAGE_NOTE, useUserProfile, type LanguageCode } from '@/stores/useUserProfile'
import { forgetStartChoice } from '@/visitor/startChoice'
import { useAppTheme, type ThemeChoice } from '@/composables/useAppTheme'
import { useToast } from '@/composables/useToast'
import { commandKey } from '@/utils/commandKey'
import AccountSwitchList from '@/components/account/AccountSwitchList.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'

defineProps<{
  /** The accounts the switcher lists. Defaults to every account. */
  accounts?: Account[]
}>()
/** "Find any page or setting": the app opens its search. */
const emit = defineEmits<{ find: [] }>()

const toast = useToast()
const router = useRouter()
const accountsStore = useAccountsStore()
const profileStore = useUserProfile()
const { choice, setMode } = useAppTheme()

// Identity follows the active account. Accounts created by a signup carry an
// `owner`; the seed accounts have none, and there the person signed in is the
// visitor: whoever opened the link (useUserProfile). Initials come from a
// supplied name only — never from the email address. A visitor has no email,
// and none is made up; a guest gets a person icon in place of initials.
const owner = computed(() => accountsStore.activeAccount.owner ?? null)
const userName = computed(() => (owner.value ? (owner.value.name ?? owner.value.email) : profileStore.displayName))
const userInitials = computed(() => (owner.value ? initialsOf(owner.value.name) : profileStore.initials))
const userEmail = computed(() => owner.value?.email ?? '')
const userAvatarUrl = computed(() => (owner.value ? '' : profileStore.avatarUrl))

function initialsOf(name: string | null): string {
  if (!name) return ''
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('')
}

const activeAccount = computed(() => accountsStore.activeAccount)
const page = (name: string) => ({ name, params: { accountId: accountsStore.activeId } })

const ACCOUNT_PAGES = [
  { title: 'Account & billing', icon: 'credit-card', route: 'Billing' },
  { title: 'Users & roles', icon: 'users', route: 'SettingsUsersPermissions' },
  { title: 'API keys', icon: 'key-round', route: 'SettingsApiKeys' },
  { title: 'Integrations', icon: 'plug', route: 'SettingsIntegrations' },
  { title: 'Background jobs', icon: 'list-checks', route: 'SettingsBackgroundJobs' },
  { title: 'All settings', icon: 'settings', route: 'Settings' },
]
const YOUR_PAGES = [
  { title: 'Profile & security', icon: 'user', route: 'SettingsGeneral', aside: '' },
  { title: 'Preferences', icon: 'sliders-horizontal', route: 'SettingsNotifications', aside: 'Time zone, alerts' },
]

const userMenuOpen = ref(false)
// One side panel: the account list or the language list, never both. On a narrow screen it
// takes the menu's place, with Back above it.
const sidePanel = ref<'accounts' | 'language' | null>(null)
const sideCard = ref<HTMLElement | null>(null)
let openedFrom: HTMLElement | null = null

/** The focus goes with the panel: to Back where it shows, else to the panel's first control, and back again. */
async function toggleSidePanel(panel: 'accounts' | 'language', event: MouseEvent) {
  sidePanel.value = sidePanel.value === panel ? null : panel
  openedFrom = event.currentTarget as HTMLElement
  await nextTick()
  const controls = [...(sideCard.value?.querySelectorAll<HTMLElement>('button, input') ?? [])]
  controls.find((control) => control.offsetParent)?.focus()
}
async function closeSidePanel() {
  sidePanel.value = null
  await nextTick()
  openedFrom?.focus()
}

function closeUserMenu() {
  userMenuOpen.value = false
}
watch(userMenuOpen, (open) => {
  if (!open) sidePanel.value = null
})

function find() {
  closeUserMenu()
  emit('find')
}

/** "Not you?" / "Add your name": forget the visitor's name and open Da Vinci, whose first screen asks for it. */
function askNameAgain() {
  profileStore.clearName()
  forgetStartChoice()
  closeUserMenu()
  router.push(page('DaVinciExperience'))
}

// The menu stays open so the Language row shows the new choice.
function chooseLanguage(code: LanguageCode) {
  profileStore.setLanguage(code)
  void closeSidePanel()
  toast.success(`Language set to ${profileStore.currentLanguage.label}. ${LANGUAGE_NOTE}`)
}

/** The sign-in page is a static page beside the app, so this leaves the app. */
function signOut() {
  window.location.href = '/main-landing/login.html'
}
</script>

<template>
  <v-menu v-model="userMenuOpen" location="bottom end" offset="8" :close-on-content-click="false">
    <template #activator="{ props }">
      <button
        v-bind="props"
        type="button"
        aria-label="Open user menu"
        aria-haspopup="dialog"
        class="user-pill"
      >
        <v-avatar size="26" class="user-pill__avatar">
          <v-img v-if="userAvatarUrl" :src="userAvatarUrl" :alt="userName" cover>
            <template #placeholder>
              <div class="user-avatar-fallback user-avatar-fallback--sm">{{ userInitials }}</div>
            </template>
            <template #error>
              <div class="user-avatar-fallback user-avatar-fallback--sm">{{ userInitials }}</div>
            </template>
          </v-img>
          <div v-else class="user-avatar-fallback user-avatar-fallback--sm" aria-hidden="true">
            <span v-if="userInitials">{{ userInitials }}</span>
            <v-icon v-else size="14">user</v-icon>
          </div>
        </v-avatar>
      </button>
    </template>
      <div class="um-cascade-wrap" :class="{ 'um-cascade-wrap--open': sidePanel }">
        <div v-if="sidePanel" ref="sideCard" class="um-cascade-card">
          <div class="um-section um-back">
            <button type="button" class="um-item" @click="closeSidePanel">
              <v-icon class="um-item__icon" size="20">chevron-left</v-icon>
              <span class="um-item__body um-item__title">Back</span>
            </button>
          </div>
          <AccountSwitchList v-if="sidePanel === 'accounts'" :accounts="accounts" @close="closeUserMenu" />
          <div v-else class="um-section">
            <div class="um-subheader">Language</div>
            <button
              v-for="entry in LANGUAGES"
              :key="entry.code"
              type="button"
              class="um-item"
              :class="{ 'um-item--active': entry.code === profileStore.language }"
              :aria-pressed="entry.code === profileStore.language"
              :lang="entry.code"
              @click="chooseLanguage(entry.code)"
            >
              <span class="um-item__body">
                <span class="um-item__title d-block">{{ entry.label }}</span>
                <span class="um-item__sub d-block" lang="en">{{ entry.english }}</span>
              </span>
              <v-icon v-if="entry.code === profileStore.language" size="16" color="primary">check</v-icon>
            </button>
          </div>
        </div>

        <div class="user-menu-card">
          <div class="um-header">
            <v-avatar size="40" class="flex-shrink-0">
              <v-img v-if="userAvatarUrl" :src="userAvatarUrl" :alt="userName" cover>
                <template #placeholder>
                  <div class="user-avatar-fallback">{{ userInitials }}</div>
                </template>
                <template #error>
                  <div class="user-avatar-fallback">{{ userInitials }}</div>
                </template>
              </v-img>
              <div v-else class="user-avatar-fallback" aria-hidden="true">
                <span v-if="userInitials">{{ userInitials }}</span>
                <v-icon v-else size="20">user</v-icon>
              </div>
            </v-avatar>
            <div class="um-header__info">
              <div class="um-header__name">{{ userName }}</div>
              <!-- An owner without a name shows the email as the name; don't print it twice. -->
              <div v-if="userEmail && userEmail !== userName" class="um-header__email">{{ userEmail }}</div>
              <!-- The visitor's own name, and the way to change it: Da Vinci asks again. -->
              <button v-if="!owner" type="button" class="mp-link um-header__notyou" @click="askNameAgain">
                {{ profileStore.isGuest ? 'Add your name' : 'Not you?' }}
              </button>
            </div>
          </div>

          <button
            type="button"
            class="um-account-trigger"
            :aria-expanded="sidePanel === 'accounts'"
            @click.stop="toggleSidePanel('accounts', $event)"
          >
            <v-icon class="um-item__icon" size="20">building-2</v-icon>
            <span class="um-item__body">
              <span class="um-item__title d-block">{{ activeAccount.name }}</span>
              <span class="um-item__sub d-block">Account {{ activeAccount.id }} · {{ roleIn(activeAccount) }}</span>
            </span>
            <span class="um-account-trigger__switch">Switch <v-icon size="14">chevron-right</v-icon></span>
          </button>

          <div class="um-divider" />

          <div class="um-section">
            <div class="um-subheader">This account</div>
            <RouterLink v-for="entry in ACCOUNT_PAGES" :key="entry.route" class="um-item" :to="page(entry.route)" @click="closeUserMenu">
              <v-icon class="um-item__icon" size="20">{{ entry.icon }}</v-icon>
              <span class="um-item__body um-item__title">{{ entry.title }}</span>
            </RouterLink>
          </div>

          <div class="um-divider" />

          <div class="um-section">
            <div class="um-subheader">You</div>
            <RouterLink v-for="entry in YOUR_PAGES" :key="entry.route" class="um-item" :to="page(entry.route)" @click="closeUserMenu">
              <v-icon class="um-item__icon" size="20">{{ entry.icon }}</v-icon>
              <span class="um-item__body um-item__title">{{ entry.title }}</span>
              <span v-if="entry.aside" class="um-item__aside">{{ entry.aside }}</span>
            </RouterLink>
            <button
              type="button"
              class="um-item um-language-trigger"
              :class="{ 'um-item--active': sidePanel === 'language' }"
              :aria-expanded="sidePanel === 'language'"
              @click.stop="toggleSidePanel('language', $event)"
            >
              <v-icon class="um-item__icon" size="20">languages</v-icon>
              <span class="um-item__body um-item__title">Language</span>
              <span class="um-item__aside">{{ profileStore.currentLanguage.label }}</span>
              <v-icon size="16" class="um-item__icon">chevron-right</v-icon>
            </button>
            <div class="um-item um-look">
              <v-icon class="um-item__icon" size="20">sun-moon</v-icon>
              <span class="um-item__body um-item__title">Look</span>
              <MpSegmentedControl
                :model-value="choice"
                size="sm"
                ariaLabel="Look"
                :items="[
                  { value: 'light', icon: 'sun', label: 'Light' },
                  { value: 'dark', icon: 'moon', label: 'Dark' },
                  { value: 'auto', label: 'Auto' },
                ]"
                @update:model-value="(picked) => { if (picked) setMode(picked as ThemeChoice) }"
              />
            </div>
          </div>

          <div class="um-divider" />

          <div class="um-section um-section--last">
            <button type="button" class="um-item" @click="find">
              <v-icon class="um-item__icon" size="20">search</v-icon>
              <span class="um-item__body um-item__title">Find any page or setting</span>
              <kbd class="um-kbd">{{ commandKey('K') }}</kbd>
            </button>
            <slot name="extra" :close="closeUserMenu" />
            <button type="button" class="um-item um-item--danger" @click="signOut">
              <v-icon class="um-item__icon" size="20">log-out</v-icon>
              <span class="um-item__body um-item__title">Sign out</span>
            </button>
          </div>
        </div>
      </div>
  </v-menu>
</template>

<style scoped lang="scss">
@use '../styles/user-menu-rows';

/* ── User pill ──────────────────────────────────── */
/* Avatar-only trigger — the menu carries the identity details. */
.user-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  padding: 0;
  border: 0;
  border-radius: var(--mp-radius-full);
  background: transparent;
  /* Resting ring separates the avatar from the bar and signals it's a control. */
  box-shadow: 0 0 0 1px var(--border-default);
  cursor: pointer;
  font: inherit;
  appearance: none;
  transition: box-shadow var(--dur-fast) var(--ease);
}

.user-pill:hover {
  box-shadow: 0 0 0 3px var(--border-hover);
}

.user-pill:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  box-shadow: none;
}

.user-pill__avatar {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-bold);
  color: var(--accent-fg) !important;
}

.user-avatar-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-bold);
}

.user-avatar-fallback--sm {
  font-size: var(--mp-fontSize-12);
}

/* ── Profile dropdown ───────────────────────────── */
.um-cascade-wrap {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
}

.um-cascade-card {
  width: 320px;
  background: var(--surface-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  box-shadow: var(--elevation-overlay);
  overflow: hidden;
  max-height: 90vh;
  overflow-y: auto;
}

/* Dark mode: see .assistant-menu-card override above for context. */
.v-theme--maropostDark .um-cascade-card {
  background: var(--surface-overlay);
}

.user-menu-card {
  width: 360px;
  background: var(--surface-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  box-shadow: var(--elevation-overlay);
  overflow: hidden;
  max-height: 90vh;
  overflow-y: auto;
}

/* Dark mode: see .assistant-menu-card override above for context. */
.v-theme--maropostDark .user-menu-card {
  background: var(--surface-overlay);
}

.um-header {
  display: flex;
  align-items: center;
  gap: var(--mp-component-listItem-gap);
  padding: var(--mp-space-16) var(--mp-component-card-padding) var(--mp-space-12);
}

.um-header__info {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
  min-width: 0;
}

.um-header__name {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.3;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.um-header__email {
  font-size: var(--mp-fontSize-13);
  color: var(--muted);
  overflow-wrap: anywhere;
}

/* A link that is a button: it asks for the visitor's name again, on the Da Vinci page. */
.um-header__notyou {
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  cursor: pointer;
}

/* The account you are in, as one button that opens the others. */
.um-account-trigger {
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

.um-account-trigger:hover,
.um-account-trigger[aria-expanded='true'] {
  border-color: var(--border-hover);
}

.um-account-trigger:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.um-account-trigger .um-item__title {
  font-weight: var(--mp-fontWeight-semibold);
}

.um-account-trigger__switch {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--mp-space-2);
  color: var(--accent-default);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}

/* One-line rows are menu rows: denser than a page's. */
.user-menu-card .um-section > .um-item {
  min-height: var(--mp-component-menu-itemHeight);
  padding-block: var(--mp-component-menu-itemPaddingBlock);
}

/* Not a button: the switch in it is. */
.um-look {
  cursor: default;
}

.um-look:hover {
  background: none;
}

.um-look:active {
  transform: none;
}

/* Side by side there is no way back to show; on a narrow screen the panel takes the menu's place. */
.um-back {
  display: none;
}

@media (max-width: $mp-layout-breakpointCompact) {
  .um-back {
    display: block;
    border-bottom: 1px solid var(--border-subtle);
  }

  .um-cascade-wrap--open .user-menu-card {
    display: none;
  }

  /* No keyboard to press it on. */
  .user-menu-card .um-kbd {
    display: none;
  }

  .um-cascade-card,
  .user-menu-card {
    width: min(360px, calc(100vw - var(--mp-space-24)));
  }
}
</style>
