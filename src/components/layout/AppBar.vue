<script setup lang="ts">
import { computed, ref, watch, nextTick, mergeProps, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCopilotStore } from '@/stores/useCopilot'
import { LANGUAGES, useUserProfile, type LanguageCode } from '@/stores/useUserProfile'
import { forgetStartChoice } from '@/visitor/startChoice'
import { useAppTheme, type ThemeMode } from '@/composables/useAppTheme'
import { useMobileNav } from '@/composables/useMobileNav'
import { mp_layout_appbarHeight } from '@/design-tokens/generated/tokens'
import { useToast } from '@/composables/useToast'
import DvOrbitOrb from '@/components/copilot/voice/DvOrbitOrb.vue'
import MpNotificationsMenu from '@/components/MpNotificationsMenu.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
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
const { mode, setMode } = useAppTheme()

const themeToggleValue = computed({
  get: () => mode.value,
  set: (value: ThemeMode) => setMode(value),
})

const assistantPillHover = ref(false)
const profileStore = useUserProfile()
const trialLab = useTrialLabStore()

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
const searchOpen = ref(false)
const searchQuery = ref('')
// The combobox role belongs on the <input> alone. v-text-field's `role` prop also
// paints it on the .v-field wrapper — a second combobox with no aria-expanded
// (WCAG W-05) — so it is set here instead; the aria-* attrs reach the input as attrs.
// (A ref on the field itself would be overwritten by the menu activator's own ref.)
const searchGroup = ref<HTMLElement | null>(null)
onMounted(() => searchGroup.value?.querySelector('.appbar-search input')?.setAttribute('role', 'combobox'))

const currentAccountId = computed(() => accountsStore.activeId)
const settingsRoute = computed(() => ({ name: 'Settings' as const, params: { accountId: currentAccountId.value } }))
const billingRoute = computed(() => ({ name: 'Billing' as const, params: { accountId: currentAccountId.value } }))
const profileRoute = computed(() => ({ name: 'SettingsGeneral' as const, params: { accountId: currentAccountId.value } }))
const whatsNewRoute = computed(() => ({ name: 'WhatsNew' as const, params: { accountId: currentAccountId.value } }))
const appsRoute = computed(() => ({ name: 'AppStore' as const, params: { accountId: currentAccountId.value } }))

// While a Trial Lab session is active the switcher shows only that trial
// workspace — a brand-new user has no other accounts to switch to.
const accounts = computed(() => {
  const session = trialLab.session
  return session ? accountsStore.accounts.filter(a => a.id === session.accountId) : accountsStore.accounts
})
const activeAccountId = computed(() => accountsStore.activeId)

function exitTrialSession() {
  trialLab.endSession({ removeAccount: true })
  closeUserMenu()
  toast.info('Trial session ended — back to the demo account')
  router.push(`/accounts/${accountsStore.activeId}/dashboard`)
}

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
  toast.success(`Language changed to ${profileStore.currentLanguage.label}`)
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

function openStub(label: string) {
  showAppbarNotice(`${label} is not available yet.`)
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
// A keyboard-driven command menu: an AI "Ask" action always leads, then
// quick create actions + jump-to nav at rest, or filtered results while
// typing. Rendered as one flat, arrow-navigable list with section labels.
type PaletteItem = {
  id: string
  kind: 'ask' | 'action' | 'nav'
  sectionLabel: string
  icon: string
  title: string
  subtitle?: string
  run: () => void
}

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

const activeIndex = ref(0)

// Land on the first real result when a query is present (type → Enter goes
// there); otherwise highlight the Ask row so Enter asks Da Vinci.
function resetActiveIndex() {
  const firstResult = paletteItems.value.findIndex(i => i.kind !== 'ask')
  activeIndex.value = searchQuery.value.trim() && firstResult !== -1 ? firstResult : 0
}
watch(searchQuery, resetActiveIndex)
watch(activePaletteType, resetActiveIndex)
watch(searchOpen, (open) => {
  if (open) resetActiveIndex()
  else activePaletteType.value = 'All'
})

function moveActive(delta: number) {
  const n = paletteItems.value.length
  if (!n) return
  activeIndex.value = (activeIndex.value + delta + n) % n
  nextTick(() => {
    document.getElementById(`palette-opt-${activeIndex.value}`)?.scrollIntoView({ block: 'nearest' })
  })
}

function onSearchKeydown(event: KeyboardEvent) {
  switch (event.key) {
    case 'ArrowDown': event.preventDefault(); searchOpen.value = true; moveActive(1); break
    case 'ArrowUp': event.preventDefault(); moveActive(-1); break
    case 'Enter': {
      event.preventDefault()
      paletteItems.value[activeIndex.value]?.run()
      break
    }
    case 'Escape': searchOpen.value = false; break
  }
}

</script>

<template>
  <v-app-bar :height="Number.parseInt(mp_layout_appbarHeight, 10)" color="surface" flat class="mp-appbar">
    <div class="mp-appbar-shell w-100 d-flex align-center px-4 gap-2">
      <div ref="searchGroup" class="appbar-search-group">
        <button
          type="button"
          class="appbar-hamburger-btn"
          aria-label="Open navigation menu"
          @click="mobileNav.toggle()"
        >
          <v-icon size="20">menu</v-icon>
        </button>

        <v-menu v-model="searchOpen" location="bottom start" offset="8" :close-on-content-click="false">
          <template #activator="{ props }">
            <!-- App-shell search, not a form field: the pill is label-free by
                 design (see .appbar-search) and suppresses details so the app bar
                 row height can never shift. -->
            <v-text-field
              v-bind="props"
              v-model="searchQuery"
              hide-details
              prepend-inner-icon="search"
              placeholder="Find or Ask"
              aria-label="Universal AI search"
              class="appbar-search appbar-search--inline"
              bg-color="surface"
              clearable
              aria-controls="cmd-palette-list"
              :aria-expanded="searchOpen"
              :aria-activedescendant="searchOpen ? `palette-opt-${activeIndex}` : undefined"
              @focus="searchOpen = true"
              @keydown="onSearchKeydown"
            >
              <template #append-inner>
                <kbd class="appbar-search-cmd">⌘K</kbd>
              </template>
            </v-text-field>
          </template>
          <v-card width="640" max-width="calc(100vw - 32px)" rounded="lg" flat border class="cmd-palette">
            <div v-if="paletteTypeTabs.length > 1" class="cmd-palette__tabs" role="group" aria-label="Filter results by type">
              <button
                v-for="tab in paletteTypeTabs"
                :key="tab"
                type="button"
                class="cmd-palette__tab"
                :class="{ 'cmd-palette__tab--active': tab === activePaletteType }"
                :aria-pressed="tab === activePaletteType"
                @mousedown.prevent
                @click="activePaletteType = tab"
              >{{ tab }}</button>
            </div>
            <ul id="cmd-palette-list" class="cmd-palette__list" role="listbox" aria-label="Search results and actions">
              <template v-for="(item, i) in paletteItems" :key="item.id">
                <li
                  v-if="item.sectionLabel && item.sectionLabel !== paletteItems[i - 1]?.sectionLabel"
                  class="cmd-palette__section-label"
                  role="presentation"
                >
                  {{ item.sectionLabel }}
                </li>
                <li role="presentation">
                  <button
                    :id="`palette-opt-${i}`"
                    type="button"
                    role="option"
                    :aria-selected="i === activeIndex"
                    class="cmd-row"
                    :class="{ 'cmd-row--active': i === activeIndex, 'cmd-row--ask': item.kind === 'ask' }"
                    @click="item.run()"
                    @mouseenter="activeIndex = i"
                  >
                    <span class="cmd-row__icon" :class="{ 'cmd-row__icon--ask': item.kind === 'ask' }">
                      <v-icon size="17">{{ item.icon }}</v-icon>
                    </span>
                    <span class="cmd-row__body">
                      <span class="cmd-row__title">{{ item.title }}</span>
                      <span v-if="item.subtitle" class="cmd-row__sub">{{ item.subtitle }}</span>
                    </span>
                    <kbd v-if="i === activeIndex" class="cmd-row__enter">↵</kbd>
                    <v-icon v-else-if="item.kind === 'nav'" size="15" class="cmd-row__chev">arrow-right</v-icon>
                  </button>
                </li>
              </template>
            </ul>
            <div class="cmd-palette__footer">
              <span class="cmd-hint"><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
              <span class="cmd-hint"><kbd>↵</kbd> Open</span>
              <span class="cmd-hint"><kbd>esc</kbd> Close</span>
              <span class="cmd-palette__brand"><v-icon size="13" color="secondary">sparkles</v-icon> Da Vinci</span>
            </div>
          </v-card>
        </v-menu>

        <button
          type="button"
          class="appbar-mobile-search-btn"
          aria-label="Search"
          @click="mobileSearchOpen = true"
        >
          <v-icon size="20">search</v-icon>
        </button>
      </div>

      <v-spacer />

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

      <span class="appbar-divider" aria-hidden="true"></span>

      <v-menu v-model="userMenuOpen" location="bottom end" offset="8" :close-on-content-click="false">
        <template #activator="{ props }">
          <button
            v-bind="props"
            type="button"
            aria-label="Open user menu"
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
                  <v-chip size="x-small" variant="tonal" color="primary">{{ userRole }}</v-chip>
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
                  <button type="button" class="um-item" @click="$router.push({ name: 'TrialLabIndex' }); closeUserMenu()">
                    <v-icon class="um-item__icon" size="20">flask-conical</v-icon>
                    <div class="um-item__body"><div class="um-item__title">Back to Trial Lab</div><div class="um-item__sub">Compare the four onboarding variants</div></div>
                  </button>
                  <button type="button" class="um-item" @click="exitTrialSession">
                    <v-icon class="um-item__icon" size="20">door-open</v-icon>
                    <div class="um-item__body"><div class="um-item__title">Exit trial session</div><div class="um-item__sub">Back to the demo account — removes this trial workspace</div></div>
                  </button>
                  <div class="um-divider" />
                </template>
                <button type="button" class="um-item um-item--danger" @click="openStub('Sign out'); closeUserMenu()">
                  <v-icon class="um-item__icon" size="20">log-out</v-icon>
                  <div class="um-item__body"><div class="um-item__title">Sign Out</div></div>
                </button>
              </div>
            </div>
          </div>
      </v-menu>
    </div>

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
  </v-app-bar>
</template>

<style scoped lang="scss">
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
.mp-appbar {
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-primary);
}

.mp-appbar :deep(.v-toolbar__content) {
  background: transparent;
}

.mp-appbar-shell {
  min-width: 0;
  padding: 0 var(--mp-space-24);
  height: 100%;
  /* Transparent so the header (.mp-appbar) is the single painted surface —
     lets the shell-variant nav color show through instead of a white wrapper. */
  background: transparent;
}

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

.appbar-divider {
  display: block;
  width: 1px;
  height: var(--mp-space-24);
  margin-inline: var(--mp-space-8);
  background: var(--border-default);
  flex-shrink: 0;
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

.um-divider {
  height: 1px;
  background: var(--border-subtle);
}

.um-section {
  padding: var(--mp-space-6) var(--mp-space-8);
}

.um-section--last {
  padding-bottom: var(--mp-space-10);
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

.um-subheader {
  padding: var(--mp-space-10) var(--mp-component-listItem-paddingInline) var(--mp-space-4);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 1.2px;
}

/* A menu row is a nav row: same `component.listItem.*` geometry as AppSidebar,
   MpSectionRail and MpListRow (P4-7). */
.um-item {
  display: flex;
  align-items: center;
  gap: var(--mp-component-listItem-gap);
  min-height: var(--mp-component-listItem-minHeight);
  padding: var(--mp-component-listItem-paddingBlock) var(--mp-component-listItem-paddingInline);
  border-radius: var(--mp-component-nav-itemRadius);
  cursor: pointer;
  transition: background var(--dur-fast) var(--ease), transform 80ms ease;
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  font: inherit;
  color: inherit;
}

.um-item:hover,
.um-item:focus-visible {
  background: var(--surface-interactive);
}

.um-item:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
}

.um-item:active {
  transform: scale(0.99);
}

.um-item--active {
  background: rgba(var(--v-theme-primary), 0.08);
}

.um-item--active:hover {
  background: rgba(var(--v-theme-primary), 0.12);
}

.um-item--active .um-item__title {
  color: rgb(var(--v-theme-primary));
  font-weight: var(--mp-fontWeight-semibold);
}

.um-item__icon {
  color: var(--muted);
  flex-shrink: 0;
}

/* The Da Vinci mark stays full-ink in menus — never muted like generic icons */
.um-item__icon.dv-orbit-orb {
  color: var(--text-primary);
}

.um-item:hover .um-item__icon {
  color: var(--text-primary);
}

.um-item__avatar {
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-bold);
}

.um-item__body {
  flex: 1;
  min-width: 0;
}

.um-item__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.3;
  color: var(--text-primary);
}

.um-item__sub {
  font-size: var(--mp-fontSize-12);
  line-height: 1.3;
  color: var(--muted);
  margin-top: var(--mp-space-2);
}

.um-item--danger .um-item__title,
.um-item--danger .um-item__icon {
  color: rgb(var(--v-theme-error)) !important;
}

.um-item--danger:hover {
  background: rgba(var(--v-theme-error), 0.06);
}

.um-account-trigger {
  cursor: pointer;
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
  border-color: color-mix(in oklch, rgb(var(--v-theme-primary)) 40%, transparent);
  box-shadow: 0 0 0 3px rgba(var(--v-theme-primary), 0.08);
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

.appbar-search {
  flex: 1 1 auto;
  min-width: 200px;
}

:deep(.appbar-search .v-field) {
  border-radius: var(--r-pill);
  background: var(--surface-secondary);
  border: 1px solid var(--border-default);
}

:deep(.appbar-search .v-field__outline) {
  --v-field-border-opacity: 0;
}

:deep(.appbar-search .v-field--focused .v-field__outline) {
  --v-field-border-opacity: 0;
}

:deep(.appbar-search .v-field--focused) {
  background: var(--surface-primary);
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
  border-color: var(--accent);
}

/* P4-7/P4-4: the app bar's search and the data-table toolbar's search are the
   two search fields in the product — both now resolve to the same control-height
   token, so they cannot drift. This one was 34 + padding; that one was 38. */
:deep(.appbar-search .v-field) {
  box-sizing: border-box;
  min-height: var(--mp-component-control-height);
}

/* Vuetify's field wrapper top-aligns its content (align-items: flex-start,
   for the floating label this pill doesn't have). With the input flattened to
   its line box below, that pinned the text to the top of the 40px pill while
   the prepend icon and ⌘K chip stayed centred — so centre the wrapper, as the
   toolbar search already does. */
:deep(.appbar-search .v-field__field) {
  align-items: center;
}

:deep(.appbar-search .v-field__input) {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  min-height: 0 !important;
  padding-block: 0 !important;
}

:deep(.appbar-search input::placeholder) {
  /* Same 14px as the input text — a smaller placeholder read as a second type
     size in the one control (field-rework sweep). */
  color: var(--muted);
  font-weight: var(--mp-fontWeight-medium);
  opacity: 1;
}

:deep(.appbar-search .v-field__prepend-inner .v-icon) {
  color: var(--muted);
}

.appbar-search-cmd {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: var(--mp-space-2) var(--mp-space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--r-pill);
  background: transparent;
  color: var(--muted);
  font-family: ui-monospace, "SF Mono", monospace;
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-medium);
  white-space: nowrap;
}

/* ── Command palette (desktop universal search) ─────────────────────── */
.cmd-palette {
  border-color: var(--border-subtle);
  overflow: hidden;
  box-shadow: var(--elevation-modal);
}

.cmd-palette__list {
  max-height: min(60vh, 480px);
  overflow-y: auto;
  padding: var(--mp-space-6);
  margin: 0;
  list-style: none;
}

.cmd-palette__tabs {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
  padding: var(--mp-space-8) var(--mp-space-10);
  overflow-x: auto;
  border-bottom: 1px solid var(--border-subtle);
}

.cmd-palette__tab {
  flex-shrink: 0;
  padding: var(--mp-space-4) var(--mp-space-10);
  border: 0;
  border-radius: var(--mp-radius-full);
  background: transparent;
  color: var(--muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  cursor: pointer;
  transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease);
}

.cmd-palette__tab:hover {
  background: var(--surface-interactive-hover);
  color: var(--text-primary);
}

.cmd-palette__tab--active {
  background: var(--surface-interactive-active);
  color: var(--text-primary);
}

.cmd-palette__tab:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--focus-ring);
}

.cmd-palette__section-label {
  padding: var(--mp-space-10) var(--mp-space-10) var(--mp-space-4);
  color: var(--muted);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  letter-spacing: 0.6px;
  text-transform: uppercase;
}

.cmd-row {
  display: grid;
  grid-template-columns: var(--mp-space-32) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--mp-component-listItem-gap);
  width: 100%;
  min-height: var(--mp-component-listItem-minHeight);
  padding: var(--mp-component-listItem-paddingBlock) var(--mp-space-10);
  border: 0;
  border-radius: var(--mp-component-nav-itemRadius);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
  font: inherit;
  text-align: left;
  scroll-margin: var(--mp-space-6);
  transition: background var(--dur-fast) var(--ease);
}

.cmd-row--active {
  background: var(--surface-interactive-hover);
}

.cmd-row:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--focus-ring);
}

.cmd-row__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  border-radius: var(--mp-component-chip-radius);
  background: var(--surface-interactive);
  color: var(--text-primary);
}

.cmd-row--active .cmd-row__icon {
  background: var(--surface-interactive-active);
}

.cmd-row__icon--ask,
.cmd-row--active .cmd-row__icon--ask {
  background: var(--dv-action-gradient);
  color: var(--dv-action-on-gradient);
}

.cmd-row__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.cmd-row__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cmd-row--ask .cmd-row__title {
  font-weight: var(--mp-fontWeight-semibold);
}

.cmd-row__sub {
  margin-top: var(--mp-space-2);
  font-size: var(--mp-fontSize-12);
  line-height: 1.3;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cmd-row__chev {
  color: var(--muted);
  opacity: 0;
}

.cmd-row:hover .cmd-row__chev {
  opacity: 0.55;
}

.cmd-row__enter,
.cmd-palette__footer kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--mp-component-chip-height-sm);
  height: var(--mp-component-chip-height-sm);
  padding: 0 var(--mp-space-6);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-4);
  background: var(--surface-primary);
  color: var(--muted);
  font-family: ui-monospace, "SF Mono", monospace;
  font-size: var(--mp-fontSize-11);
  line-height: 1;
}

.cmd-palette__footer {
  display: flex;
  align-items: center;
  gap: var(--mp-space-14);
  padding: var(--mp-space-8) var(--mp-space-12);
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-secondary);
}

.cmd-hint {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  color: var(--muted);
}

.cmd-palette__brand {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-6);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--muted);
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

  .appbar-search--inline {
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
