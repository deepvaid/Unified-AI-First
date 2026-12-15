<script setup lang="ts">
import { computed, ref, watch, mergeProps } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCopilotStore } from '@/stores/useCopilot'
import { useMobileNav } from '@/composables/useMobileNav'
import { useToast } from '@/composables/useToast'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import MpNotificationsMenu from '@/components/MpNotificationsMenu.vue'
import MpSearchBar, { type SearchBarItem } from '@/components/MpSearchBar.vue'
import MpUserDropdown from '@/components/MpUserDropdown.vue'
import MpHeader from './MpHeader.vue'
import PlgTrialChip from '@/components/plg/PlgTrialChip.vue'
import MaropayDemoControls from '@/components/maropay/MaropayDemoControls.vue'
import { usePlgStore, PLG_DEMO_PRESETS, type PlgDemoPreset } from '@/stores/usePlg'
import { useCatalogCopilotStore } from '@/stores/useCatalogCopilot'
import { CATALOG_SCENARIOS, isCatalogScenario } from '@/composables/catalogCopilotConfig'
import { useTrialLabStore } from '@/stores/useTrialLab'

const copilot = useCopilotStore()
const mobileNav = useMobileNav()
const mobileSearchOpen = ref(false)
const toast = useToast()

const router = useRouter()
const route = useRoute()

// The three "demo state" panels in the user menu are for whoever sets a demo up, not for the prospect
// watching it: opened on a shared screen they read "Demo controls — not part of the product". They show
// once the address has carried `?demo=1` (remembered for this tab) and go again with `?demo=0`.
const DEMO_CONTROLS_KEY = 'mp.demo-controls'
const demoControls = ref(false)
watch(() => route.query.demo, (flag) => {
  try {
    if (flag === '1') sessionStorage.setItem(DEMO_CONTROLS_KEY, '1')
    else if (flag === '0') sessionStorage.removeItem(DEMO_CONTROLS_KEY)
    demoControls.value = sessionStorage.getItem(DEMO_CONTROLS_KEY) === '1'
  } catch {
    demoControls.value = flag === '1'
  }
}, { immediate: true })
const accountsStore = useAccountsStore()
const assistantPillHover = ref(false)
const trialLab = useTrialLabStore()

const searchOpen = ref(false)
const searchQuery = ref('')
const currentAccountId = computed(() => accountsStore.activeId)
const settingsRoute = computed(() => ({ name: 'Settings' as const, params: { accountId: currentAccountId.value } }))
const appsRoute = computed(() => ({ name: 'AppStore' as const, params: { accountId: currentAccountId.value } }))

// While a Trial Lab session is active the switcher shows only that trial
// workspace — a brand-new user has no other accounts to switch to.
const accounts = computed(() => {
  const session = trialLab.session
  return session ? accountsStore.accounts.filter(a => a.id === session.accountId) : accountsStore.accounts
})
function exitTrialSession(closeUserMenu: () => void) {
  trialLab.endSession({ removeAccount: true })
  closeUserMenu()
  toast.info('Trial session ended — back to the demo account')
  router.push(`/accounts/${accountsStore.activeId}/dashboard`)
}

const searchSources = computed(() => [
  { group: 'Dashboards', icon: 'layout-dashboard', title: 'Marketing Dashboard', subtitle: 'Performance, revenue, and audience widgets', route: { name: 'Dashboard' as const, params: { accountId: currentAccountId.value } } },
  { group: 'Dashboards', icon: 'layout-list', title: 'Manage dashboards', subtitle: 'Create, edit, and assign dashboards', route: { name: 'DashboardsList' as const, params: { accountId: currentAccountId.value } } },
  { group: 'Commerce', icon: 'shopping-cart', title: 'Sales orders', subtitle: 'Find orders, payments, and fulfillment status', route: { name: 'SalesOrders' as const, params: { accountId: currentAccountId.value } } },
  { group: 'Marketing', icon: 'mail', title: 'Email campaigns', subtitle: 'Search campaigns, tags, folders, and sends', route: { name: 'EmailCampaigns' as const, params: { accountId: currentAccountId.value } } },
  { group: 'Contacts', icon: 'users', title: 'Contacts', subtitle: 'Profiles, lists, segments, and fields', route: { name: 'AllContacts' as const, params: { accountId: currentAccountId.value } } },
  { group: 'AI', icon: 'sparkles', title: 'Da Vinci insights', subtitle: 'Ask for automations, insights, and widget ideas', route: { name: 'DaVinciDashboard' as const, params: { accountId: currentAccountId.value } } },
  { group: 'Apps', icon: 'puzzle', title: 'Installed apps', subtitle: 'Connectors available for this customer', route: appsRoute.value },
  { group: 'Admin', icon: 'settings', title: 'Settings', subtitle: 'Company, billing, users, and permissions', route: settingsRoute.value },
])

const filteredSearchGroups = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const results = query
    ? searchSources.value.filter((item) =>
      item.title.toLowerCase().includes(query)
      || item.subtitle.toLowerCase().includes(query)
      || item.group.toLowerCase().includes(query),
    )
    : searchSources.value.slice(0, 6)

  return Object.entries(
    results.reduce<Record<string, typeof results>>((groups, item) => {
      groups[item.group] = [...(groups[item.group] ?? []), item]
      return groups
    }, {}),
  )
})

function showAppbarNotice(message: string) {
  toast.info(message)
}

function navigateToRoute(routeLocation: object) {
  searchOpen.value = false
  mobileSearchOpen.value = false
  router.push(routeLocation)
}

function askDaVinciFromSearch() {
  // The palette says "Ask Da Vinci about “…”" — so the drawer must open on THAT question, not blank.
  const prompt = searchQuery.value.trim()
  searchOpen.value = false
  mobileSearchOpen.value = false
  if (prompt) {
    copilot.openWithPrompt(prompt)
    searchQuery.value = ''
  } else {
    copilot.open()
  }
}

const assistantMenuOpen = ref(false)

function openCopilot() {
  assistantMenuOpen.value = false
  copilot.open()
}

function openAiExperience() {
  assistantMenuOpen.value = false
  router.push({ name: 'DaVinciExperience', params: { accountId: currentAccountId.value } })
}

// PLG demo state switcher — stakeholder-facing demo control, not product UI.
const plgStore = usePlgStore()
const plgPresetItems = PLG_DEMO_PRESETS
const plgPresetValue = ref<PlgDemoPreset | null>(null)
watch(plgPresetValue, (preset) => {
  if (!preset) return
  plgStore.applyDemoPreset(preset)
  const label = PLG_DEMO_PRESETS.find(p => p.key === preset)?.label ?? preset
  showAppbarNotice(`PLG demo state applied: ${label}`)
})
// The preset selection is per-account; clear the control on account switch.
watch(() => accountsStore.activeId, () => {
  plgPresetValue.value = null
})
function resetPlgState() {
  plgStore.resetAccount()
  plgPresetValue.value = null
  showAppbarNotice('PLG demo state reset for this account.')
}

// Catalog Co-Pilot demo state — entitlement scenarios for the Products Da Vinci
// CTAs (per account, like the PLG state). Demo control, not product UI.
const catalogCopilot = useCatalogCopilotStore()
function onCatalogScenario(value: unknown) {
  if (!isCatalogScenario(value)) return
  catalogCopilot.setScenario(value)
  const label = CATALOG_SCENARIOS.find(s => s.key === value)?.label ?? value
  showAppbarNotice(`Catalog Co-Pilot demo state: ${label}`)
}
function resetCatalogDemo() {
  catalogCopilot.reset()
  showAppbarNotice('Catalog Co-Pilot demo state reset for this account.')
}

const createOpen = ref(false)

type CreateItem = {
  key: string
  icon: string
  title: string
  sub: string
  kbd: string
  action: () => void
}

const createItems = computed<CreateItem[]>(() => [
  {
    key: 'dashboard',
    icon: 'layout-dashboard',
    title: 'Dashboard',
    sub: 'Name it and start adding widgets',
    kbd: 'D',
    action: () => router.push({ name: 'DashboardsList', params: { accountId: currentAccountId.value } }),
  },
  {
    key: 'campaign',
    icon: 'mail',
    title: 'Email campaign',
    sub: 'One-off or A/B broadcast',
    kbd: 'E',
    action: () => router.push({ name: 'EmailCampaigns', params: { accountId: currentAccountId.value } }),
  },
  {
    key: 'segment',
    icon: 'user-round',
    title: 'Segment',
    sub: 'Build from CDP traits',
    kbd: 'S',
    action: () => router.push({ name: 'Segments', params: { accountId: currentAccountId.value } }),
  },
  {
    key: 'automation',
    icon: 'git-branch',
    title: 'Automation',
    sub: 'Multi-step journey',
    kbd: 'A',
    action: () => router.push({ name: 'Journeys', params: { accountId: currentAccountId.value } }),
  },
  {
    key: 'list',
    icon: 'list-checks',
    title: 'Contact list',
    sub: 'Upload or filter',
    kbd: 'L',
    action: () => router.push({ name: 'ContactLists', params: { accountId: currentAccountId.value } }),
  },
])

function runCreateItem(item: CreateItem) {
  createOpen.value = false
  item.action()
}

function handleCreateMenuKeydown(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
  const key = event.key.toLowerCase()
  const match = createItems.value.find((item) => item.kbd.toLowerCase() === key)
  if (!match) return
  event.preventDefault()
  runCreateItem(match)
}

// ── Command palette (universal search) ──────────────────────────────
// The items of MpSearchBar's panel: an AI "Ask" action always leads, then
// quick create actions + jump-to nav at rest, or filtered results while
// typing. MpSearchBar draws them as one flat, arrow-navigable list with section labels.
type PaletteItem = SearchBarItem & { run: () => void }

// Type tabs narrow results without retyping — "All" plus one tab per
// searchSources category, in first-seen order.
const paletteTypeTabs = computed<string[]>(() => {
  const seen = new Set<string>()
  const groups: string[] = []
  searchSources.value.forEach((s) => {
    if (!seen.has(s.group)) { seen.add(s.group); groups.push(s.group) }
  })
  return ['All', ...groups]
})
const activePaletteType = ref('All')

const paletteItems = computed<PaletteItem[]>(() => {
  const raw = searchQuery.value.trim()
  const q = raw.toLowerCase()
  const typeTab = activePaletteType.value
  const navItem = (s: (typeof searchSources.value)[number], label: string): PaletteItem => ({
    id: `nav-${s.title}`, kind: 'nav', sectionLabel: label, icon: s.icon,
    title: s.title, subtitle: s.subtitle, run: () => navigateToRoute(s.route),
  })
  const actionItem = (c: CreateItem, label: string): PaletteItem => ({
    id: `action-${c.key}`, kind: 'action', sectionLabel: label, icon: c.icon,
    title: `Create ${c.title.toLowerCase()}`, subtitle: c.sub,
    run: () => { searchOpen.value = false; c.action() },
  })

  const items: PaletteItem[] = [{
    id: 'ask',
    kind: 'ask',
    sectionLabel: '',
    icon: 'sparkles',
    title: raw ? `Ask Da Vinci about “${raw}”` : 'Ask Da Vinci anything',
    subtitle: raw
      ? 'Get an instant answer, automation, or insight'
      : 'Insights, automations, and answers across this workspace',
    run: askDaVinciFromSearch,
  }]

  // Quick-create actions aren't a searchSources category, so they only show
  // on "All" — a specific type tab narrows to just that category's results.
  const sources = typeTab === 'All' ? searchSources.value : searchSources.value.filter(s => s.group === typeTab)

  if (!q) {
    if (typeTab === 'All') createItems.value.forEach(c => items.push(actionItem(c, 'Quick actions')))
    sources.forEach(s => items.push(navItem(s, 'Suggested')))
  } else {
    sources
      .filter(s => s.title.toLowerCase().includes(q) || s.subtitle.toLowerCase().includes(q) || s.group.toLowerCase().includes(q))
      .forEach(s => items.push(navItem(s, 'Results')))
    if (typeTab === 'All') {
      createItems.value
        .filter(c => c.title.toLowerCase().includes(q) || c.sub.toLowerCase().includes(q))
        .forEach(c => items.push(actionItem(c, 'Actions')))
    }
  }
  return items
})

</script>

<template>
  <MpHeader>
    <template #start>
      <div class="appbar-search-group">
        <button
          type="button"
          class="appbar-hamburger-btn"
          aria-label="Open navigation menu"
          @click="mobileNav.toggle()"
        >
          <v-icon size="20">menu</v-icon>
        </button>

        <MpSearchBar
          v-model="searchQuery"
          v-model:open="searchOpen"
          v-model:tab="activePaletteType"
          :items="paletteItems"
          :tabs="paletteTypeTabs"
          placeholder="Find or Ask"
          ariaLabel="Universal AI search"
          shortcut="⌘K"
          @select="(item) => (item as PaletteItem).run()"
        >
          <template #brand><v-icon size="13" color="secondary">sparkles</v-icon> Da Vinci</template>
        </MpSearchBar>

        <button
          type="button"
          class="appbar-mobile-search-btn"
          aria-label="Search"
          @click="mobileSearchOpen = true"
        >
          <v-icon size="20">search</v-icon>
        </button>
      </div>
    </template>

    <template #actions>
      <div class="appbar-utilities">
        <PlgTrialChip />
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
          <v-card
            width="340"
            rounded="lg"
            flat
            border
            class="appbar-create-menu"
            tabindex="-1"
            @keydown="handleCreateMenuKeydown"
          >
            <div class="appbar-create-menu__label">Create new</div>
            <div class="appbar-create-menu__list">
              <button
                v-for="item in createItems"
                :key="item.key"
                type="button"
                class="appbar-create-row"
                @click="runCreateItem(item)"
              >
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

        <MpNotificationsMenu class="appbar-action-btn" />

        <v-tooltip text="Settings" location="bottom">
          <template #activator="{ props }">
            <v-btn v-bind="props" icon variant="text" class="appbar-action-btn" aria-label="Settings" :to="settingsRoute">
              <v-icon>settings</v-icon>
            </v-btn>
          </template>
        </v-tooltip>
      </div>

      <v-menu v-model="assistantMenuOpen" location="bottom end" offset="8" :close-on-content-click="false">
        <template #activator="{ props }">
          <button
            v-bind="props"
            type="button"
            class="assistant-pill"
            aria-label="AI Assistant"
            @mouseenter="assistantPillHover = true"
            @mouseleave="assistantPillHover = false"
          >
            <DvOrbitOrb :size="20" :speed="3" :inverse="assistantPillHover" />
            <span class="assistant-pill__label">Da Vinci</span>
            <v-icon size="14" class="assistant-pill__chevron">chevron-down</v-icon>
          </button>
        </template>

        <div class="assistant-menu-card">
          <div class="um-section um-section--last">
            <button type="button" class="um-item" @click="openCopilot">
              <v-icon class="um-item__icon" size="20">bot-message-square</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">Co-pilot</div>
                <div class="um-item__sub">Chat with Da Vinci in a side drawer</div>
              </div>
            </button>
            <button type="button" class="um-item" @click="openAiExperience">
              <v-icon class="um-item__icon" size="20">audio-lines</v-icon>
              <div class="um-item__body">
                <div class="um-item__title">AI experience</div>
                <div class="um-item__sub">Talk to Da Vinci in the AI-first workspace</div>
              </div>
            </button>
          </div>
        </div>
      </v-menu>
    </template>

    <template #end>
      <MpUserDropdown :accounts="accounts">
        <template #extra="{ close }">
              <template v-if="demoControls">
              <div class="um-item" role="group" aria-label="PLG demo state">
                <v-icon class="um-item__icon" size="20">flask-conical</v-icon>
                <div class="um-item__body">
                  <div class="um-item__title">PLG demo state</div>
                  <div class="um-item__sub">Demo controls — not part of the product</div>
                </div>
              </div>
              <div class="um-plg-demo">
                <!-- Compact menu control: detail-free so the user menu can't
                     resize under the pointer while it is open. -->
                <v-select
                  v-model="plgPresetValue"
                  :items="plgPresetItems"
                  item-title="label"
                  item-value="key"
                  hide-details
                  label="Subscription state"
                  class="um-plg-demo__select"
                />
                <v-btn
                  size="small"
                  variant="text"
                  class="text-none"
                  :disabled="!plgStore.hasExplicitState"
                  @click="resetPlgState"
                >
                  Reset
                </v-btn>
              </div>
              <div class="um-item" role="group" aria-label="Catalog Co-Pilot demo state">
                <v-icon class="um-item__icon" size="20">flask-conical</v-icon>
                <div class="um-item__body">
                  <div class="um-item__title">Catalog Co-Pilot demo</div>
                  <div class="um-item__sub">Demo controls — not part of the product</div>
                </div>
              </div>
              <div class="um-plg-demo">
                <!-- Compact menu control: detail-free so the user menu can't
                     resize under the pointer while it is open. -->
                <v-select
                  :model-value="catalogCopilot.scenario"
                  :items="CATALOG_SCENARIOS"
                  item-title="label"
                  item-value="key"
                  hide-details
                  label="Entitlement state"
                  class="um-plg-demo__select"
                  @update:model-value="onCatalogScenario"
                />
                <v-btn
                  size="small"
                  variant="text"
                  class="text-none"
                  :disabled="!catalogCopilot.hasDemoState"
                  @click="resetCatalogDemo"
                >
                  Reset
                </v-btn>
              </div>
              <div class="um-item" role="group" aria-label="Maropay demo state">
                <v-icon class="um-item__icon" size="20">flask-conical</v-icon>
                <div class="um-item__body">
                  <div class="um-item__title">Maropay demo state</div>
                  <div class="um-item__sub">Demo controls — not part of the product</div>
                </div>
              </div>
              <div class="um-plg-demo">
                <MaropayDemoControls class="flex-grow-1" />
              </div>
              </template>
              <template v-if="trialLab.session">
                <div class="um-divider" />
                <div class="um-subheader">Trial Lab</div>
                <button type="button" class="um-item" @click="$router.push({ name: 'TrialLabIndex' }); close()">
                  <v-icon class="um-item__icon" size="20">flask-conical</v-icon>
                  <div class="um-item__body"><div class="um-item__title">Back to Trial Lab</div><div class="um-item__sub">Compare the four onboarding variants</div></div>
                </button>
                <button type="button" class="um-item" @click="exitTrialSession(close)">
                  <v-icon class="um-item__icon" size="20">door-open</v-icon>
                  <div class="um-item__body"><div class="um-item__title">Exit trial session</div><div class="um-item__sub">Back to the demo account — removes this trial workspace</div></div>
                </button>
                <div class="um-divider" />
              </template>
        </template>
      </MpUserDropdown>
    </template>

    <!-- Mobile search overlay — icon-only trigger above expands into this full-screen search.
         Recorded raw-v-dialog exemption (P6-7): MpDialog's title-led header cannot host an
         input-led sheet whose field must stay fixed while results scroll — evaluated and kept
         2026-08-30 (GAPS §7). Vuetify supplies role="dialog"/aria-modal; the accessible name
         is the aria-label below. -->
    <v-dialog
      v-model="mobileSearchOpen"
      fullscreen
      transition="dialog-bottom-transition"
      aria-label="Universal AI search"
      class="appbar-mobile-search-dialog"
    >
      <v-card class="appbar-mobile-search-card">
        <div class="appbar-mobile-search-card__header">
          <!-- App-shell search, not a form field: label-free by design, and
               detail-free so the sheet header can't shift as you type. -->
          <v-text-field
            v-model="searchQuery"
            autofocus
            hide-details
            prepend-inner-icon="search"
            placeholder="Find or Ask"
            aria-label="Universal AI search"
            clearable
            class="appbar-mobile-search-field"
            @keydown.enter.prevent="askDaVinciFromSearch"
          />
          <v-btn icon variant="text" aria-label="Close search" @click="mobileSearchOpen = false">
            <v-icon>x</v-icon>
          </v-btn>
        </div>
        <div class="appbar-mobile-search-card__results">
          <div v-if="filteredSearchGroups.length">
            <div v-for="[group, items] in filteredSearchGroups" :key="group" class="appbar-search-group-results">
              <div class="appbar-search-group__label">{{ group }}</div>
              <button
                v-for="item in items"
                :key="`${group}-${item.title}`"
                type="button"
                class="appbar-search-result"
                @click="navigateToRoute(item.route)"
              >
                <v-avatar size="30" variant="tonal" color="primary">
                  <v-icon size="17">{{ item.icon }}</v-icon>
                </v-avatar>
                <span class="min-width-0">
                  <strong>{{ item.title }}</strong>
                  <small>{{ item.subtitle }}</small>
                </span>
                <v-icon size="16">arrow-right</v-icon>
              </button>
            </div>
          </div>
          <div v-else class="pa-5 text-center text-body-2 text-medium-emphasis">
            No local prototype results. Ask Da Vinci to explore this request.
          </div>
        </div>
        <div class="appbar-mobile-search-card__footer">
          <v-btn block color="secondary" variant="flat" class="text-none" @click="askDaVinciFromSearch">Ask Da Vinci</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </MpHeader>
</template>

<style scoped lang="scss">
@use '../../styles/user-menu-rows';

/* Classic chrome; the studio shell overrides this in shell-variants.css.
 *
 * P4-7 migrated this file onto the token scale. Two categories are deliberately
 * left as raw values, matching the exemptions recorded in the Phase 2/3
 * changelog:
 *   · Panel and popover MEASURES (menu card widths 280/360, scroll caps 380/480,
 *     search flex bases, media-query breakpoints) — these size a surface to its
 *     content, they are not steps on the spacing rhythm.
 *   · letter-spacing — a typographic axis with no scale in tokens.json.
 * Everything that is spacing, sizing, radius or type scale resolves to --mp-*.
 *
 * The mobile full-screen search below is intentionally NOT MpDialog: its header
 * is the search field itself, not a title bar, so the shell's header contract
 * does not fit it. Every other dialog in the app composes MpDialog. */

.min-width-0 {
  min-width: 0;
}

.appbar-search-group {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  /* Search measures, not spacing steps. */
  flex: 1 1 480px;
  max-width: 640px;
  min-width: var(--mp-layout-sectionRailWidth);
}

.appbar-utilities {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.appbar-utilities :deep(.appbar-action-btn) {
  /* P4-7: every control in this bar resolves to `component.control.height` —
     the same 40px baseline as buttons, form fields, table headers and nav rows.
     They were 36, which is on no scale stop.

     maropostDefaults.VBtn ships a blanket inline min-height + padding-inline
     meant for text buttons; it beats this rule's own height/width unless
     matched with !important, which is why these are squared off explicitly. */
  width: var(--mp-component-control-height) !important;
  height: var(--mp-component-control-height) !important;
  min-width: var(--mp-component-control-height) !important;
  min-height: var(--mp-component-control-height) !important;
  padding-inline: 0 !important;
  border-radius: var(--r-pill);
  color: var(--text-primary);
  /* Faint resting surface so the icons read as tappable controls, not glyphs
     floating on the light bar. Theme-adaptive via on-surface alpha. */
  background: var(--surface-interactive);
  opacity: 1;
  transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease);
}

.appbar-utilities :deep(.appbar-action-btn:hover),
.appbar-utilities :deep(.appbar-action-btn:focus-visible) {
  background: var(--surface-interactive-hover);
  color: var(--text-primary);
}

/* Focus keeps the shell's shared 2px accent ring (global.scss) on top of the
   hover tint; the tint alone was ~1.5:1 (WCAG 2.4.7 consistency — W-15). */
.appbar-utilities :deep(.appbar-action-btn:focus-visible) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.appbar-utilities :deep(.appbar-action-btn .v-icon) {
  font-size: var(--mp-fontSize-20);
}

.appbar-utilities :deep(.appbar-action-btn svg) {
  stroke-width: 2.25;
}

/* ── Assistant pill ─────────────────────────────── */
.assistant-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  height: var(--mp-component-control-height);
  padding-inline: var(--mp-component-listItem-paddingInline);
  /* --border-subtle is tuned for white cards; on the light bar it vanishes (≈1.05:1).
     A stronger on-surface edge + faint lift make the pill read as a control. */
  border: 1px solid var(--border-default);
  border-radius: var(--r-pill);
  background: var(--surface-primary);
  color: var(--text-primary);
  box-shadow: var(--elevation-raised);
  font: inherit;
  appearance: none;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 120ms ease, border-color 120ms ease;
}

.assistant-pill:hover {
  background: var(--dv-action-gradient);
  border-color: transparent;
  color: var(--dv-action-on-gradient);
}

.assistant-pill:hover :deep(.assistant-pill__chevron) {
  color: var(--dv-action-on-gradient);
}

/* Orb rings rest still in the pill and revolve on hover */
.assistant-pill :deep(.dv-orbit-orb__ring) {
  animation-play-state: paused;
}

.assistant-pill:hover :deep(.dv-orbit-orb__ring) {
  animation-play-state: running;
}

.assistant-pill:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  box-shadow: none;
}

.assistant-pill :deep(.v-icon) {
  color: rgb(var(--v-theme-secondary));
}

.assistant-pill__label {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.15;
  white-space: nowrap;
}

.assistant-pill :deep(.assistant-pill__chevron) {
  color: var(--muted);
}

.assistant-menu-card {
  width: 280px;
  background: var(--surface-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-menu-radius);
  box-shadow: var(--elevation-overlay);
  overflow: hidden;
}

/* Dark mode: --surface-primary matches the surface these menus float over —
   lift the panel onto the overlay surface instead. The shadow is already
   --elevation-overlay in both themes. */
.v-theme--maropostDark .assistant-menu-card {
  background: var(--surface-overlay);
}

.um-plg-demo {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  /* The 44px start inset aligns this control with the menu rows' label column
     (icon + listItem gap), so it reads as belonging to the row above it. */
  padding: 0 var(--mp-component-listItem-paddingInline) var(--mp-space-10) 44px;
}

.um-plg-demo__select {
  flex: 1;
  min-width: 0;
}

.appbar-search-group-results + .appbar-search-group-results {
  margin-top: var(--mp-space-8);
}

.appbar-search-group__label {
  padding: var(--mp-space-8) var(--mp-space-8) var(--mp-space-4);
  color: var(--muted);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: 1px;
  text-transform: uppercase;
}

.appbar-search-result {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--mp-space-10);
  width: 100%;
  /* Two-line row: the listItem floor plus its second line. */
  min-height: var(--mp-space-64);
  padding: var(--mp-component-listItem-paddingBlock) var(--mp-space-10);
  border: 0;
  border-radius: var(--mp-component-chip-radius);
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  text-align: left;
}

.appbar-search-result:hover,
.appbar-search-result:focus-visible {
  background: var(--surface-secondary);
}

.appbar-search-result:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  box-shadow: none;
}

.appbar-search-result strong,
.appbar-search-result small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.appbar-search-result strong {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.3;
}

.appbar-search-result small {
  margin-top: var(--mp-space-2);
  color: var(--muted);
  font-size: var(--mp-fontSize-12);
}

@media (max-width: 1180px) {
  .appbar-search-group {
    max-width: 420px;
  }
}

/* Tablet: hide account pill label text, shrink search */
@media (max-width: 900px) {
  .appbar-search-group {
    min-width: 160px;
    flex: 1 1 200px;
  }
  .assistant-pill {
    display: none;
  }
}

/* ── Hamburger + mobile search trigger — hidden above the mobile breakpoint ── */
.appbar-hamburger-btn,
.appbar-mobile-search-btn {
  display: none;
}

/* Mobile: collapse the inline search field to an icon-only trigger that opens
   a full-screen search overlay, and reveal the nav hamburger. The Create and
   utility buttons stay reachable — only the min-width squeeze goes away. */
@media (max-width: 640px) {
  .appbar-search-group {
    min-width: 0;
    flex: 0 0 auto;
  }

  .appbar-search-group :deep(.appbar-search--inline) {
    display: none;
  }

  .appbar-hamburger-btn,
  .appbar-mobile-search-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--mp-component-control-height);
    height: var(--mp-component-control-height);
    flex-shrink: 0;
    border: 0;
    border-radius: var(--r-pill);
    background: transparent;
    color: var(--text-primary);
    appearance: none;
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease);
  }

  .appbar-hamburger-btn:hover,
  .appbar-hamburger-btn:focus-visible,
  .appbar-mobile-search-btn:hover,
  .appbar-mobile-search-btn:focus-visible {
    background: var(--surface-interactive-hover);
  }

  /* Same shared ring as the desktop utilities (W-15). */
  .appbar-hamburger-btn:focus-visible,
  .appbar-mobile-search-btn:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

}

.appbar-mobile-search-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-radius: 0 !important;
}

.appbar-mobile-search-card__header {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-component-dialog-paddingCompact);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.appbar-mobile-search-field {
  flex: 1 1 auto;
}

.appbar-mobile-search-card__results {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: var(--mp-space-8);
}

.appbar-mobile-search-card__footer {
  padding: var(--mp-component-dialog-paddingCompact);
  border-top: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

/* ── Quick Create button + menu ─────────────────── */
/* Quiet utility icon — same voice as the bell/settings buttons beside it. */
.appbar-create-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  border: 0;
  border-radius: var(--r-pill);
  /* Match the sibling action buttons: faint resting surface + dark glyph so the
     whole utility cluster reads as one row of tappable controls. */
  background: var(--surface-interactive);
  color: var(--text-primary);
  font: inherit;
  appearance: none;
  cursor: pointer;
  flex-shrink: 0;
  transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease);
}

.appbar-create-btn :deep(svg) {
  stroke-width: 2.25;
}

.appbar-create-btn:hover,
.appbar-create-btn--open {
  background: var(--surface-interactive-hover);
  color: var(--text-primary);
}

.appbar-create-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  box-shadow: none;
}

.appbar-create-menu {
  border-color: var(--border-subtle);
  padding: var(--mp-space-8);
  overflow: hidden;
}

.appbar-create-menu__label {
  padding: var(--mp-space-8) var(--mp-space-8) var(--mp-space-6);
  color: var(--muted);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-medium);
  letter-spacing: 1px;
  text-transform: uppercase;
}

.appbar-create-menu__list {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-2);
}

.appbar-create-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--mp-component-listItem-gap);
  width: 100%;
  /* Two-line row: a deliberate 48 floor above the 36 menu-item floor. */
  min-height: var(--mp-space-48);
  padding: var(--mp-component-menu-itemPaddingBlock) var(--mp-component-listItem-paddingInline);
  border: 0;
  border-radius: var(--mp-component-chip-radius);
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  text-align: left;
}

.appbar-create-row:hover,
.appbar-create-row:focus-visible {
  background: var(--surface-interactive);
}

.appbar-create-row:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  box-shadow: none;
}

.appbar-create-row__icon {
  color: var(--text-primary);
  flex-shrink: 0;
}

.appbar-create-row__body strong,
.appbar-create-row__body small {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.appbar-create-row__body strong {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.3;
  color: var(--text-primary);
}

.appbar-create-row__body small {
  margin-top: var(--mp-space-2);
  color: var(--muted);
  font-size: var(--mp-fontSize-12);
}

.appbar-create-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--mp-component-chip-height-md);
  height: var(--mp-component-chip-height-md);
  padding: 0 var(--mp-component-chip-paddingInline);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-4);
  background: var(--surface-secondary);
  color: var(--muted);
  font-family: ui-monospace, "SF Mono", monospace;
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1;
}
</style>
