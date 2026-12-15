<script setup lang="ts">
// The live app's top bar (docs/current-app/specs/shell.md › Top bar), as a composition of MpHeader:
// Find or Ask, Quick create, the notification centre, Settings, the DaVinci pill and the user menu.
// Its parts wear the same classes as this app's AppBar (styles/_appbar-parts.scss), so the shell
// skins dress both alike. Every link stays inside /current.
import { computed, mergeProps, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpHeader from '@/components/layout/MpHeader.vue'
import MpSearchBar from '@/components/MpSearchBar.vue'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import CurrentNotifications from './CurrentNotifications.vue'
import CurrentUserMenu from './CurrentUserMenu.vue'
import { cur } from '../paths'

const props = defineProps<{ accountId: string }>()
const router = useRouter()

// Live, the field only takes focus: with nothing typed no panel opens. What typing shows was not
// captured (docs/current-app/gaps.md), so the panel stays closed.
const searchQuery = ref('')
const searchOpen = computed({ get: () => false, set: () => {} })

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

const assistantOpen = ref(false)
const assistantHover = ref(false)
function askDaVinci() {
  assistantOpen.value = false
  void router.push(cur('/davinci/chat'))
}
</script>

<template>
  <MpHeader>
    <template #start>
      <div class="appbar-search-group">
        <MpSearchBar
          v-model="searchQuery"
          v-model:open="searchOpen"
          :items="[]"
          placeholder="Find or Ask"
          ariaLabel="Search"
          shortcut="⌘K"
        />
      </div>
    </template>

    <template #actions>
      <div class="appbar-utilities">
        <v-menu v-model="createOpen" location="bottom end" offset="8" :close-on-content-click="false">
          <template #activator="{ props: menuProps }">
            <v-tooltip text="Quick create" location="bottom">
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

        <CurrentNotifications class="appbar-action-btn" :account-id="accountId" />

        <v-tooltip text="Settings" location="bottom">
          <template #activator="{ props: tipProps }">
            <v-btn v-bind="tipProps" icon variant="text" class="appbar-action-btn" aria-label="Settings" :to="a('/settings')">
              <v-icon>settings</v-icon>
            </v-btn>
          </template>
        </v-tooltip>
      </div>

      <v-menu v-model="assistantOpen" location="bottom end" offset="8" :close-on-content-click="false">
        <template #activator="{ props: menuProps }">
          <button
            v-bind="menuProps"
            type="button"
            class="assistant-pill"
            aria-label="DaVinci"
            @mouseenter="assistantHover = true"
            @mouseleave="assistantHover = false"
          >
            <DvOrbitOrb :size="20" :speed="3" :inverse="assistantHover" />
            <span class="assistant-pill__label">DaVinci</span>
          </button>
        </template>
        <div class="assistant-menu-card">
          <div class="um-section um-section--last">
            <button type="button" class="um-item" @click="assistantOpen = false">
              <v-icon class="um-item__icon" size="20">bot-message-square</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">Co-pilot</div>
                <div class="um-item__sub">Chat with DaVinci in a popup</div>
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
      <CurrentUserMenu :account-id="accountId" />
    </template>
  </MpHeader>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';
@use '../../styles/appbar-parts';

.min-width-0 {
  min-width: 0;
}
</style>
