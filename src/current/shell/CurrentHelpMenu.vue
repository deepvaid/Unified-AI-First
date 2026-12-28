<script setup lang="ts">
// The "?" menu of the bar, the one place for help: live's four help links, which sat in the menu under the
// name, with the new account menu's other rows (docs/current-app/specs/shell.md › Deviations).
import { ref } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpListRow from '@/components/MpListRow.vue'
import { useToast } from '@/composables/useToast'
import { commandKey } from '@/utils/commandKey'

defineOptions({ inheritAttrs: false })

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
const SECTIONS: { title: string; rows: { title: string; sub: string; icon: string; href?: string }[] }[] = [
  { title: 'Get help', rows: GET_HELP },
  { title: 'Stay informed', rows: STAY_INFORMED },
]

function chat() {
  open.value = false
  toast.info('The support chat opens here in the live app. It is not connected in this prototype.')
}

const shortcutsOpen = ref(false)
const SHORTCUTS = [
  { keys: commandKey('K'), does: 'Go to Find or Ask' },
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
      <!-- Off while the menu is open: a tooltip open inside the menu's button stops Tab from entering the menu. -->
      <v-tooltip text="Help" location="bottom" :disabled="open">
        <template #activator="{ props: tooltipProps }">
          <v-btn v-bind="{ ...$attrs, ...tooltipProps, ...menuProps }" icon variant="text" aria-label="Help" aria-haspopup="dialog">
            <v-icon>circle-help</v-icon>
          </v-btn>
        </template>
      </v-tooltip>
    </template>

    <div class="cur-panel" role="dialog" aria-label="Help">
      <template v-for="section in SECTIONS" :key="section.title">
        <div class="um-section">
          <div class="um-subheader">{{ section.title }}</div>
          <component
            :is="row.href ? 'a' : 'button'"
            v-for="row in section.rows"
            :key="row.title"
            class="um-item"
            v-bind="row.href ? { href: row.href, target: '_blank', rel: 'noopener noreferrer' } : { type: 'button' }"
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
      </template>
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
@use '../../styles/user-menu-rows';
@use './bar-panel';
</style>
