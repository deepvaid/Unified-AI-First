<script setup lang="ts">
// The menu under your name on every side of the partner portal: who you are, the look, and the sample data. The other
// places are in the icon beside it (PlacesMenu), and the partner to be in is in the company's button (CompanyMenu).
import { computed, ref } from 'vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useAppTheme, type ThemeChoice } from '@/composables/useAppTheme'
import { useToast } from '@/composables/useToast'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { useUserProfile } from '@/stores/useUserProfile'
import { useGoHome } from './goHome'

defineProps<{
  /** Where you are, under your name: the partner, the store or Maropost's team. */
  place: string
}>()

const toast = useToast()
const portal = usePartnerPortal()
const admin = usePartnerAdmin()
const profile = useUserProfile()
const goHome = useGoHome()
const { choice, setMode } = useAppTheme()

const open = ref(false)
const confirmRestore = ref(false)
const initials = computed(() => profile.initials)

async function restore() {
  if (!await goHome()) return
  portal.restore()
  admin.actAs('you')
  toast.success('The sample data is as it was at first.')
}
</script>

<template>
  <v-menu v-model="open" location="bottom end" offset="8" :close-on-content-click="false">
    <template #activator="{ props }">
      <button v-bind="props" type="button" aria-label="Open user menu" aria-haspopup="dialog" class="pp-user">
        <v-avatar size="26" class="pp-user__avatar" aria-hidden="true">
          <v-img v-if="profile.avatarUrl" :src="profile.avatarUrl" alt="" cover />
          <span v-else-if="initials">{{ initials }}</span>
          <v-icon v-else size="14">user</v-icon>
        </v-avatar>
      </button>
    </template>

    <div class="pp-menu">
      <div class="pp-menu__head">
        <div class="pp-menu__name">{{ profile.displayName }}</div>
        <div class="um-item__sub">{{ place }}</div>
      </div>

      <div class="um-divider" />
      <div class="um-section um-section--last">
        <div class="um-item pp-menu__look">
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
        <button type="button" class="um-item" @click="open = false; confirmRestore = true">
          <v-icon class="um-item__icon" size="20">rotate-ccw</v-icon>
          <span class="um-item__body um-item__title">Start again with the sample data</span>
        </button>
      </div>
    </div>
  </v-menu>

  <MpConfirmDialog
    v-model="confirmRestore"
    title="Start again with the sample data?"
    message="Everything you changed on any side of the partner portal is removed from this browser."
    confirm-label="Start again"
    danger
    @confirm="restore"
  />
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';

.pp-user {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  padding: 0;
  border: 0;
  border-radius: var(--mp-radius-full);
  background: transparent;
  box-shadow: 0 0 0 1px var(--border-default);
  cursor: pointer;
  transition: box-shadow var(--dur-fast) var(--ease);
}

.pp-user:hover {
  box-shadow: 0 0 0 3px var(--border-hover);
}

.pp-user:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.pp-user__avatar {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-bold);
}

.pp-menu {
  width: min(360px, calc(100vw - var(--mp-space-24)));
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  background: var(--surface-overlay);
  color: var(--on-surface);
  box-shadow: var(--elevation-overlay);
}

.pp-menu__head {
  padding: var(--mp-space-16) var(--mp-component-card-padding) var(--mp-space-12);
}

.pp-menu__name {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
  overflow-wrap: anywhere;
}

/* Not a button: the switch in it is. */
.pp-menu__look,
.pp-menu__look:hover {
  background: none;
  cursor: default;
}
</style>
