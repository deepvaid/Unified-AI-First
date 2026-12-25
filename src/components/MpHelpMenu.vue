<script setup lang="ts">
// The "?" menu of the app bar, next to the menu under your name: the one place for help. The same
// rows in every account, whatever products it has (One account menu proposal, December 2026).
import { computed, ref } from 'vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useToast } from '@/composables/useToast'
import { commandKey } from '@/utils/commandKey'
import MpDialog from './MpDialog.vue'
import MpListRow from './MpListRow.vue'

defineOptions({ inheritAttrs: false })

const accounts = useAccountsStore()
const toast = useToast()
const open = ref(false)

const GET_HELP = [
  { title: 'Help center', sub: 'Maropost Galaxy: guides and answers', icon: 'book-open', href: 'https://galaxy.maropost.com/s/' },
  { title: 'Chat with us', sub: 'Talk to our support team now', icon: 'message-circle' },
  { title: 'Contact support', sub: 'Raise a ticket', icon: 'ticket', href: 'https://portal.maropost.com/support' },
  { title: 'Your support tickets', sub: 'See replies and status', icon: 'list', href: 'https://portal.maropost.com/support' },
]
const STAY_INFORMED = [
  { title: 'System status', sub: 'Is everything working?', icon: 'activity', href: 'https://status.maropost.com' },
  { title: 'Roadmap', sub: 'What we are building next', icon: 'map', href: 'https://www.maropost.com/coming-soon/' },
]
const whatsNew = computed(() => ({ name: 'WhatsNew', params: { accountId: accounts.activeId } }))

function chat() {
  open.value = false
  toast.info('The support chat opens here in the live app. It is not connected in this prototype.')
}

const shortcutsOpen = ref(false)
const SHORTCUTS = [
  { keys: commandKey('K'), does: 'Find any page or setting' },
  { keys: '[', does: 'Make the side menu narrow or wide' },
  { keys: 'Esc', does: 'Close a menu, a dialog or a drawer' },
]
function showShortcuts() {
  open.value = false
  shortcutsOpen.value = true
}
</script>

<template>
  <v-menu v-model="open" location="bottom end" offset="8" :close-on-content-click="false">
    <template #activator="{ props: menuProps }">
      <v-tooltip text="Help" location="bottom" :disabled="open">
        <template #activator="{ props: tooltipProps }">
          <v-btn v-bind="{ ...$attrs, ...tooltipProps, ...menuProps }" icon variant="text" aria-label="Help" aria-haspopup="dialog">
            <v-icon>circle-help</v-icon>
          </v-btn>
        </template>
      </v-tooltip>
    </template>

    <div class="help-card" role="dialog" aria-label="Help">
      <div class="um-section">
        <div class="um-subheader">Get help</div>
        <component
          :is="row.href ? 'a' : 'button'"
          v-for="row in GET_HELP"
          :key="row.title"
          class="um-item"
          v-bind="row.href ? { href: row.href, target: '_blank', rel: 'noopener' } : { type: 'button' }"
          @click="row.href ? (open = false) : chat()"
        >
          <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
          <span class="um-item__body">
            <span class="um-item__title d-block">{{ row.title }}</span>
            <span class="um-item__sub d-block">{{ row.sub }}</span>
          </span>
          <template v-if="row.href">
            <v-icon size="14" class="um-item__icon">arrow-up-right</v-icon>
            <span class="d-sr-only">opens in a new tab</span>
          </template>
        </component>
      </div>
      <div class="um-divider" />
      <div class="um-section">
        <div class="um-subheader">Stay informed</div>
        <a v-for="row in STAY_INFORMED" :key="row.title" class="um-item" :href="row.href" target="_blank" rel="noopener" @click="open = false">
          <v-icon class="um-item__icon" size="20">{{ row.icon }}</v-icon>
          <span class="um-item__body">
            <span class="um-item__title d-block">{{ row.title }}</span>
            <span class="um-item__sub d-block">{{ row.sub }}</span>
          </span>
          <v-icon size="14" class="um-item__icon">arrow-up-right</v-icon>
          <span class="d-sr-only">opens in a new tab</span>
        </a>
        <RouterLink class="um-item" :to="whatsNew" @click="open = false">
          <v-icon class="um-item__icon" size="20">megaphone</v-icon>
          <span class="um-item__body">
            <span class="um-item__title d-block">What’s new</span>
            <span class="um-item__sub d-block">Recent changes</span>
          </span>
        </RouterLink>
      </div>
      <div class="um-divider" />
      <div class="um-section">
        <button type="button" class="um-item" @click="showShortcuts">
          <v-icon class="um-item__icon" size="20">keyboard</v-icon>
          <span class="um-item__body um-item__title">Keyboard shortcuts</span>
        </button>
      </div>
    </div>
  </v-menu>

  <MpDialog v-model="shortcutsOpen" title="Keyboard shortcuts" size="sm">
    <div>
      <MpListRow v-for="shortcut in SHORTCUTS" :key="shortcut.keys" variant="divided" :title="shortcut.does">
        <template #trailing><kbd class="um-kbd">{{ shortcut.keys }}</kbd></template>
      </MpListRow>
    </div>
    <template #footer>
      <v-btn variant="text" @click="shortcutsOpen = false">Close</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped lang="scss">
@use '../styles/user-menu-rows';

.help-card {
  width: 320px;
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
}

/* Dark: --surface-primary is the surface this floats over, so the panel is lifted. */
.v-theme--maropostDark .help-card {
  background: var(--surface-overlay);
}
</style>
