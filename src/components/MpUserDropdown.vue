<script setup lang="ts">
// The user menu: an avatar that opens who is signed in, their own settings, the account and its
// switcher, the theme, and Sign Out. It was part of AppBar; it is the last part of the bar
// (MpHeader's #end). Store-driven like MpNotificationsMenu: it reads the active account, the
// visitor's profile and the theme itself.
//
// `#extra` is a place before Sign Out for rows the app adds (AppBar puts its demo controls
// there). It receives `close`, which closes the menu.
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAccountsStore, type Account } from '@/stores/useAccounts'
import { LANGUAGES, LANGUAGE_NOTE, useUserProfile, type LanguageCode } from '@/stores/useUserProfile'
import { forgetStartChoice } from '@/visitor/startChoice'
import { useAppTheme, type ThemeMode } from '@/composables/useAppTheme'
import { useToast } from '@/composables/useToast'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'

const { accounts: accountsProp } = defineProps<{
  /** The accounts the switcher lists. Defaults to every account. */
  accounts?: Account[]
}>()

const toast = useToast()
const router = useRouter()
const accountsStore = useAccountsStore()
const profileStore = useUserProfile()
const { mode, setMode } = useAppTheme()

const themeToggleValue = computed({
  get: () => mode.value,
  set: (value: ThemeMode) => setMode(value),
})

// Identity follows the active account. Accounts created by a signup carry an
// `owner`; the seed accounts have none, and there the person signed in is the
// visitor: whoever opened the link (useUserProfile). Initials come from a
// supplied name only — never from the email address. A visitor has no email,
// and none is made up; a guest gets a person icon in place of initials.
const owner = computed(() => accountsStore.activeAccount.owner ?? null)
const userName = computed(() => (owner.value ? (owner.value.name ?? owner.value.email) : profileStore.displayName))
const userInitials = computed(() => (owner.value ? initialsOf(owner.value.name) : profileStore.initials))
const userEmail = computed(() => owner.value?.email ?? '')
const userRole = computed(() => owner.value?.role ?? 'Super Admin')
const userAvatarUrl = computed(() => (owner.value ? '' : profileStore.avatarUrl))

function initialsOf(name: string | null): string {
  if (!name) return ''
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('')
}

const currentAccountId = computed(() => accountsStore.activeId)
const settingsRoute = computed(() => ({ name: 'Settings' as const, params: { accountId: currentAccountId.value } }))
const billingRoute = computed(() => ({ name: 'Billing' as const, params: { accountId: currentAccountId.value } }))
const profileRoute = computed(() => ({ name: 'SettingsGeneral' as const, params: { accountId: currentAccountId.value } }))
const whatsNewRoute = computed(() => ({ name: 'WhatsNew' as const, params: { accountId: currentAccountId.value } }))

const accounts = computed(() => accountsProp ?? accountsStore.accounts)
const activeAccountId = computed(() => accountsStore.activeId)

const accountSearch = ref('')
const sortedFilteredAccounts = computed(() => {
  const sorted = [...accounts.value].sort((a, b) => a.name.localeCompare(b.name))
  const query = accountSearch.value.trim().toLowerCase()
  if (!query) return sorted
  return sorted.filter((a) => a.name.toLowerCase().includes(query))
})

const activeAccount = computed(() => accountsStore.activeAccount)

const AVATAR_PALETTE = [
  'primary', 'secondary', 'info', 'success', 'warning', 'error',
] as const

function accountColor(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length] ?? 'primary'
}

const userMenuOpen = ref(false)
// The user menu has one side panel; it shows the account list or the language list, never both.
const sidePanel = ref<'accounts' | 'language' | null>(null)
const switchAccountOpen = computed(() => sidePanel.value === 'accounts')
const languageOpen = computed(() => sidePanel.value === 'language')

function toggleSidePanel(panel: 'accounts' | 'language') {
  sidePanel.value = sidePanel.value === panel ? null : panel
}

function closeUserMenu() {
  userMenuOpen.value = false
  sidePanel.value = null
  accountSearch.value = ''
}

/** "Not you?" / "Add your name": forget the visitor's name and open Da Vinci, whose first screen asks for it. */
function askNameAgain() {
  profileStore.clearName()
  forgetStartChoice()
  closeUserMenu()
  router.push({ name: 'DaVinciExperience', params: { accountId: currentAccountId.value } })
}

watch(userMenuOpen, (open) => {
  if (!open) {
    sidePanel.value = null
    accountSearch.value = ''
  }
})

// A v-menu that stays open on content click cancels Enter, which leaves its buttons reachable
// but only operable with Space. This gives Enter back to the user menu's buttons.
function activateOnEnter(event: KeyboardEvent) {
  const button = (event.target as HTMLElement).closest('button')
  if (!button || button.disabled) return
  event.preventDefault()
  button.click()
}

// The menu stays open so the Language row shows the new choice.
function chooseLanguage(code: LanguageCode) {
  profileStore.setLanguage(code)
  sidePanel.value = null
  toast.success(`Language set to ${profileStore.currentLanguage.label}. ${LANGUAGE_NOTE}`)
}

function switchAccount(id: string) {
  accountsStore.switchTo(id)
  closeUserMenu()
  // Reflect the chosen account in the URL so it stays the source of truth for
  // gating; keep the current page, swapping only the accountId.
  const current = router.currentRoute.value
  if (current.name && current.params.accountId && current.params.accountId !== id) {
    router
      .push({ name: current.name, params: { ...current.params, accountId: id }, query: current.query })
      .catch(() => router.push({ name: 'DaVinciAI', params: { accountId: id } }))
  }
}

function openStub(label: string) {
  toast.info(`${label} is not available yet.`)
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
      <div class="um-cascade-wrap" @keydown.enter="activateOnEnter">
        <div v-if="switchAccountOpen" class="um-cascade-card">
          <div class="um-cascade-card__header">All accounts</div>
          <div class="um-switch-search">
            <v-icon size="16" class="um-account-search__icon">search</v-icon>
            <input
              v-model="accountSearch"
              type="text"
              class="um-account-search__input"
              placeholder="Search accounts…"
              aria-label="Filter accounts"
            />
          </div>
          <div class="um-switch-list">
            <button
              v-for="account in sortedFilteredAccounts"
              :key="account.id"
              type="button"
              class="um-item"
              :class="{ 'um-item--active': account.id === activeAccountId }"
              :aria-pressed="account.id === activeAccountId"
              @click="switchAccount(account.id)"
            >
              <v-avatar size="28" variant="tonal" :color="accountColor(account.id)" class="flex-shrink-0 um-item__avatar">
                {{ account.name.slice(0, 2).toUpperCase() }}
              </v-avatar>
              <div class="um-item__body">
                <div class="um-item__title">{{ account.name }}</div>
                <div class="um-item__sub">Account #{{ account.id }}</div>
              </div>
              <v-icon v-if="account.id === activeAccountId" size="16" color="primary" class="ml-auto">check-circle-2</v-icon>
            </button>
            <div v-if="sortedFilteredAccounts.length === 0" class="um-account-empty">
              No accounts match "{{ accountSearch.trim() }}"
            </div>
          </div>
          <div class="um-divider" />
          <!-- A section, so the row keeps the list's inset. -->
          <div class="um-section um-section--last">
            <button
              type="button"
              class="um-item um-start-trial"
              @click="$router.push('/signup'); closeUserMenu()"
            >
              <v-avatar size="28" variant="tonal" color="primary" class="flex-shrink-0 um-item__avatar">
                <v-icon size="15">plus</v-icon>
              </v-avatar>
              <div class="um-item__body">
                <div class="um-item__title">Start free trial</div>
                <div class="um-item__sub">Create a new workspace — 14 days free</div>
              </div>
            </button>
          </div>
        </div>

        <div v-else-if="languageOpen" class="um-cascade-card">
          <div class="um-cascade-card__header">Language</div>
          <div class="um-switch-list">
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
              <div class="um-item__body">
                <div class="um-item__title">{{ entry.label }}</div>
                <div class="um-item__sub" lang="en">{{ entry.english }}</div>
              </div>
              <v-icon v-if="entry.code === profileStore.language" size="16" color="primary" class="ml-auto">check-circle-2</v-icon>
            </button>
          </div>
        </div>

        <div class="user-menu-card">
          <div class="um-header">
            <v-avatar size="56" class="flex-shrink-0">
              <v-img v-if="userAvatarUrl" :src="userAvatarUrl" :alt="userName" cover>
                <template #placeholder>
                  <div class="user-avatar-fallback user-avatar-fallback--lg">{{ userInitials }}</div>
                </template>
                <template #error>
                  <div class="user-avatar-fallback user-avatar-fallback--lg">{{ userInitials }}</div>
                </template>
              </v-img>
              <div v-else class="user-avatar-fallback user-avatar-fallback--lg" aria-hidden="true">
                <span v-if="userInitials">{{ userInitials }}</span>
                <v-icon v-else size="26">user</v-icon>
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
              <v-chip size="x-small" variant="tonal" color="primary" class="align-self-start">{{ userRole }}</v-chip>
            </div>
          </div>

          <div class="um-divider" />

          <div class="um-section">
            <div class="um-subheader">Personal</div>
            <button type="button" class="um-item" @click="$router.push(profileRoute); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">user</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">My Profile</div>
                <div class="um-item__sub">View and edit your info</div>
              </div>
            </button>
            <button
              type="button"
              class="um-item um-language-trigger"
              :class="{ 'um-item--active': languageOpen }"
              :aria-expanded="languageOpen"
              @click.stop="toggleSidePanel('language')"
            >
              <v-icon class="um-item__icon" size="20">languages</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">Language</div>
                <div class="um-item__sub">{{ profileStore.currentLanguage.label }}</div>
              </div>
              <v-icon size="16" class="um-item__chevron">chevron-right</v-icon>
            </button>
          </div>

          <div class="um-divider" />

          <div class="um-section">
            <div class="um-subheader">Account</div>
            <button type="button" class="um-item" @click="$router.push(settingsRoute); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">settings</v-icon>
              <div class="um-item__body"><div class="um-item__title">Account Settings</div><div class="um-item__sub">Company, users, permissions</div></div>
            </button>
            <button type="button" class="um-item" @click="$router.push(billingRoute); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">credit-card</v-icon>
              <div class="um-item__body"><div class="um-item__title">Billing</div><div class="um-item__sub">Plan, usage, invoices</div></div>
            </button>
            <button
              type="button"
              class="um-item um-account-trigger"
              :class="{ 'um-item--active': switchAccountOpen }"
              :aria-expanded="switchAccountOpen"
              @click.stop="toggleSidePanel('accounts')"
            >
              <v-avatar size="28" variant="tonal" :color="accountColor(activeAccount.id)" class="flex-shrink-0 um-item__avatar">
                {{ activeAccount.name.slice(0, 2).toUpperCase() }}
              </v-avatar>
              <div class="um-item__body">
                <div class="um-item__title">{{ activeAccount.name }}</div>
                <div class="um-item__sub">Account #{{ activeAccount.id }}</div>
              </div>
              <v-icon size="16" class="um-item__chevron">chevron-right</v-icon>
            </button>
            <button type="button" class="um-item" @click="openStub('Galaxy'); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">target</v-icon>
              <div class="um-item__body"><div class="um-item__title">Galaxy</div><div class="um-item__sub">Cross-product workspace</div></div>
            </button>
            <button type="button" class="um-item" @click="$router.push(whatsNewRoute); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">megaphone</v-icon>
              <div class="um-item__body"><div class="um-item__title">What's new</div><div class="um-item__sub">Recent changes to this prototype</div></div>
            </button>
            <button type="button" class="um-item" @click="openStub('Roadmap'); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">route</v-icon>
              <div class="um-item__body"><div class="um-item__title">Roadmap</div><div class="um-item__sub">Planned product work</div></div>
            </button>
            <button type="button" class="um-item" @click="openStub('System Status'); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">shield-check</v-icon>
              <div class="um-item__body"><div class="um-item__title">System Status</div><div class="um-item__sub">Trust and availability</div></div>
            </button>
          </div>

          <div class="um-divider" />

          <div class="um-section um-section--last">
            <div class="um-item">
              <v-icon class="um-item__icon" size="20">sun-moon</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">Theme</div>
                <div class="um-item__sub">Toggle light or dark mode</div>
              </div>
              <MpSegmentedControl
                :model-value="themeToggleValue"
                ariaLabel="Theme"
                class="ml-auto"
                :items="[
                  { value: 'light', icon: 'sun', label: 'Light theme' },
                  { value: 'dark', icon: 'moon', label: 'Dark theme' },
                ]"
                @update:model-value="(v) => { if (v) themeToggleValue = v as ThemeMode }"
              />
            </div>
            <slot name="extra" :close="closeUserMenu" />
            <button type="button" class="um-item um-item--danger" @click="openStub('Sign out'); closeUserMenu()">
              <v-icon class="um-item__icon" size="20">log-out</v-icon>
              <div class="um-item__body"><div class="um-item__title">Sign Out</div></div>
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
  font-weight: var(--mp-fontWeight-bold);
}

.user-avatar-fallback--sm {
  font-size: var(--mp-fontSize-12);
}

.user-avatar-fallback--lg {
  font-size: var(--mp-fontSize-20);
}

/* ── Profile dropdown ───────────────────────────── */
.um-cascade-wrap {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
}

.um-cascade-card {
  width: 280px;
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

.um-cascade-card__header {
  padding: var(--mp-space-14) var(--mp-space-16) var(--mp-space-10);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.25;
  color: rgb(var(--v-theme-primary));
  text-transform: uppercase;
  letter-spacing: 0.06em;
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
  align-items: flex-start;
  gap: var(--mp-space-14);
  padding: var(--mp-component-card-padding);
  background: linear-gradient(
    180deg,
    color-mix(in oklch, rgb(var(--v-theme-primary)) 10%, var(--surface-primary)) 0%,
    color-mix(in oklch, rgb(var(--v-theme-primary)) 4%, var(--surface-primary)) 100%
  );
  border-bottom: 1px solid color-mix(in oklch, rgb(var(--v-theme-primary)) 14%, var(--border-subtle));
}

.um-header__info {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-4);
  min-width: 0;
}

.um-header__name {
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.2;
  color: var(--text-primary);
}

.um-header__email {
  font-size: var(--mp-fontSize-13);
  color: var(--muted);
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

.um-account-trigger {
  cursor: pointer;
}

/* The one avatar among the panel's 20px icons: it hangs 4px either side of the icons'
   column, centred on it, so its title starts on the same edge as every other row's
   (AppBar's #extra rows and demo controls included). */
.um-account-trigger .um-item__avatar {
  margin-inline: calc(-1 * var(--mp-space-4));
}

.um-item__chevron {
  color: var(--muted);
  margin-left: auto;
  flex-shrink: 0;
}

.um-switch-search {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  padding: 0 var(--mp-space-10);
  margin: 0 var(--mp-component-listItem-paddingInline) var(--mp-space-8);
  height: var(--mp-component-control-height);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-input-radius);
  background: var(--surface-secondary);
  transition: border-color var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
}

.um-switch-search:focus-within {
  border-color: var(--focus-ring);
  box-shadow: 0 0 0 2px rgba(var(--v-theme-primary), 0.15);
}

.um-account-search__icon {
  color: var(--muted);
  flex-shrink: 0;
}

.um-account-search__input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  font-family: inherit;
  color: var(--text-primary);
  line-height: 1.3;
}

.um-account-search__input::placeholder {
  color: var(--muted);
}

.um-switch-list {
  /* Scroll measure, not a spacing step. */
  max-height: 380px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 var(--mp-space-8) var(--mp-space-12);
}

.um-account-empty {
  padding: var(--mp-space-16) var(--mp-component-listItem-paddingInline);
  text-align: center;
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--muted);
}
</style>
