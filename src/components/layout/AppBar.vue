<script setup lang="ts">
import { computed, ref, toRaw, watch, mergeProps } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { orderStatusOf } from '@/commerce/orderRules'
import { useCopilotStore } from '@/stores/useCopilot'
import { routeAccess } from '@/router/access'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { buildNavGroups } from '@/navigation/appMenu'
import { SEARCH_PAGES, SUGGESTED_PAGES, searchPages, searchRecords } from '@/navigation/appSearch'
import type { Place } from '@/davinci/places'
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

// While a Trial Lab session's workspace is open the switcher shows only that
// workspace — a brand-new user has no other accounts to switch to.
const inTrialSession = computed(() => trialLab.session?.accountId === accountsStore.activeId)
const accounts = computed(() => (inTrialSession.value ? accountsStore.accounts.filter(a => a.id === accountsStore.activeId) : accountsStore.accounts))
function exitTrialSession(closeUserMenu: () => void) {
  trialLab.endSession({ removeAccount: true })
  closeUserMenu()
  toast.info('Trial session ended — back to the demo account')
  router.push(`/accounts/${accountsStore.activeId}/dashboard`)
}

function showAppbarNotice(message: string) {
  toast.info(message)
}

function navigateToRoute(routeLocation: RouteLocationRaw) {
  searchOpen.value = false
  mobileSearchOpen.value = false
  router.push(routeLocation)
}

function askDaVinciFromSearch() {
  // The palette says "Ask Da Vinci about “…”" — so the drawer must open on THAT question, not blank.
  const prompt = (searchQuery.value ?? '').trim()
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

const { own: ownAccount, products: accountProducts, orders: accountOrders, contacts: accountContacts } = useAccountRecords(currentAccountId)
const createItems = computed<CreateItem[]>(() => ALL_CREATE_ITEMS.filter((item) => item.key !== 'dashboard' || !ownAccount.value))
const ALL_CREATE_ITEMS: CreateItem[] = [
  {
    key: 'dashboard',
    icon: 'layout-dashboard',
    title: 'Dashboard',
    sub: 'Name it and start adding widgets',
    kbd: 'D',
    action: () => router.push({ name: 'DashboardsList', params: { accountId: currentAccountId.value }, query: { create: '1' } }),
  },
  {
    key: 'campaign',
    icon: 'mail',
    title: 'Email campaign',
    sub: 'One-off or A/B broadcast',
    kbd: 'E',
    action: () => router.push({ name: 'CreateEmailCampaign', params: { accountId: currentAccountId.value } }),
  },
  {
    key: 'segment',
    icon: 'user-round',
    title: 'Segment',
    sub: 'Build from CDP traits',
    kbd: 'S',
    action: () => router.push({ name: 'CreateSegmentNextGen', params: { accountId: currentAccountId.value } }),
  },
  {
    key: 'automation',
    icon: 'git-branch',
    title: 'Automation',
    sub: 'Multi-step journey',
    kbd: 'A',
    action: () => router.push({ name: 'CreateJourney', params: { accountId: currentAccountId.value } }),
  },
  {
    key: 'list',
    icon: 'list-checks',
    title: 'Contact list',
    sub: 'Upload or filter',
    kbd: 'L',
    action: () => router.push({ name: 'CreateList', params: { accountId: currentAccountId.value } }),
  },
]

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
// quick create actions + suggested pages at rest, or the pages, products,
// contacts and orders that match while typing. MpSearchBar draws them as one flat, arrow-navigable list with section labels.
type PaletteItem = SearchBarItem & { run: () => void }

// Type tabs narrow results without retyping. A tab is there when the account can open what it lists.
const canOpen = (name: 'Products' | 'SalesOrders') => routeAccess(router, accountsStore, { name, params: { accountId: currentAccountId.value } }).open
const paletteTypeTabs = computed<string[]>(() => [
  'All', 'Pages', ...(canOpen('Products') ? ['Products'] : []), 'Contacts', ...(canOpen('SalesOrders') ? ['Orders'] : []),
])
const activePaletteType = ref('All')

/** The pages of the menu and of Settings that this account may open. */
const openPages = computed(() => SEARCH_PAGES.filter((page) => routeAccess(router, accountsStore, page.to(currentAccountId.value), page.needs).open))

const pageIcons = Object.fromEntries(buildNavGroups('', 0).map((group) => [group.title, group.icon]))
const pageItem = (page: Place, label: string): PaletteItem => ({
  id: `page-${page.id}`, kind: 'nav', sectionLabel: label,
  icon: pageIcons[page.trail.split(' › ')[0]!] ?? (page.id.startsWith('settings/') ? 'settings' : 'bell'),
  title: page.label, subtitle: page.trail, run: () => navigateToRoute(page.to(currentAccountId.value)),
})

/** Rows for a kind of record: the ones that match, or the first few when its tab is open and nothing is typed. */
function recordItems<T>(tab: string, records: () => readonly T[], textOf: (record: T) => string, itemOf: (record: T) => Omit<PaletteItem, 'kind' | 'sectionLabel'>): PaletteItem[] {
  const own = activePaletteType.value === tab
  if (!own && activePaletteType.value !== 'All') return []
  if (!paletteTypeTabs.value.includes(tab)) return []
  const text = (searchQuery.value ?? '').trim()
  if (!text && !own) return []
  const found = text ? searchRecords(records(), text, own ? 10 : 3, textOf) : records().slice(0, 10)
  return found.map((record) => ({ ...itemOf(record), kind: 'nav', sectionLabel: tab }))
}
// Read raw: 54,000 contacts are looked through on a keystroke. `length` keeps the results following the list.
const allOf = <T,>(list: T[]): readonly T[] => (list.length ? toRaw(list) : [])
const inAccount = (name: string, params: Record<string, string>) => () => navigateToRoute({ name, params: { accountId: currentAccountId.value, ...params } })

const paletteItems = computed<PaletteItem[]>(() => {
  const raw = (searchQuery.value ?? '').trim()
  const q = raw.toLowerCase()
  const typeTab = activePaletteType.value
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

  if (typeTab === 'All' || typeTab === 'Pages') {
    const pages = q
      ? searchPages(q, typeTab === 'All' ? 5 : 12, openPages.value)
      : SUGGESTED_PAGES.flatMap((id) => openPages.value.filter((page) => page.id === id))
    pages.forEach((page) => items.push(pageItem(page, q ? 'Pages' : 'Suggested')))
  }
  // Quick-create actions only show on "All": lead at rest, after the pages while typing.
  if (typeTab === 'All') {
    const actions = createItems.value
      .filter((c) => !q || `create ${c.title} ${c.sub}`.toLowerCase().includes(q))
      .map((c): PaletteItem => ({
        id: `action-${c.key}`, kind: 'action', sectionLabel: q ? 'Actions' : 'Quick actions', icon: c.icon,
        title: `Create ${c.title.toLowerCase()}`, subtitle: c.sub,
        run: () => { searchOpen.value = false; c.action() },
      }))
    items.splice(q ? items.length : 1, 0, ...actions)
  }
  items.push(
    ...recordItems('Products', () => allOf(accountProducts.value), (p) => `${p.name} ${p.sku}`, (p) => ({
      id: `product-${p.id}`, icon: 'package', title: p.name, subtitle: p.sku, run: inAccount('ProductEdit', { productId: String(p.id) }),
    })),
    ...recordItems('Contacts', () => allOf(accountContacts.value), (c) => `${c.firstName} ${c.lastName} ${c.email}`, (c) => ({
      id: `contact-${c.id}`, icon: 'user', title: `${c.firstName} ${c.lastName}`, subtitle: c.email, run: inAccount('ContactDetail', { id: String(c.id) }),
    })),
    ...recordItems('Orders', () => allOf(accountOrders.value), (o) => `${o.orderNumber} ${o.customer.name}`, (o) => ({
      id: `order-${o.id}`, icon: 'shopping-cart', title: `Order ${o.orderNumber}`, subtitle: `${o.customer.name} · ${orderStatusOf(o)}`, run: inAccount('OrderDetail', { orderId: String(o.id) }),
    })),
  )
  return items
})

/** The same results for the phone's full-screen search, by section. Asking and creating have their own buttons there. */
const searchGroups = computed(() => {
  const groups = new Map<string, PaletteItem[]>()
  for (const item of paletteItems.value) {
    if (item.kind === 'nav') groups.set(item.sectionLabel, [...(groups.get(item.sectionLabel) ?? []), item])
  }
  return [...groups]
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
          aria-controls="app-sidebar"
          :aria-expanded="mobileNav.mobileNavOpen.value"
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
          shortcut="K"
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
            <!-- Off while the menu is open: a tooltip open inside the menu's button stops Tab from entering the menu. -->
            <v-tooltip text="Quick create" location="bottom" :disabled="createOpen">
              <template #activator="{ props: tooltipProps }">
                <button
                  v-bind="mergeProps(menuProps, tooltipProps)"
                  type="button"
                  class="appbar-create-btn"
                  :class="{ 'appbar-create-btn--open': createOpen }"
                  aria-label="Quick create"
                  aria-haspopup="dialog"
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
            aria-haspopup="dialog"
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
              <template v-if="inTrialSession">
                <div class="um-divider" />
                <div class="um-subheader">Trial Lab</div>
                <button type="button" class="um-item" @click="$router.push({ name: 'TrialLabIndex' }); close()">
                  <v-icon class="um-item__icon" size="20">flask-conical</v-icon>
                  <div class="um-item__body"><div class="um-item__title">Back to Trial Lab</div><div class="um-item__sub">Compare the ways into a trial</div></div>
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
          <div v-if="searchGroups.length">
            <div v-for="[group, items] in searchGroups" :key="group" class="appbar-search-group-results">
              <div class="appbar-search-group__label">{{ group }}</div>
              <button
                v-for="item in items"
                :key="item.id"
                type="button"
                class="appbar-search-result"
                @click="item.run()"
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
            No results. Ask Da Vinci about it instead.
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
// Search group, utility buttons, Da Vinci pill, quick create: shared with the replica's bar.
@use '../../styles/appbar-parts';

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


/* ── Hamburger + mobile search trigger — each hidden above its own breakpoint ── */
.appbar-hamburger-btn,
.appbar-mobile-search-btn {
  display: none;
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

/* The sidebar is a temporary drawer below the split breakpoint (App.vue: smAndDown), so its
   hamburger has to exist exactly then — not only at phone width, which left 641-959px with a
   closed drawer nothing could open. */
@media (max-width: $mp-layout-breakpointSplit - 1px) {
  .appbar-hamburger-btn {
    display: inline-flex;
  }
}

/* Mobile: collapse the inline search field to an icon-only trigger that opens
   a full-screen search overlay. The Create and utility buttons stay reachable —
   only the min-width squeeze goes away. */
@media (max-width: 640px) {
  .appbar-search-group {
    min-width: 0;
    flex: 0 0 auto;
  }

  .appbar-search-group :deep(.appbar-search--inline) {
    display: none;
  }

  .appbar-mobile-search-btn {
    display: inline-flex;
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
</style>
