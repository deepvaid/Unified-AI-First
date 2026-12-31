<script setup lang="ts">
// The menu under your name on every side of the partner portal: who you are, the way to the other sides, the
// partner to be in, and the look. Its rows are the app's own menu rows.
import { computed, ref } from 'vue'
import { NavigationFailureType, isNavigationFailure, useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useAppTheme, type ThemeChoice } from '@/composables/useAppTheme'
import { leaveAnswer } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { PORTAL_HOME } from '@/partners/menu'
import { typesText } from '@/partners/model'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { useUserProfile } from '@/stores/useUserProfile'

defineProps<{
  /** Where you are, under your name: the partner, the store or Maropost's team. */
  place: string
}>()

const route = useRoute()
const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()
const profile = useUserProfile()
const { choice, setMode } = useAppTheme()

const open = ref(false)
const confirmRestore = ref(false)
const initials = computed(() => profile.initials)

const SIDES = [
  { title: 'Partner portal', to: PORTAL_HOME, icon: 'handshake', here: (path: string) => /^\/partners(\/|$)/.test(path) },
  { title: 'App store', to: '/apps', icon: 'blocks', here: (path: string) => /^\/(apps|your-apps)(\/|$)/.test(path) },
  { title: 'Agency directory', to: '/agencies', icon: 'store', here: (path: string) => /^\/agencies(\/|$)/.test(path) },
  { title: 'Maropost’s side', to: '/partner-admin', icon: 'shield-check', here: (path: string) => /^\/partner-admin(\/|$)/.test(path) },
  { title: 'Maropost app', to: '/', icon: 'layout-dashboard', here: () => false },
]

/** The app store, the directory and Maropost's new side are not in today's portal. */
const sides = computed(() => (portal.todayOnly ? SIDES.filter((side) => side.to === PORTAL_HOME || side.to === '/') : SIDES))
const onPartnerSide = computed(() => SIDES[0]!.here(route.path))

/**
 * Home first, as the next partner may not have the page that is open. A page with unsaved changes asks about
 * them: false when the answer is to stay.
 */
async function goHome(): Promise<boolean> {
  const failure = await router.push(PORTAL_HOME)
  if (!failure || isNavigationFailure(failure, NavigationFailureType.duplicated)) return true
  if (!await leaveAnswer()) return false
  await new Promise<void>((left) => {
    const stop = router.afterEach(() => {
      stop()
      left()
    })
  })
  return true
}

async function switchTo(id: string) {
  open.value = false
  if (await goHome()) portal.openCompany(id)
}

async function restore() {
  if (!await goHome()) return
  portal.restore()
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
      <nav class="um-section" aria-label="Sides of the partner portal">
        <RouterLink v-for="side in sides" :key="side.to" class="um-item" :class="{ 'um-item--active': side.here(route.path) }" :to="side.to" @click="open = false">
          <v-icon class="um-item__icon" size="20">{{ side.icon }}</v-icon>
          <span class="um-item__body um-item__title">{{ side.title }}</span>
        </RouterLink>
      </nav>

      <div class="um-divider" />
      <div class="um-section">
        <div class="um-subheader">Sign in as</div>
        <button
          v-for="one in portal.companies"
          :key="one.id"
          type="button"
          class="um-item"
          :class="{ 'um-item--active': one.id === portal.company.id }"
          :aria-pressed="one.id === portal.company.id"
          @click="switchTo(one.id)"
        >
          <PartnerMark :look="one.look" size="sm" />
          <span class="um-item__body">
            <span class="um-item__title d-block">{{ one.name }}</span>
            <span class="um-item__sub d-block">{{ typesText(one) }} · {{ one.tier }}</span>
          </span>
          <v-icon v-if="one.id === portal.company.id" size="16" color="primary">check</v-icon>
        </button>
      </div>

      <div class="um-divider" />
      <div class="um-section um-section--last">
        <div v-if="onPartnerSide" class="um-item pp-menu__look">
          <v-icon class="um-item__icon" size="20">layers</v-icon>
          <span class="um-item__body um-item__title">Show</span>
          <MpSegmentedControl
            :model-value="portal.todayOnly ? 'today' : 'future'"
            size="sm"
            ariaLabel="Which portal to show"
            :items="[{ value: 'future', label: 'Future portal' }, { value: 'today', label: 'Today’s pages' }]"
            @update:model-value="(picked) => portal.setTodayOnly(picked === 'today')"
          />
        </div>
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
