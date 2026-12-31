<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import { mp_layout_sectionRailWidth, mp_layout_sidebarRailWidth, mp_layout_sidebarWidth } from '@/design-tokens/generated/tokens'
import AppBar from '@/components/layout/AppBar.vue'
import MpDaVinciBot from '@/components/MpDaVinciBot.vue'
import MpToastStack from '@/components/MpToastStack.vue'
import DemoTourHost from '@/components/tour/DemoTourHost.vue'
import {
  useAppTheme,
  applySidebarTheme,
  resolvedShell,
  resolvedFrame,
  setShellOverride,
  setFrameOverride,
  type SidebarTheme,
  type ShellVariant,
  type FramePref,
} from '@/composables/useAppTheme'
import { applyChartPalette, type ChartPalette } from '@/plugins/chartPalette'
import { useCopilotStore } from '@/stores/useCopilot'
import { useAccountsStore } from '@/stores/useAccounts'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useDemoStores } from '@/stores/useDemoStores'
import { usePlgStore, isPlgDemoPreset } from '@/stores/usePlg'
import { useMaropayStore, isMaropayScenarioKey } from '@/stores/useMaropay'
import { useCatalogCopilotStore } from '@/stores/useCatalogCopilot'
import { isCatalogScenario } from '@/composables/catalogCopilotConfig'
import PlgTwoStepGate from '@/components/plg/PlgTwoStepGate.vue'
import PlgTrialBanner from '@/components/plg/PlgTrialBanner.vue'
import { readStored } from '@/utils/browserStorage'
import { focusTrail, returnFocus } from '@/utils/returnFocus'
import { pageKey } from '@/router/pageKey'

// Apply stored accent and theme to Vuetify on initial mount
const { accent, choice, setAccent, setMode, followSystem } = useAppTheme()
setAccent(accent.value)
setMode(choice.value)
followSystem()

const accountsStore = useAccountsStore()
const route = useRoute()
const router = useRouter()

// Sidebar theme: a ?nav=white|gray|dark query param wins over the account's
// preference (for stakeholder demos). Captured in-memory so it sticks across
// in-SPA navigation for this tab, without touching localStorage (which three
// side-by-side tabs would otherwise clobber). Otherwise follow the account.
const VALID_NAV_THEMES: readonly SidebarTheme[] = ['white', 'gray', 'dark']
// Legacy share links used ?nav=light for what is now the White chrome.
const normalizeNavTheme = (v: unknown): SidebarTheme | null => {
  if (v === 'light') return 'white'
  return typeof v === 'string' && (VALID_NAV_THEMES as readonly string[]).includes(v)
    ? (v as SidebarTheme)
    : null
}
const navOverride = ref<SidebarTheme | null>(normalizeNavTheme(route.query.nav))
watch(() => route.query.nav, (nav) => {
  const theme = normalizeNavTheme(nav)
  if (theme) navOverride.value = theme
})
// Rail shell rides the dark sidebar palette; an explicit ?nav= still wins.
watch(
  () => navOverride.value ?? (resolvedShell.value === 'rail' ? 'dark' : (accountsStore.activeAccount.sidebarTheme ?? 'gray')),
  applySidebarTheme,
  { immediate: true },
)

// Shell variant + content frame: ?shell=classic|studio|rail and ?frame=on|off
// query params (stakeholder share links) — same in-memory-per-tab idiom as ?nav=.
const isShellVariant = (v: unknown): v is ShellVariant =>
  v === 'classic' || v === 'studio' || v === 'rail'
const isFramePref = (v: unknown): v is FramePref => v === 'on' || v === 'off'
watch(() => route.query.shell, (s) => {
  if (isShellVariant(s)) setShellOverride(s)
}, { immediate: true })
watch(() => route.query.frame, (f) => {
  if (isFramePref(f)) setFrameOverride(f)
}, { immediate: true })

// Dashboard chart palette: a ?chart=grayBlue|grayBlueGold|social|ocean query
// param (stakeholder demo), same in-memory-per-tab handling as ?nav=.
// Independent of, and composes with, ?nav=. Unknown values fall back to ocean
// (the default — Ocean colours on the standard flat treatment, no gradients).
const VALID_CHART_PALETTES: readonly ChartPalette[] = [
  'grayBlue', 'grayBlueGold', 'social', 'ocean', 'merchant', 'shopify', 'shopifyAdmin', 'bloomreach', 'stripe',
  'socialGradient', 'grayBlueGradient', 'grayBlueGoldGradient', 'oceanGradient',
]
const isChartPalette = (v: unknown): v is ChartPalette =>
  typeof v === 'string' && (VALID_CHART_PALETTES as readonly string[]).includes(v)
const chartOverride = ref<ChartPalette | null>(isChartPalette(route.query.chart) ? route.query.chart : null)
watch(() => route.query.chart, (chart) => {
  if (isChartPalette(chart)) chartOverride.value = chart
})
watch(() => chartOverride.value ?? 'ocean', applyChartPalette, { immediate: true })

// PLG demo state: a ?plg=trial-d3|trial-d12|trial-expired|paid-build|...|grace
// query param (stakeholder share links) applies a subscription preset to the
// active account — same idiom as ?nav=, but persisted via the plg store.
const plgStore = usePlgStore()
watch(() => route.query.plg, (p) => {
  if (isPlgDemoPreset(p)) plgStore.applyDemoPreset(p)
}, { immediate: true })

// Catalog Co-Pilot entitlement scenario: ?catalog=trial|trial_exhausted|no_pack|
// pack_exhausted|kill_switch|flag_off|view_only|auto — same idiom as ?plg=, saved
// per account by the catalog store (re-applying the same scenario changes nothing).
const catalogCopilot = useCatalogCopilotStore()
watch(() => route.query.catalog, (scenario) => {
  if (isCatalogScenario(scenario)) catalogCopilot.setScenario(scenario)
}, { immediate: true })

// Maropay owns payment records and projects them onto Commerce orders, so it
// starts with the app. A ?maropay=m01…m17 query param loads a review scenario
// for the active account — same idiom as ?plg=, except the param is dropped
// once applied: a later refresh must keep the reviewer's progress (M02).
const maropayStore = useMaropayStore()
watch(() => route.query.maropay, (key) => {
  if (!isMaropayScenarioKey(key)) return
  maropayStore.applyScenario(key)
  const query = { ...route.query }
  delete query.maropay
  void router.replace({ query })
}, { immediate: true })

const drawer = ref(true)
// Rail (collapsed) by default in every shell + nav variation. The sidebar
// toggle still works and persists the choice, so an explicit 'expanded'
// preference wins; only that opens the sidebar on load. Auto-collapse rules
// below (narrow viewport, section shells) apply on top.
const manualRailPref = () => readStored('app-sidebar-rail')
const rail = ref(manualRailPref() !== 'expanded')
const copilot = useCopilotStore()
// P4-7: the copilot's width reservation reads the same layout tokens the sidebar
// renders at, instead of a third pair of literals (was 72 / 260 against an actual
// 64 / 240).
const SIDEBAR_WIDTH = Number.parseInt(mp_layout_sidebarWidth, 10)
const RAIL_WIDTH = Number.parseInt(mp_layout_sidebarRailWidth, 10)
const SECTION_RAIL_WIDTH = Number.parseInt(mp_layout_sectionRailWidth, 10)

const { width, smAndDown } = useDisplay()

watch(width, (w, prevW) => {
  if (prevW === undefined) return
  const isNarrow = w < 1180
  const wasNarrow = prevW < 1180
  if (!wasNarrow && isNarrow && !rail.value) {
    rail.value = true
  }
  // Auto-close sidebar on mobile
  if (w < 768 && prevW >= 768) {
    drawer.value = false
  }
  // Auto-open on desktop return
  if (w >= 768 && prevW < 768) {
    drawer.value = true
  }
})

// Auto-minimize the main sidebar while a section-rail shell (store editor) is on
// screen — two full sidebars is redundant. Fires only on context edges, so a
// manual re-expand inside the shell is respected; the user's prior state is
// restored on exit (unless the narrow-viewport rule forces rail anyway).
const salesChannelsStore = useSalesChannelsStore()
// From the start, so a theme applied or a store restored in another tab is followed here.
useDemoStores()
const railBeforeShell = ref<boolean | null>(null)

const inRailShell = computed(() => {
  // Unconditional rail shells (e.g. Settings, builders) mark their route directly.
  if (route.meta?.railShell || route.meta?.merchandisingShell || route.meta?.builderShell) return true
  if (!route.meta?.storeEditor) return false
  const aId = String(route.params.accountId ?? '')
  const cId = String(route.params.channelId ?? '')
  // POS/offline channels render without the shell rail — don't collapse for them.
  return salesChannelsStore.getChannel(aId, cId)?.type === 'web_store'
})

// immediate: deep links straight into the editor collapse on first load too.
watch(inRailShell, (now, was) => {
  if (now && !was) {
    railBeforeShell.value = rail.value
    rail.value = true
  } else if (!now && was) {
    if (railBeforeShell.value === false && width.value >= 1180) {
      rail.value = false
    }
    railBeforeShell.value = null
  }
}, { immediate: true })

const isFullPage = computed(() => !!route.meta?.fullPage)
const isFlush = computed(() => !!route.meta?.flush)
// The AI experience and the full-page copilot each own the whole screen and host their own
// Da Vinci conversation. Showing the drawer alongside them puts two Da Vinci surfaces on
// screen at once (two bots on one thread, two toast stacks, doubled setup watchers), so it
// stays closed there. The Trial Lab renders its own shell for a brand-new user, so the
// drawer stays closed there too. A store's storefront is what its shoppers see, so the
// merchant's assistant never opens over it. The replica of the current live app (/current)
// shows only what the live app has. A partner in the partner portal has no store for it to help with.
const copilotAvailable = computed(
  () =>
    route.name !== 'DaVinciExperience'
    && route.name !== 'DaVinciCopilot'
    && route.name !== 'DaVinciStore'
    && !route.meta?.trialLab
    && !route.meta?.shopper
    && !route.meta?.currentApp
    && !route.meta?.partnerPortal,
)
const copilotVisible = computed({
  get: () => copilot.isOpen && copilotAvailable.value,
  set: (value: boolean) => {
    copilot.isOpen = value
  },
})
// Nobody sees it on a page that has no drawer, so it is closed there: left open, it came up by itself on
// the next page. (A hand-off from Da Vinci's own page opens it again on the way out.)
watch(copilotAvailable, (available) => {
  if (!available) copilot.close()
}, { immediate: true })
// `?source=davinci` brings the conversation back after a reload. Closed by hand, it stays closed.
// Not while a page is being opened, which that would cancel: closed on a page that sends its visitor on (the
// campaign type, to a draft's editor), it waits for the one they are sent to. In a task of its own: a
// navigation asked for a moment ago is only known here once the router has begun with it.
let going: unknown = null
let closed = false
function forgetSource() {
  if (going || !closed) return
  closed = false
  if (!copilotAvailable.value || route.query.source !== 'davinci') return
  const { source: _source, ...query } = route.query
  void router.replace({ query, hash: route.hash })
}
router.beforeEach((to) => { going = to })
router.afterEach((to) => {
  if (going === to) going = null
  setTimeout(forgetSource)
})
watch(() => copilot.isOpen, (open) => {
  closed = !open
  setTimeout(forgetSource)
})
// Opening the drawer puts the keyboard in its message box. It goes `inert` when it closes, which drops
// focus to <body>, so what had focus when it opened (or the button of the menu that was in) gets it back.
const copilotBot = ref<InstanceType<typeof MpDaVinciBot> | null>(null)
let copilotOpener: HTMLElement[] = []
watch(copilotVisible, async (open) => {
  if (open) {
    copilotOpener = focusTrail()
    await nextTick()
    copilotBot.value?.focusFirst()
    return
  }
  const active = document.activeElement
  const wasInside = !active || active === document.body || !!active.closest('.copilot-drawer')
  await nextTick()
  // A page that took the drawer's place (the full-page conversation) has a message box of its own to focus.
  if (wasInside && copilotAvailable.value) returnFocus(copilotOpener)
  copilotOpener = []
})
// A new page for each record. A layout stays: the page inside it has the key.
const viewKey = computed(() => (route.matched.length > 1 ? undefined : pageKey.value))
// Rounded content frame — resolvedFrame already folds in the shell's default.
const showFrame = computed(() => resolvedFrame.value && !isFullPage.value && !isFlush.value)
// On mobile, sidebar is a temporary overlay (not permanent)
const sidebarTemporary = computed(() => smAndDown.value)
const sidebarRail = computed(() => rail.value)
const copilotDrawerWidth = computed(() => {
  // panel ~400px to mirror Google Gemini's Gmail side panel; wide 720px for
  // reviewing widget drafts; full takes over the whole content area in place
  // (the app sidebar keeps its reserved band).
  if (copilot.widthMode === 'full') {
    const sidebarReserved = isFullPage.value || !drawer.value ? 0 : rail.value ? RAIL_WIDTH : SIDEBAR_WIDTH
    return Math.max(360, width.value - sidebarReserved - 24)
  }
  const target = copilot.widthMode === 'wide' ? 720 : 400
  return Math.min(target, Math.max(360, width.value - 32))
})
// Docked only while the page beside it stays usable: about 600px, or its own rail and 500px. Below that
// (a tablet held sideways) it lies over the page, which keeps its layout.
const copilotDocksFrom = computed(() => {
  if (copilot.widthMode === 'full') return 'md'
  const page = inRailShell.value && copilot.widthMode === 'panel' ? SECTION_RAIL_WIDTH + 500 : 600
  const menu = rail.value || isFullPage.value ? RAIL_WIDTH : SIDEBAR_WIDTH
  return menu + copilotDrawerWidth.value + 12 + page
})
// Where the narrow panel cannot sit beside a page, a page Da Vinci opens would be hidden behind it.
watch(() => width.value < (rail.value || isFullPage.value ? RAIL_WIDTH : SIDEBAR_WIDTH) + Math.min(400, Math.max(360, width.value - 32)) + 12 + 500, (covers) => {
  copilot.overlays = covers
}, { immediate: true })
</script>

<template>
  <v-app>
    <!-- Rendered on fullPage routes too: #main-content always exists, and builders
         are exactly where keyboard users need a consistent first tab stop. -->
    <a href="#main-content" class="skip-link">Skip to main content</a>

    <AppSidebar
      v-if="!isFullPage"
      v-model="drawer"
      :rail="sidebarRail"
      :temporary="sidebarTemporary"
      @update:rail="rail = $event"
    />

    <AppBar v-if="!isFullPage" />

    <v-main
      id="main-content"
      role="main"
      tabindex="-1"
      class="bg-background"
    >
      <PlgTrialBanner v-if="!isFullPage" />
      <div v-if="showFrame" class="mp-content-frame">
        <v-container fluid class="mp-main-shell">
          <router-view :key="viewKey" />
        </v-container>
      </div>
      <v-container v-else-if="!isFullPage && !isFlush" fluid class="mp-main-shell">
        <router-view :key="viewKey" />
      </v-container>
      <router-view v-else :key="viewKey" />
    </v-main>

    <!-- Da Vinci Copilot Drawer — also on fullPage routes (journey/campaign
         builders dock it beside the canvas instead of covering it). Docked (not a
         temporary overlay) from copilotDocksFrom up: Vuetify's default `lg` breakpoint made
         every 13" laptop a scrim-and-dismiss overlay, so a click on the page the
         copilot was helping with closed the copilot. -->
    <!-- disable-route-watcher: when it overlays, Vuetify closed the overlay on EVERY navigation — including
         Da Vinci's own hand-offs (open the drawer, then push a route) — and the reply that was
         still being worked out went with it. The copilot store alone decides when it is open.
         disable-resize-watcher and touchless for the same reason: Vuetify opened the drawer when a window
         or a turned tablet grew past the docking width, and at a swipe from the right edge. -->
    <v-navigation-drawer
      tag="aside"
      aria-label="Da Vinci"
      v-model="copilotVisible"
      location="right"
      :mobile-breakpoint="copilotDocksFrom"
      disable-route-watcher
      disable-resize-watcher
      touchless
      :width="copilotDrawerWidth + 12"
      :aria-hidden="copilotVisible ? undefined : 'true'"
      :inert="!copilotVisible"
      class="copilot-drawer mp-float-drawer"
      :style="{
        '--copilot-top': isFullPage ? '4px' : '60px',
        '--copilot-w': copilotDrawerWidth + 'px',
      }"
    >
      <MpDaVinciBot
        ref="copilotBot"
        :visible="copilotVisible"
        @close="copilot.close()"
        @expand="copilot.toggleExpanded()"
      />
    </v-navigation-drawer>

    <!-- A paid account sets up two-step sign-in before it goes on. Not over a full page (checkout, a
         storefront, Da Vinci), nor in the replica, which has no plans of its own. -->
    <PlgTwoStepGate v-if="route.matched.length && !isFullPage && !route.meta?.currentApp" />

    <!-- Shared toast stack (WP-C1) — mounted once, Teleports to body itself. -->
    <MpToastStack />

    <!-- The guided tour's card (a `?tour=` link): on every page, the storefront included, but not
         in the replica of the current live app or the partner portal, which have no tours. -->
    <DemoTourHost v-if="!route.meta?.currentApp && !route.meta?.partnerPortal" />
  </v-app>
</template>

<style>
.skip-link {
  position: absolute;
  left: 16px;
  top: -48px;
  /* WP-F3 z-index hygiene: an app-level floating element that only needs to
     clear ordinary page content, sitting under the sidebar flyout tier
     (--mp-zIndex-navSidebarFlyout/TogglePill, 1005/1010) as it did at the
     old literal (1000) — --mp-zIndex-bulkActionBar is the nearest documented
     token below that tier. */
  z-index: var(--mp-zIndex-bulkActionBar);
  padding: 10px 14px;
  border-radius: 999px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font-weight: 600;
  transition: top 0.2s ease;
}

.skip-link:focus {
  top: 16px;
}

/* The studio content frame and .mp-main-shell live in styles/shell-variants.css, so
   Storybook's shell stories render them too. */

/* Copilot floats as a rounded surface like .mp-content-frame — same 4px top /
   12px right+bottom gutters, radius, border, and soft shadow. Vuetify's layout
   engine sets top/height inline, so override with calc + !important;
   --copilot-top is bound in the template (60px under the app bar, 4px on
   fullPage routes without one). The drawer RESERVES width+12 of layout space
   but RENDERS at --copilot-w with a 12px margin, so the panel keeps a true
   right gutter without overlapping the reserved content band. */
.copilot-drawer {
  top: var(--copilot-top, 60px) !important;
  height: calc(100% - var(--copilot-top, 60px) - var(--mp-space-12)) !important;
  width: var(--copilot-w) !important;
  margin-right: var(--mp-space-12);
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--mp-border-subtle);
  border-radius: var(--mp-component-card-radius);
  box-shadow: var(--mp-shadow-md);
  overflow: hidden;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* Closed state lives in global.scss as .mp-float-drawer (shared with MpDrawerWrapper). */

.copilot-drawer .v-navigation-drawer__content {
  display: flex;
  flex-direction: column;
  overflow: hidden !important;
  border-radius: inherit;
}
</style>
