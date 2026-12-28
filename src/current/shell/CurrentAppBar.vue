<script setup lang="ts">
// The live app's top bar (docs/current-app/specs/shell.md › Top bar), as a composition of MpHeader:
// Find or Ask, Quick create, the notification centre, the DaVinci pill and the user menu. The account
// button and Help are the new account menu's, and live's Settings gear is a row of the user menu.
// Its parts wear the same classes as this app's AppBar (styles/_appbar-parts.scss), so the shell
// skins dress both alike. Every link stays inside /current.
import { computed, defineAsyncComponent, mergeProps, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpHeader from '@/components/layout/MpHeader.vue'
import MpSearchBar, { type SearchBarItem } from '@/components/MpSearchBar.vue'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { useMobileNav } from '@/composables/useMobileNav'
import { mp_layout_copilotWidth, mp_space_12 } from '@/design-tokens/generated/tokens'
import PlgTrialChip from '@/components/plg/PlgTrialChip.vue'
import { useTrialAccount } from '../kit/trialAccount'
import CurrentAccountMenu from './CurrentAccountMenu.vue'
import CurrentHelpMenu from './CurrentHelpMenu.vue'
import CurrentNotifications from './CurrentNotifications.vue'
import CurrentUserMenu from './CurrentUserMenu.vue'
import { findPages, type FoundPage } from '../nav/findPages'
import { cur } from '../paths'

const props = defineProps<{ accountId: string }>()
const route = useRoute()
const router = useRouter()
const { account: trialAccount } = useTrialAccount()

// Live, the field only takes focus: with nothing typed no panel opens. Typing finds the pages of the menus
// and of Settings; what else live finds was not captured (docs/current-app/gaps.md).
const searchBar = ref<InstanceType<typeof MpSearchBar> | null>(null)
const searchQuery = ref('')
const found = computed(() => findPages(props.accountId, searchQuery.value))
const searchAsked = ref(false)
const searchOpen = computed({ get: () => searchAsked.value && found.value.length > 0, set: (open) => { searchAsked.value = open } })
function openFound(item: SearchBarItem) {
  searchOpen.value = false
  phoneSearch.value = false
  searchQuery.value = ''
  void router.push((item as FoundPage).to)
}
/** "Find any page or setting" in the menu under the name: the field, or on a phone the button that opens it. */
function find() {
  if (!searchBar.value?.focusField()) void openPhoneSearch()
}

// A phone has no room for the field beside the menu button: a search button opens it in place of the bar,
// and it goes when the focus leaves it.
const phoneSearch = ref(false)
const searchGroup = ref<HTMLElement | null>(null)
async function openPhoneSearch() {
  phoneSearch.value = true
  await nextTick()
  searchGroup.value?.querySelector('input')?.focus()
}
async function closePhoneSearch() {
  phoneSearch.value = false
  await nextTick()
  searchGroup.value?.querySelector<HTMLElement>('.appbar-search-btn')?.focus()
}
function onSearchFocusout(event: FocusEvent) {
  // The results are outside the group: a press on one must find it still there.
  if (!searchOpen.value && !searchGroup.value?.contains(event.relatedTarget as Node | null)) phoneSearch.value = false
}
watch(searchOpen, (open) => {
  if (!open && !searchGroup.value?.contains(document.activeElement)) phoneSearch.value = false
})

const a = (path: string) => cur(`/accounts/${props.accountId}${path}`)
const createItems = computed(() => [
  { key: 'dashboard', icon: 'layout-dashboard', title: 'Dashboard', sub: 'Name it and start adding widgets', kbd: 'D', to: a('/dashboard') },
  { key: 'campaign', icon: 'mail', title: 'Email campaign', sub: 'One-off or A/B broadcast', kbd: 'E', to: a('/campaigns/new') },
  { key: 'segment', icon: 'user-round', title: 'Segment', sub: 'Build from CDP traits', kbd: 'S', to: a('/segments/next-gen') },
  { key: 'automation', icon: 'git-branch', title: 'Automation', sub: 'Multi-step journey', kbd: 'A', to: a('/journeys/new') },
  { key: 'list', icon: 'list-checks', title: 'Contact list', sub: 'Upload or filter', kbd: 'L', to: a('/lists') },
])
const createOpen = ref(false)
function create(to: string) {
  createOpen.value = false
  void router.push(to)
}
function onCreateKeydown(event: KeyboardEvent) {
  const item = createItems.value.find((entry) => entry.kbd.toLowerCase() === event.key.toLowerCase())
  if (!item || event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  create(item.to)
}

const ChatPanel = defineAsyncComponent(() => import('../pages/davinci/chat/ChatPanel.vue'))
const chatPath = cur('/davinci/chat')
const assistantOpen = ref(false)
const assistantHover = ref(false)
const dockOpen = defineModel<boolean>('dockOpen', { required: true })
// The menu, where it is a drawer (a phone, an upright tablet).
const mobileNav = useMobileNav()
const { smAndDown, width } = useDisplay()
// The account button is for a computer, as in the target app: from an iPad on its side down, the account
// card in the user menu is where you switch.
const roomForAccount = computed(() => width.value > 1180)
// Vuetify reserves the visible panel plus the right gutter on desktop only.
const dockWidth = Number.parseInt(mp_layout_copilotWidth, 10) + Number.parseInt(mp_space_12, 10)
const dockPanel = ref<HTMLElement | null>(null)
const { onKeydown } = useFocusTrap(dockPanel, () => dockOpen.value, {
  enabled: () => smAndDown.value,
  onEscape: closeDock,
})
watch(() => props.accountId, () => { dockOpen.value = false })
watch(() => route.path, (path) => {
  if (path === chatPath) dockOpen.value = false
})
function closeDock() {
  dockOpen.value = false
  document.getElementById('current-davinci')?.focus()
}
function askDaVinci() {
  assistantOpen.value = false
  dockOpen.value = false
  if (route.path === chatPath) document.getElementById('current-chat-message')?.focus()
  else void router.push(chatPath)
}
</script>

<template>
  <MpHeader class="current-bar" :class="{ 'current-bar--search': phoneSearch }">
    <template #start>
      <div ref="searchGroup" class="appbar-search-group" @focusout="onSearchFocusout" @keydown.esc="phoneSearch && closePhoneSearch()">
        <button
          type="button"
          class="appbar-hamburger-btn"
          aria-label="Open navigation menu"
          aria-controls="app-sidebar"
          :aria-expanded="mobileNav.mobileNavOpen.value"
          @click="mobileNav.toggle()"
        >
          <v-icon size="20">menu</v-icon>
        </button>
        <MpSearchBar
          ref="searchBar"
          v-model="searchQuery"
          v-model:open="searchOpen"
          :items="found"
          placeholder="Find or Ask"
          ariaLabel="Search"
          shortcut="K"
          @select="openFound"
        />
        <button type="button" class="appbar-mobile-search-btn appbar-search-btn" aria-label="Search" @click="openPhoneSearch">
          <v-icon size="20">search</v-icon>
        </button>
        <!-- The press must not take the focus from the field first: the field would go, and the press land on what is under it. -->
        <button type="button" class="appbar-mobile-search-btn appbar-search-close" aria-label="Close search" @mousedown.prevent @click="closePhoneSearch">
          <v-icon size="20">x</v-icon>
        </button>
      </div>
    </template>

    <template #actions>
      <PlgTrialChip v-if="trialAccount" />
      <div class="appbar-utilities">
        <CurrentAccountMenu v-if="roomForAccount" :account-id="accountId" />
        <v-menu v-model="createOpen" location="bottom end" offset="8" :close-on-content-click="false">
          <template #activator="{ props: menuProps }">
            <!-- Off while the menu is open: a tooltip open inside the menu's button stops Tab from entering the menu. -->
            <v-tooltip text="Quick create" location="bottom" :disabled="createOpen">
              <template #activator="{ props: tooltipProps }">
                <button
                  v-bind="mergeProps(menuProps, tooltipProps)"
                  type="button"
                  class="appbar-create-btn"
                  :class="{ 'appbar-create-btn--open': createOpen }"
                  aria-label="Quick create"
                  aria-haspopup="menu"
                  :aria-expanded="createOpen"
                >
                  <v-icon size="18">plus</v-icon>
                </button>
              </template>
            </v-tooltip>
          </template>
          <v-card width="340" rounded="lg" flat border class="appbar-create-menu" tabindex="-1" @keydown="onCreateKeydown">
            <div class="appbar-create-menu__label">Create new</div>
            <div class="appbar-create-menu__list">
              <button v-for="item in createItems" :key="item.key" type="button" class="appbar-create-row" @click="create(item.to)">
                <v-icon size="20" class="appbar-create-row__icon">{{ item.icon }}</v-icon>
                <span class="appbar-create-row__body min-width-0">
                  <strong>{{ item.title }}</strong>
                  <small>{{ item.sub }}</small>
                </span>
                <kbd class="appbar-create-kbd">{{ item.kbd }}</kbd>
              </button>
            </div>
          </v-card>
        </v-menu>

        <CurrentHelpMenu class="appbar-action-btn" />

        <CurrentNotifications class="appbar-action-btn" :account-id="accountId" />
      </div>

      <v-menu v-model="assistantOpen" class="assistant-menu" location="bottom end" offset="8">
        <template #activator="{ props: menuProps }">
          <button
            id="current-davinci"
            v-bind="menuProps"
            type="button"
            class="assistant-pill"
            aria-label="DaVinci"
            @mouseenter="assistantHover = true"
            @mouseleave="assistantHover = false"
          >
            <DvOrbitOrb :size="20" :speed="3" :inverse="assistantHover || assistantOpen" />
            <span class="assistant-pill__label">DaVinci</span>
          </button>
        </template>
        <div class="assistant-menu-card">
          <div class="um-section um-section--last">
            <button type="button" class="um-item" @click="dockOpen = true">
              <v-icon class="um-item__icon" size="20">bot-message-square</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">Co-pilot</div>
                <div class="um-item__sub">Chat with DaVinci in a side drawer</div>
              </div>
            </button>
            <button type="button" class="um-item" @click="askDaVinci">
              <v-icon class="um-item__icon" size="20">audio-lines</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">Ask DaVinci</div>
                <div class="um-item__sub">Chat with DaVinci in full screen</div>
              </div>
            </button>
          </div>
        </div>
      </v-menu>
    </template>

    <template #end>
      <CurrentUserMenu :account-id="accountId" @find="find" />
    </template>
  </MpHeader>

  <!-- Order after the app's inactive drawer so it isn't pushed back on screen. -->
  <v-navigation-drawer
    :model-value="dockOpen"
    location="right"
    :order="1"
    mobile-breakpoint="md"
    disable-route-watcher
    disable-resize-watcher
    touchless
    :width="dockWidth"
    class="assistant-dock copilot-drawer mp-float-drawer"
    :role="smAndDown ? 'dialog' : 'complementary'"
    aria-label="DaVinci"
    :aria-modal="smAndDown && dockOpen ? true : undefined"
    :aria-hidden="!dockOpen"
    :inert="!dockOpen"
    @update:model-value="closeDock"
    @keydown="onKeydown"
  >
    <div v-if="dockOpen" ref="dockPanel" class="h-100" tabindex="-1">
      <ChatPanel docked :account-id="accountId" @close="closeDock" @expand="askDaVinci" />
    </div>
  </v-navigation-drawer>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';
@use '../../styles/appbar-parts';

.min-width-0 {
  min-width: 0;
}

.assistant-pill[aria-expanded="true"] {
  background: var(--dv-action-gradient);
  color: var(--dv-action-on-gradient);
  border-color: transparent;
}

/* The global reduced-motion duration otherwise transitions left/top during Vuetify's measurement. */
@media (prefers-reduced-motion: reduce) {
  .assistant-menu :deep(.v-overlay__content) { transition-property: none; }
}

.assistant-dock {
  --copilot-top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-4));
  --copilot-w: min(var(--mp-layout-copilotWidth), 100vw - 2 * var(--mp-space-12));
  transition: transform var(--mp-motion-duration-slow) var(--mp-motion-easing-standard);
}

/* A full bar takes its room from the search first, then from the account's name. (Shrinking is shared by weight:
   with a small one the name loses its last pixel, and shows an ellipsis, while the search still has room.) */
@media (min-width: $mp-layout-tableColumnsLg + 1px) {
  .current-bar .appbar-search-group {
    flex-shrink: 99999;
  }

  .current-bar .appbar-utilities {
    min-width: 0;
  }

  .current-bar .appbar-utilities :deep(.appbar-action-btn),
  .current-bar .appbar-create-btn {
    flex-shrink: 0;
  }
}

/* The shared bar hides this entry point on small screens. Keep just the orb here. */
@media (max-width: $mp-layout-tableColumnsLg) {
  .assistant-pill {
    display: inline-flex;
    justify-content: center;
    width: var(--mp-component-control-height);
    padding: 0;
  }

  .assistant-pill__label,
  .appbar-search-group :deep(.appbar-search-cmd) {
    display: none;
  }

  .appbar-search-group,
  .appbar-search-group :deep(.appbar-search) {
    min-width: 0;
  }
}

@media (max-width: $mp-layout-tableColumnsSm) {
  .appbar-search-group :deep(.v-field__prepend-inner),
  .current-bar :deep(.appbar-divider) {
    display: none;
  }

  .appbar-search-group :deep(.v-field) {
    padding-inline: var(--mp-space-4);
  }
}

/* A phone: a search button in the field's place, and the field in place of the whole bar while it is open. */
@media (max-width: $mp-layout-tableColumnsSm - 1px) {
  /* Seven buttons fit a 320 window only this close. (The utility class of the inset is !important itself.) */
  .current-bar :deep(.mp-appbar-shell) {
    gap: var(--mp-space-4);
    padding-inline: var(--mp-space-8) !important;
  }

  .current-bar .appbar-search-group {
    gap: var(--mp-space-4);
    max-width: none;
  }

  .current-bar:not(.current-bar--search) .appbar-search-group {
    flex: 0 0 auto;
    margin-inline-end: auto;
  }

  .current-bar:not(.current-bar--search) .appbar-search-btn,
  .current-bar--search .appbar-search-close {
    display: inline-flex;
  }

  .current-bar:not(.current-bar--search) :deep(.appbar-search),
  .current-bar--search .appbar-hamburger-btn,
  .current-bar--search .appbar-utilities,
  .current-bar--search .assistant-pill,
  .current-bar :deep(.v-spacer),
  .current-bar--search :deep(.cur-avatar) {
    display: none;
  }
}
</style>
