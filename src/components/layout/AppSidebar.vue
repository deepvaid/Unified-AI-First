<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { routeAccess } from '@/router/access'
import { useAccountsStore } from '@/stores/useAccounts'
import { appsFor } from '@/navigation/apps'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { buildNavGroups } from '@/navigation/appMenu'
import type { NavGroup, NavItem, NavSubGroup, SidebarMenu } from '@/navigation/appMenu'
import { usePlgStore } from '@/stores/usePlg'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { Crown } from 'lucide-vue-next'
import maropostLogo from '@/assets/maropost-logo.svg?raw'
import { useMobileNav } from '@/composables/useMobileNav'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { writeStored } from '@/utils/browserStorage'
import { mp_layout_sidebarWidth, mp_layout_sidebarRailWidth } from '@/design-tokens/generated/tokens'

// P4-7. VNavigationDrawer takes numeric widths, so the shell can't read a CSS
// custom property here — it reads the generated TS token instead. Before this,
// tokens.json and CLAUDE.md both documented 248/72 while the component rendered
// 240/64: the tokens described a layout nothing actually used (P1-4 deferred
// exactly this adoption to P4-7).
const SIDEBAR_WIDTH = Number.parseInt(mp_layout_sidebarWidth, 10)
const RAIL_WIDTH = Number.parseInt(mp_layout_sidebarRailWidth, 10)

const props = defineProps<{
  modelValue: boolean
  rail: boolean
  temporary?: boolean
  /** A whole menu to draw in place of this app's own (its groups, logo target and progress pill). */
  menu?: SidebarMenu
}>()

const emit = defineEmits<{
  'update:modelValue': [val: boolean]
  'update:rail': [val: boolean]
}>()

const accountsStore = useAccountsStore()
const plgStore = usePlgStore()

// PLG onboarding — pinned "Get started" entry above the nav (reactive; the
// guide store updates as tasks complete anywhere in the app, and the total
// follows the subscription/goal-filtered plan).
const onboardingStore = useOnboardingStore()
const onboardingDone = computed(() => onboardingStore.doneCount)
const onboardingTotal = computed(() => onboardingStore.totalCount)
const onboardingProgress = computed(() => onboardingStore.progress)

// ─── Navigation Structure ────────────────────────────────────
interface InstalledAppItem {
  title: string
  icon: string
  status: 'Active' | 'Available'
  route: string
}

const { mobileNavOpen } = useMobileNav()

const localDrawer = ref(props.modelValue)
const localRail = ref(props.rail)
// On a temporary (mobile) drawer, always render the full expanded nav — rail
// mode (icon-only + hover flyouts) is a desktop-hover pattern that doesn't
// work on touch, and there's no width pressure inside an overlay anyway.
const effectiveRail = computed(() => props.temporary ? false : localRail.value)
// The drawer's open/closed state is driven by different sources depending on
// mode: desktop uses the parent-synced `localDrawer`; mobile uses the shared
// mobile-nav flag so the AppBar hamburger (a sibling component) can open it
// without App.vue having to wire a prop between the two.
const drawerModel = computed<boolean>({
  get: () => (props.temporary ? mobileNavOpen.value : localDrawer.value),
  set: (value: boolean) => {
    if (props.temporary) mobileNavOpen.value = value
    else localDrawer.value = value
  },
})
const sidebarMode = computed<'expanded' | 'rail'>(() => effectiveRail.value ? 'rail' : 'expanded')
const railHoveredSubGroup = ref<string | null>(null)
const railOpenGroup = ref<string | null>(null)

/** The rail menus that are open, by group. */
const railOpen = ref<Record<string, boolean>>({})

function setRailOpen(group: NavGroup, open: boolean) {
  railOpen.value = { ...railOpen.value, [keyOf(group)]: open }
  if (open) {
    railOpenGroup.value = keyOf(group)
  } else {
    railHoveredSubGroup.value = null
    if (railOpenGroup.value === keyOf(group)) railOpenGroup.value = null
  }
}

// ─── Keyboard ────────────────────────────────────────────────
// The same as icons and in full: the menu is one Tab stop, Up and Down move between its rows, and Right
// or Enter opens a module's panel on its first item. In the panel Up and Down move, Left or Escape goes
// back to the module, and Tab goes on from it. A panel is drawn at the end of the page, so nothing but
// this would bring the focus to it (WCAG 2.4.3, W-14).
const navList = ref<{ focus(to: 'next' | 'prev'): void } | null>(null)
const panelId = (group: NavGroup) => `nav-panel-${keyOf(group).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
const moduleRow = (group: NavGroup) => document.querySelector<HTMLElement>(`#app-sidebar [aria-controls="${panelId(group)}"]`)

async function enterPanel(group: NavGroup) {
  if (props.temporary) await openInDrawer(group)
  else if (effectiveRail.value) {
    // Not beside one the mouse rests on.
    railOpen.value = {}
    setRailOpen(group, true)
  } else openFlyout(group, moduleRow(group))
  await nextTick()
  const first = document.getElementById(panelId(group))?.querySelector<HTMLElement>('.rail-flyout-item')
  // A rail menu is hidden for its first frames, while it finds its place, and cannot take the focus yet.
  for (let frame = 0; first && frame < 10; frame++) {
    first.focus()
    if (document.activeElement === first) return
    await new Promise(requestAnimationFrame)
  }
}

function leavePanel(group: NavGroup) {
  moduleRow(group)?.focus()
  if (effectiveRail.value) setRailOpen(group, false)
  else closeFlyout()
}

// Bound in the capture phase: a rail icon's own menu takes Up and Down for itself. (`capture-focus` is off
// there for the same reason: a panel the mouse rests on would pull in the next focus.)
/** With Alt, Cmd or Ctrl an arrow is the browser's own Back or Forward, not the menu's. */
const isShortcut = (event: KeyboardEvent) => event.altKey || event.metaKey || event.ctrlKey

function onModuleKeydown(event: KeyboardEvent, group: NavGroup) {
  if (isShortcut(event)) return
  if (event.key === 'ArrowRight') void enterPanel(group)
  else if (event.key === 'ArrowDown') navList.value?.focus('next')
  else if (event.key === 'ArrowUp') navList.value?.focus('prev')
  else return
  event.preventDefault()
  event.stopPropagation()
}

function onPanelKeydown(event: KeyboardEvent, group: NavGroup) {
  if (isShortcut(event)) return
  const items = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.rail-flyout-item')]
  const at = items.indexOf(event.target as HTMLElement)
  const next = ({ ArrowDown: (at + 1) % items.length, ArrowUp: (at || items.length) - 1, Home: 0, End: items.length - 1 } as Record<string, number>)[event.key]
  if (next !== undefined) {
    items[next]?.focus()
  } else if (['ArrowLeft', 'Escape', 'Tab'].includes(event.key)) {
    leavePanel(group)
  } else {
    return
  }
  event.stopPropagation()
  // A Tab goes on from the module: the browser takes it there.
  if (event.key !== 'Tab') event.preventDefault()
}

/** In the drawer a module's pages are part of the list: Tab walks through them like any other row, and Escape closes the drawer. */
function onDrawerPagesKeydown(event: KeyboardEvent, group: NavGroup) {
  if (event.key !== 'Tab' && event.key !== 'Escape') onPanelKeydown(event, group)
}

// ─── Touch ───────────────────────────────────────────────────
// A tap has no hover. On the icons it opens the module's panel, or closes it if it was open before the tap
// (some browsers send a hover first, which opens it on the way).
let tap: { open: boolean } | null = null
function onRailPointerDown(event: PointerEvent, group: NavGroup) {
  tap = event.pointerType === 'mouse' ? null : { open: railOpen.value[keyOf(group)] ?? false }
}
function onRailClick(event: UIEvent, group: NavGroup) {
  if (!event.detail) void enterPanel(group)
  else if (tap) setRailOpen(group, !tap.open)
}

/**
 * An item chosen with the keyboard or a screen reader, not a mouse: the focus goes back to the module. A
 * panel a tap opened has no mouse to leave it, so a page chosen in it closes it.
 */
function onPanelClick(event: MouseEvent, group: NavGroup) {
  if (!event.detail) leavePanel(group)
  else if (tap && (event.target as HTMLElement).closest('.rail-flyout-item:not(.rail-flyout-item--has-sub)')) setRailOpen(group, false)
}
// A page chosen by keyboard can turn the menu into icons, or back (Maropay, Retail): the module is then
// another element, which takes the focus over.
watch(effectiveRail, async () => {
  const module = document.activeElement?.closest('#app-sidebar') && document.activeElement.getAttribute('aria-controls')
  if (!module) return
  await nextTick()
  document.querySelector<HTMLElement>(`#app-sidebar [aria-controls="${module}"]`)?.focus()
})
const appsExpanded = ref(false)
const flyoutOpen = ref(false)
const flyoutGroupTitle = ref<string | null>(null)
const openedByClick = ref(false)
const hoveredParentId = ref<string | null>(null)
const expandedHoveredCascade = ref<string | null>(null)
const flyoutTop = ref(64)
const router = useRouter()
const route = useRoute()
const resolvedAccountId = computed(() => {
  const routeAccountId = Array.isArray(route.params.accountId)
    ? route.params.accountId[0]
    : route.params.accountId

  // If the route accountId is not a real account (e.g. 'demo' on Commerce routes),
  // fall back to the active account so /accounts/* links stay valid.
  const isRealAccount = routeAccountId && accountsStore.accounts.some((a) => a.id === routeAccountId)
  return isRealAccount ? routeAccountId : accountsStore.activeId
})
// The business accounts store runs in the admin tab even with no count to show, which is what
// raises the bell's notification when a business applies in the storefront tab.
useTradeAccountsStore()
// An account without Commerce has no store to take applications: its item is locked, with no count.
const { own: ownAccount, tradeApplications } = useAccountRecords(resolvedAccountId)
const navGroups = computed(() => {
  if (props.menu) return props.menu.groups
  const waiting = accountsStore.hasSubscription('commerce') ? tradeApplications.value.filter((app) => app.status === 'Pending').length : 0
  const groups = buildNavGroups(resolvedAccountId.value, waiting)
  // An account someone signed up for has the one starter dashboard, so there are none to manage.
  return ownAccount.value ? groups.map((group) => ({ ...group, items: group.items?.filter((item) => !('route' in item) || item.route !== `/accounts/${resolvedAccountId.value}/dashboards`) })) : groups
})
// What tells two groups apart: a menu may have two groups with one title (two "Dashboard" rows).
function keyOf(group: NavGroup): string {
  return group.id ?? group.title
}
const homeRoute = computed(() => props.menu?.homeRoute ?? `/accounts/${resolvedAccountId.value}/dashboard`)
// The pill pinned above the menu: a given menu's own, else this app's Get started guide.
const progressPill = computed(() => {
  if (props.menu) {
    const progress = props.menu.progress
    return progress ? { ...progress, value: Math.round((progress.done / progress.total) * 100) } : null
  }
  if (!onboardingStore.showGuideSurfaces) return null
  return {
    label: 'Get started',
    done: onboardingDone.value,
    total: onboardingTotal.value,
    value: onboardingProgress.value,
    route: `/accounts/${resolvedAccountId.value}/get-started`,
  }
})
const flyoutGroup = computed(() =>
  flyoutGroupTitle.value
    ? navGroups.value.find((group) => keyOf(group) === flyoutGroupTitle.value) ?? null
    : null,
)
const expandedCascadeItems = computed<NavItem[]>(() => {
  if (!flyoutGroup.value || !expandedHoveredCascade.value) return []
  const sub = railSubGroups(flyoutGroup.value)
    .find((s) => s.title === expandedHoveredCascade.value)
  return sub?.items ?? []
})
const installedApps = computed<InstalledAppItem[]>(() => appsFor(accountsStore.signedUp).filter((app) => app.connected).map((app) => ({
  title: app.name,
  icon: app.icon,
  status: 'Active',
  route: `/accounts/${resolvedAccountId.value}/app_store?app=${app.id}`,
})))

watch(() => props.modelValue, (nextValue) => {
  localDrawer.value = nextValue
})

watch(() => props.rail, (nextValue) => {
  localRail.value = nextValue
})

watch(localDrawer, (nextValue) => {
  emit('update:modelValue', nextValue)
})

watch(localRail, (nextValue, previousValue) => {
  emit('update:rail', nextValue)
  if (nextValue !== previousValue) resetFlyoutState()
})

function goTo(route: string) {
  if (router.currentRoute.value.fullPath === route) return
  router.push(route)
}

function activateNavItem(item: NavItem) {
  if (item.external) {
    window.open(item.route, '_blank', 'noopener,noreferrer')
    return
  }
  goTo(item.route)
}

/** Closed to the account by the page's own rule (src/router/access.ts). */
const isClosed = (to: string | undefined) => !!to && routeAccess(router, accountsStore, to).missing.length > 0

function isLocked(group: NavGroup) {
  if (group.locked || isClosed(group.singleRoute)) return true
  if (!group.requires) return false
  return Array.isArray(group.requires)
    ? !accountsStore.hasAnySubscription(group.requires)
    : !accountsStore.hasSubscription(group.requires)
}

function isItemLocked(item: NavItem): boolean {
  // PLG entitlement locks (e.g. SMS excluded from trials / Build tier).
  if (item.plgLock === 'sms' && !plgStore.entitlements.sms) return true
  if (!item.requires) return false
  return Array.isArray(item.requires)
    ? !accountsStore.hasAnySubscription(item.requires)
    : !accountsStore.hasSubscription(item.requires)
}

function hasSubGroups(group: NavGroup) {
  return group.items.some((item) => 'isSubGroup' in item && item.isSubGroup)
}

function railSubGroups(group: NavGroup) {
  return group.items.filter((item): item is NavSubGroup => 'isSubGroup' in item && item.isSubGroup)
}

function railFlatItems(group: NavGroup) {
  return group.items.filter((item): item is NavItem => !('isSubGroup' in item))
}

/** A module's pages as the drawer lists them: its sub-groups in order, then the pages in none. */
function drawerSections(group: NavGroup): { title?: string; items: NavItem[] }[] {
  const flat = railFlatItems(group)
  return [...railSubGroups(group), ...(flat.length ? [{ items: flat }] : [])]
}

const CASCADE_SUBGROUPS = new Set<string>()

function isCascadeSubGroup(sub: NavSubGroup): boolean {
  return sub.title !== undefined && CASCADE_SUBGROUPS.has(sub.title)
}

function activeRailSubGroupItems(group: NavGroup) {
  if (!railHoveredSubGroup.value) return []
  const sub = railSubGroups(group).find((s) => s.title === railHoveredSubGroup.value)
  return sub?.items ?? []
}

function isAppsGroup(group: NavGroup) {
  return !props.menu && group.title === 'Apps'
}

function isSubGroup(item: NavItem | NavSubGroup): item is NavSubGroup {
  return 'isSubGroup' in item && item.isSubGroup
}

// ─── Module-active prefix matching ─────────────────────────
function routeMatches(target: string): boolean {
  const [targetPath = '', targetQuery] = target.split('?')
  if (targetQuery) {
    // A target that names a query (a dashboard's `?tab=`) is active only on that page with those values.
    if (route.path !== targetPath) return false
    return [...new URLSearchParams(targetQuery)].every(([key, value]) => route.query[key] === value)
  }
  const allRoutes = navGroups.value.flatMap(collectGroupRoutes)
  if (route.path === target) {
    // A page that is also in the menu as one of its views (Inventory, and Stocktakes at
    // `?view=stocktakes`) is not lit while that view's own item is.
    return !allRoutes.some((r) => r.startsWith(`${target}?`) && routeMatches(r))
  }
  if (!route.path.startsWith(`${target}/`)) return false
  // Don't light up a parent hub (e.g. /merchandising) when a more specific
  // sibling route (e.g. /merchandising/collections) matches the current path.
  return !allRoutes.some((r) =>
    r !== target
    && r.length > target.length
    && (route.path === r || route.path.startsWith(`${r}/`)),
  )
}

function collectGroupRoutes(group: NavGroup): string[] {
  // A nav href may carry a query (`?tab=web_store`); route.path never does, so match on the bare path.
  const bare = (href: string) => href.split('?')[0]!
  const routes: string[] = []
  if (group.singleRoute) routes.push(bare(group.singleRoute))
  const addItem = (item: NavItem) => routes.push(bare(item.route), ...(item.alsoActive ?? []))
  for (const item of group.items) {
    if (isSubGroup(item)) item.items.forEach(addItem)
    else if ('route' in item) addItem(item)
  }
  return routes
}

const activeNavGroupTitle = computed(() => {
  let bestTitle: string | null = null
  let bestRouteLength = -1

  for (const group of navGroups.value) {
    for (const navRoute of collectGroupRoutes(group)) {
      if (!routeMatches(navRoute)) continue
      if (navRoute.length > bestRouteLength) {
        bestRouteLength = navRoute.length
        bestTitle = keyOf(group)
      }
    }
  }

  return bestTitle
})

function isModuleActive(group: NavGroup): boolean {
  if (!effectiveRail.value && !props.temporary && flyoutOpen.value) {
    return flyoutGroupTitle.value === keyOf(group)
  }
  return activeNavGroupTitle.value === keyOf(group)
}

// ─── Expanded-mode click flyout ─────────────────────────────
function closeFlyout() {
  flyoutOpen.value = false
  flyoutGroupTitle.value = null
  openedByClick.value = false
  hoveredParentId.value = null
  expandedHoveredCascade.value = null
}

function resetFlyoutState() {
  closeFlyout()
  railHoveredSubGroup.value = null
  railOpenGroup.value = null
  railOpen.value = {}
}

function toggleSidebarRail() {
  localRail.value = !localRail.value
  resetFlyoutState()
  // Persist only deliberate choices — auto-collapse (narrow viewport,
  // rail-shell routes) arrives via the `rail` prop and is never stored. A given menu belongs to
  // another app, which keeps its own state: it must not change this app's stored choice.
  if (!props.menu) writeStored('app-sidebar-rail', localRail.value ? 'rail' : 'expanded')
}

// "[" toggles the sidebar (ignored while typing or when the drawer is a
// mobile overlay) — mirrors the toggle pill in the header.
function onSidebarHotkey(event: KeyboardEvent) {
  if (event.key !== '[' || event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
  if (props.temporary) return
  event.preventDefault()
  toggleSidebarRail()
}

// The click-opened flyout is a popover: Escape and a click away from both it and the sidebar dismiss it.
// A click inside the sidebar is left to the rows — a parent row toggles its own flyout, and closing here first
// would only let that click reopen it.
function onFlyoutEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && flyoutOpen.value) closeFlyout()
}
function onFlyoutOutsidePointer(event: PointerEvent) {
  if (!flyoutOpen.value) return
  const target = event.target as Node
  if (drawerEl.value?.contains(target) || document.querySelector('.sidebar-expanded-flyout')?.contains(target)) return
  closeFlyout()
}

// The temporary (<960px) drawer is modal: focus moves in on open and back to the hamburger on close, Tab
// stays inside, Escape closes it. Inert on the permanent desktop drawer.
// Looked up by id: VNavigationDrawer renders a fragment (nav + scrim), so its component `$el` is not the <nav>.
const drawerEl = ref<HTMLElement | null>(null)
const { onKeydown: onDrawerKeydown } = useFocusTrap(drawerEl, () => mobileNavOpen.value, {
  enabled: () => props.temporary,
  // The pages shown under a module are rows of the drawer, not a layer over it: one Escape closes it all.
  onEscape: () => { mobileNavOpen.value = false },
})
// The drawer opens on the module of the page it is over, with its pages showing.
watch(mobileNavOpen, (open) => {
  closeFlyout()
  const current = open && navGroups.value.find((group) => keyOf(group) === activeNavGroupTitle.value)
  if (current && current.items.length && !isAppsGroup(current)) void openInDrawer(current)
})

onMounted(() => {
  drawerEl.value = document.getElementById('app-sidebar')
  window.addEventListener('keydown', onSidebarHotkey)
  window.addEventListener('keydown', onFlyoutEscape)
  window.addEventListener('pointerdown', onFlyoutOutsidePointer)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onSidebarHotkey)
  window.removeEventListener('keydown', onFlyoutEscape)
  window.removeEventListener('pointerdown', onFlyoutOutsidePointer)
})

function updateFlyoutTop(row: HTMLElement | null) {
  if (!row) return
  // The parent row's top; the stylesheet keeps the menu inside the window from there.
  flyoutTop.value = row.getBoundingClientRect().top
  row.blur()
}

function openFlyout(group: NavGroup, row: HTMLElement | null) {
  updateFlyoutTop(row)
  openedGroup(group)
}

function openedGroup(group: NavGroup) {
  flyoutOpen.value = true
  flyoutGroupTitle.value = keyOf(group)
  openedByClick.value = true
  hoveredParentId.value = keyOf(group)
  expandedHoveredCascade.value = null
}

function onParentClick(group: NavGroup, event: MouseEvent | KeyboardEvent) {
  if (sidebarMode.value !== 'expanded') return

  if (!group.items.length) {
    if (group.singleRoute) goTo(group.singleRoute)
    return
  }

  // Enter, Space or a screen reader's press, not a mouse.
  if (!event.detail) {
    void enterPanel(group)
    return
  }

  const isSame = flyoutOpen.value && openedByClick.value && flyoutGroupTitle.value === keyOf(group)
  if (isSame) {
    closeFlyout()
    return
  }

  if (props.temporary) void openInDrawer(group)
  else openFlyout(group, event.currentTarget as HTMLElement | null)
}

/** Another module's pages may close above this one: its row stays in sight, with as many of its pages as fit. */
async function openInDrawer(group: NavGroup) {
  openedGroup(group)
  await nextTick()
  document.getElementById(panelId(group))?.scrollIntoView({ block: 'nearest' })
  moduleRow(group)?.scrollIntoView({ block: 'nearest' })
}

/** A page chosen in the drawer. The page it is already on needs no navigation, which is what closes the drawer. */
function onDrawerPageClick(item: NavItem) {
  activateNavItem(item)
  mobileNavOpen.value = false
}

function onParentHover(group: NavGroup, event: PointerEvent) {
  // A tap is no hover: it would move the open panel here just before the click that then closes it.
  if (props.temporary || event.pointerType !== 'mouse') return
  hoveredParentId.value = keyOf(group)
  if (sidebarMode.value !== 'expanded') return
  if (!flyoutOpen.value || !openedByClick.value) return
  if (flyoutGroupTitle.value === keyOf(group)) return
  updateFlyoutTop(event.currentTarget as HTMLElement | null)
  flyoutGroupTitle.value = keyOf(group)
  expandedHoveredCascade.value = null
}

function toggleExpandedCascade(title: string) {
  expandedHoveredCascade.value = expandedHoveredCascade.value === title ? null : title
}

function onFlyoutChildClick(item: NavItem) {
  activateNavItem(item)
  closeFlyout()
}

function onFlyoutChildPointerDown(item: NavItem, event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  event.stopPropagation()
  onFlyoutChildClick(item)
}
</script>

<template>
  <v-navigation-drawer
    id="app-sidebar"
    v-model="drawerModel"
    :tabindex="props.temporary ? -1 : undefined"
    :rail="effectiveRail"
    :rail-width="RAIL_WIDTH"
    :width="SIDEBAR_WIDTH"
    :permanent="!props.temporary"
    :temporary="props.temporary"
    :mobile-breakpoint="1024"
    class="mp-sidebar"
    aria-label="Main navigation"
    @keydown="onDrawerKeydown"
  >
    <!-- Brand + anchored toggle -->
    <div class="sidebar-header" :class="{ 'sidebar-header--rail': effectiveRail }">
      <template v-if="!effectiveRail">
        <button
          type="button"
          class="sidebar-brand"
          aria-label="Go to dashboard"
          @click="goTo(homeRoute)"
        >
          <div class="rail-brand-box" aria-hidden="true">M</div>
          <span class="sidebar-brand__logo" v-html="maropostLogo" />
        </button>
      </template>

      <template v-else>
        <button
          type="button"
          class="sidebar-brand sidebar-brand--rail"
          aria-label="Go to dashboard"
          @click.stop="goTo(homeRoute)"
        >
          <div class="rail-brand-box">M</div>
        </button>
      </template>

      <v-tooltip v-if="!props.temporary" location="end" :text="localRail ? 'Expand sidebar' : 'Collapse sidebar'">
        <template #activator="{ props: tipProps }">
          <button
            v-bind="tipProps"
            type="button"
            class="sidebar-toggle-pill sidebar-toggle-pill--anchored"
            :aria-label="localRail ? 'Expand sidebar' : 'Collapse sidebar'"
            @click.stop="toggleSidebarRail"
          >
            <v-icon size="14">{{ localRail ? 'chevron-right' : 'chevron-left' }}</v-icon>
          </button>
        </template>
      </v-tooltip>
    </div>

    <!-- PLG onboarding (trial or purchased) — pinned Get Started entry -->
    <template v-if="progressPill">
      <button
        v-if="!effectiveRail"
        type="button"
        class="sidebar-get-started"
        :aria-label="`${progressPill.label} checklist, ${progressPill.done} of ${progressPill.total} done`"
        @click="goTo(progressPill.route)"
      >
        <div class="sidebar-get-started__row">
          <v-icon size="16" color="primary">rocket</v-icon>
          <span class="sidebar-get-started__title">{{ progressPill.label }}</span>
          <span class="sidebar-get-started__count">{{ progressPill.done }}/{{ progressPill.total }}</span>
        </div>
        <v-progress-linear
          aria-hidden="true"
          :model-value="progressPill.value"
          color="primary"
          height="4"
          rounded
          class="sidebar-get-started__bar"
        />
      </button>
      <v-tooltip v-else location="end" :text="`${progressPill.label} · ${progressPill.done} of ${progressPill.total} tasks`">
        <template #activator="{ props: tipProps }">
          <button
            v-bind="tipProps"
            type="button"
            class="sidebar-get-started sidebar-get-started--rail"
            :aria-label="`${progressPill.label} checklist`"
            @click="goTo(progressPill.route)"
          >
            <v-icon size="16" color="primary">rocket</v-icon>
          </button>
        </template>
      </v-tooltip>
    </template>

    <!-- Navigation List — `group`, not Vuetify's `list`: its children are links,
         buttons and separators, not list items (WCAG W-01) -->
    <div class="sidebar-scroll">
    <v-list ref="navList" density="compact" class="py-1" role="group" aria-label="Main navigation">
      <template v-for="group in navGroups" :key="keyOf(group)">
        <template v-if="isAppsGroup(group) && !effectiveRail">
          <v-list-item
            :to="group.singleRoute"
            @click="group.singleRoute && goTo(group.singleRoute)"
            :prepend-icon="group.icon"
            :title="group.title"
            rounded="lg"
            :active="isModuleActive(group)"
            active-class="active-nav-item"
            class="mb-1 sidebar-text"
          >
            <template v-if="installedApps.length" #append>
              <v-tooltip :text="appsExpanded ? 'Hide installed apps' : 'Show installed apps'" location="end">
                <template #activator="{ props: tipProps }">
                  <v-btn
                    v-bind="tipProps"
                    :icon="appsExpanded ? 'minus' : 'plus'"
                    variant="text"
                    size="small"
                    density="comfortable"
                    tabindex="-2"
                    class="sidebar-apps-toggle"
                    :aria-label="appsExpanded ? 'Hide installed apps' : 'Show installed apps'"
                    @click.stop.prevent="appsExpanded = !appsExpanded"
                  />
                </template>
              </v-tooltip>
            </template>
          </v-list-item>

          <div v-if="appsExpanded && installedApps.length" class="sidebar-installed-apps">
            <v-list-item
              v-for="app in installedApps"
              :key="app.title"
              :to="app.route"
              @click="goTo(app.route)"
              rounded="lg"
              class="sidebar-text sidebar-child-item sidebar-app-item"
              exact
            >
              <template #prepend>
                <v-icon size="15">{{ app.icon }}</v-icon>
              </template>
              <v-list-item-title>{{ app.title }}</v-list-item-title>
              <template #append>
                <span class="sidebar-app-item__status">{{ app.status }}</span>
              </template>
            </v-list-item>
          </div>
        </template>

        <v-tooltip
          v-else-if="group.items.length === 0"
          location="end"
          :open-delay="350"
          :text="group.title"
        >
          <template #activator="{ props: tipProps }">
            <v-list-item
              v-bind="tipProps"
              :to="group.singleRoute"
              @click="group.singleRoute && goTo(group.singleRoute)"
              :prepend-icon="group.icon"
              :title="!effectiveRail ? group.title : ''"
              :aria-label="effectiveRail ? group.title : undefined"
              rounded="lg"
              :active="isModuleActive(group)"
              active-class="active-nav-item"
              class="mb-1 sidebar-text"
            >
              <template v-slot:append v-if="(!effectiveRail && group.badge) || (isLocked(group) && !group.badge)">
                <v-chip
                  v-if="!effectiveRail && group.badge"
                  size="x-small"
                  variant="tonal"
                  color="secondary"
                  class="font-weight-bold ml-2 sidebar-badge"
                >{{ group.badge }}</v-chip>
                <v-tooltip v-if="isLocked(group) && !group.badge" location="end" text="Upgrade to unlock">
                  <template v-slot:activator="{ props: lockTipProps }">
                    <v-icon v-bind="lockTipProps" size="14" class="ml-2 sidebar-crown">crown</v-icon>
                  </template>
                </v-tooltip>
              </template>
            </v-list-item>
          </template>
        </v-tooltip>

        <div
          v-else-if="!effectiveRail"
          class="sidebar-parent-row"
          :class="{
            'sidebar-parent--flyout-open': flyoutOpen && flyoutGroupTitle === keyOf(group),
            'sidebar-parent--hovered-after-open': flyoutOpen && openedByClick && hoveredParentId === keyOf(group),
          }"
        >
          <!-- No ripple from the keyboard: focus moves into the panel before it ends, so it stayed on the row. -->
          <v-list-item
            :prepend-icon="group.icon"
            :title="group.title"
            role="button"
            :aria-haspopup="props.temporary ? undefined : 'menu'"
            :aria-expanded="flyoutOpen && flyoutGroupTitle === keyOf(group)"
            :aria-controls="panelId(group)"
            rounded="lg"
            :active="isModuleActive(group)"
            active-class="active-nav-item"
            class="mb-1 sidebar-text sidebar-parent-row__label"
            :ripple="{ keys: [] }"
            @click.prevent="onParentClick(group, $event)"
            @keydown.capture="onModuleKeydown($event, group)"
            @pointerenter="onParentHover(group, $event)"
          >
            <template #append>
              <v-icon
                v-if="!isLocked(group)"
                size="14"
                class="sidebar-parent-row__chevron"
                aria-hidden="true"
              >chevron-right</v-icon>
              <v-tooltip v-if="isLocked(group)" location="end" text="Upgrade to unlock">
                <template #activator="{ props: tipProps }">
                  <v-icon v-bind="tipProps" size="14" class="ml-2 sidebar-crown">crown</v-icon>
                </template>
              </v-tooltip>
            </template>
          </v-list-item>

          <!-- In the drawer (phones, small tablets) the pages open under their module: there is no room beside it. -->
          <div
            v-if="props.temporary && flyoutOpen && flyoutGroupTitle === keyOf(group)"
            :id="panelId(group)"
            class="sidebar-pages"
            role="group"
            :aria-label="`${group.title} pages`"
            @keydown="onDrawerPagesKeydown($event, group)"
          >
            <template v-for="(section, idx) in drawerSections(group)" :key="section.title ?? idx">
              <div v-if="section.title" class="rail-flyout-subhead">{{ section.title }}</div>
              <div v-else-if="idx > 0" class="rail-flyout-divider" />
              <button
                v-for="item in section.items"
                :key="item.title"
                type="button"
                class="rail-flyout-item"
                :class="{ 'rail-flyout-item--active': routeMatches(item.route) }"
                :aria-current="routeMatches(item.route) ? 'page' : undefined"
                @click="onDrawerPageClick(item)"
              ><span>{{ item.title }}</span>
                <span v-if="item.badge" class="rail-flyout-item__badge">{{ item.badge }}</span>
                <Crown v-if="isLocked(group) || isItemLocked(item)" :size="12" :stroke-width="1.75" role="img" aria-label="Upgrade to unlock" />
              </button>
            </template>
          </div>
        </div>

        <v-menu
          v-else
          location="end"
          open-on-hover
          :open-delay="0"
          :close-delay="120"
          offset="8"
          :close-on-content-click="false"
          :capture-focus="false"
          :id="panelId(group)"
          :content-props="{ role: 'menu', 'aria-label': `${group.title} menu`, onKeydown: (e: KeyboardEvent) => onPanelKeydown(e, group), onClickCapture: (e: MouseEvent) => onPanelClick(e, group) }"
          :model-value="railOpen[keyOf(group)] ?? false"
          @update:model-value="setRailOpen(group, $event)"
        >
          <template #activator="{ props: menuProps }">
            <v-list-item
              v-bind="{ ...menuProps, onFocus: undefined }"
              :prepend-icon="group.icon"
              :title="''"
              link
              role="button"
              :aria-label="group.title"
              rounded="lg"
              :active="isModuleActive(group)"
              active-class="active-nav-item"
              :aria-current="isModuleActive(group) ? 'true' : undefined"
              class="sidebar-text mb-1"
              :class="{ 'rail-icon-hovered': railOpenGroup === keyOf(group) }"
              @keydown.capture="onModuleKeydown($event, group)"
              @pointerdown="onRailPointerDown($event, group)"
              @click="onRailClick($event, group)"
            />
          </template>

          <!-- Single-column flyout card (groups without sub-groups) -->
          <div v-if="!hasSubGroups(group)" class="rail-flyout-card">
            <div class="rail-flyout-card__header">{{ group.title }}</div>
            <button
              v-for="item in group.items"
              :key="item.title"
              type="button"
              role="menuitem"
              class="rail-flyout-item"
              :class="{ 'rail-flyout-item--active': ('route' in item) && routeMatches(item.route) }"
              @click="('route' in item) && activateNavItem(item as NavItem)"
            ><span>{{ ('route' in item) ? item.title : '' }}</span>
              <span v-if="'route' in item && item.badge" class="rail-flyout-item__badge">{{ item.badge }}</span>
              <Crown v-if="isLocked(group)" :size="12" :stroke-width="1.75" />
              <v-tooltip v-if="'route' in item && isItemLocked(item as NavItem)" location="end" text="Upgrade to unlock">
                <template #activator="{ props: lockTipProps }">
                  <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
                </template>
              </v-tooltip>
            </button>
          </div>

          <!-- Inline sub-groups separated by dividers; cascade subs open in 2nd card -->
          <div v-else class="rail-cascade-wrap">
            <div class="rail-flyout-card">
              <div class="rail-flyout-card__header">{{ group.title }}</div>
              <template v-for="(sub, idx) in railSubGroups(group)" :key="sub.title ?? idx">
                <div v-if="idx > 0" class="rail-flyout-divider" />
                <template v-if="isCascadeSubGroup(sub)">
                  <button
                    type="button"
                    role="menuitem"
                    class="rail-flyout-item rail-flyout-item--has-sub"
                    :class="{ 'rail-flyout-item--active': railHoveredSubGroup === sub.title }"
                    @mouseenter="railHoveredSubGroup = sub.title ?? null"
                    @click="railHoveredSubGroup = sub.title ?? null"
                  >
                    <span>{{ sub.title }}</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>
                  </button>
                </template>
                <template v-else>
                  <div v-if="sub.title" class="rail-flyout-subhead">{{ sub.title }}</div>
                  <button
                    v-for="child in sub.items"
                    :key="child.title"
                    type="button"
                    role="menuitem"
                    class="rail-flyout-item"
                    :class="{ 'rail-flyout-item--active': routeMatches(child.route) }"
                    @click="goTo(child.route); railHoveredSubGroup = null"
                    @mouseenter="railHoveredSubGroup = null"
                  ><span>{{ child.title }}</span>
                    <span v-if="child.badge" class="rail-flyout-item__badge">{{ child.badge }}</span>
                    <Crown v-if="isLocked(group)" :size="12" :stroke-width="1.75" />
                    <v-tooltip v-if="isItemLocked(child)" location="end" text="Upgrade to unlock">
                      <template #activator="{ props: lockTipProps }">
                        <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
                      </template>
                    </v-tooltip>
                  </button>
                </template>
              </template>
              <template v-if="railFlatItems(group).length">
                <div class="rail-flyout-divider" />
                <button
                  v-for="flat in railFlatItems(group)"
                  :key="flat.title"
                  type="button"
                  role="menuitem"
                  class="rail-flyout-item"
                  :class="{ 'rail-flyout-item--active': routeMatches(flat.route) }"
                  @click="goTo(flat.route); railHoveredSubGroup = null"
                  @mouseenter="railHoveredSubGroup = null"
                ><span>{{ flat.title }}</span>
                  <Crown v-if="isLocked(group)" :size="12" :stroke-width="1.75" />
                  <v-tooltip v-if="isItemLocked(flat)" location="end" text="Upgrade to unlock">
                    <template #activator="{ props: lockTipProps }">
                      <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
                    </template>
                  </v-tooltip>
                </button>
              </template>
            </div>
            <div
              v-if="railHoveredSubGroup && activeRailSubGroupItems(group).length"
              class="rail-flyout-card"
            >
              <div class="rail-flyout-card__header">{{ railHoveredSubGroup }}</div>
              <button
                v-for="child in activeRailSubGroupItems(group)"
                :key="child.title"
                type="button"
                role="menuitem"
                class="rail-flyout-item"
                :class="{ 'rail-flyout-item--active': routeMatches(child.route) }"
                @click="goTo(child.route)"
              ><span>{{ child.title }}</span>
                <span v-if="child.badge" class="rail-flyout-item__badge">{{ child.badge }}</span>
                <Crown v-if="isLocked(group)" :size="12" :stroke-width="1.75" />
                <v-tooltip v-if="isItemLocked(child)" location="end" text="Upgrade to unlock">
                  <template #activator="{ props: lockTipProps }">
                    <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
                  </template>
                </v-tooltip>
              </button>
            </div>
          </div>
        </v-menu>
        <!-- An icon's name while the keyboard is on it: the mouse opens the panel, which has it. Outside the menu,
             which closes itself when an overlay of its own closes. -->
        <v-tooltip
          v-if="effectiveRail && group.items.length"
          :activator="`#app-sidebar [aria-controls='${panelId(group)}']`"
          location="end"
          open-on-focus
          :open-on-hover="false"
          :disabled="railOpen[keyOf(group)]"
          :text="group.title"
        />

        <v-divider v-if="group.dividerAfter" class="sidebar-divider my-1 mx-3" />
      </template>
    </v-list>
    </div>

  </v-navigation-drawer>

  <Teleport to="body">
    <div
      v-if="!effectiveRail && !props.temporary && flyoutOpen && flyoutGroup"
      :id="panelId(flyoutGroup)"
      class="sidebar-expanded-flyout"
      role="menu"
      :aria-label="`${flyoutGroup.title} menu`"
      :style="{ '--flyout-anchor-top': flyoutTop + 'px' }"
      @keydown="onPanelKeydown($event, flyoutGroup)"
      @click.capture="onPanelClick($event, flyoutGroup)"
    >
      <div v-if="!hasSubGroups(flyoutGroup)" class="rail-flyout-card">
        <button
          v-for="item in flyoutGroup.items"
          :key="item.title"
          type="button"
          role="menuitem"
          class="rail-flyout-item"
          :class="{ 'rail-flyout-item--active': 'route' in item && routeMatches((item as NavItem).route) }"
          @mousedown.stop
          @pointerdown="'route' in item && onFlyoutChildPointerDown(item as NavItem, $event)"
          @click.stop="'route' in item && onFlyoutChildClick(item as NavItem)"
        ><span>{{ 'route' in item ? (item as NavItem).title : '' }}</span>
          <span v-if="'route' in item && item.badge" class="rail-flyout-item__badge">{{ item.badge }}</span>
          <Crown v-if="isLocked(flyoutGroup!)" :size="12" :stroke-width="1.75" />
          <v-tooltip v-if="'route' in item && isItemLocked(item as NavItem)" location="end" text="Upgrade to unlock">
            <template #activator="{ props: lockTipProps }">
              <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
            </template>
          </v-tooltip>
        </button>
      </div>

      <div v-else class="rail-cascade-wrap">
        <div class="rail-flyout-card">
          <template v-for="(sub, idx) in railSubGroups(flyoutGroup)" :key="sub.title ?? idx">
            <div v-if="idx > 0" class="rail-flyout-divider" />
            <template v-if="isCascadeSubGroup(sub)">
              <button
                type="button"
                role="menuitem"
                class="rail-flyout-item rail-flyout-item--has-sub"
                :class="{ 'rail-flyout-item--active': expandedHoveredCascade === sub.title }"
                :aria-expanded="expandedHoveredCascade === sub.title"
                @click.stop="toggleExpandedCascade(sub.title ?? '')"
              >
                <span>{{ sub.title }}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>
              </button>
            </template>
            <template v-else>
              <div v-if="sub.title" class="rail-flyout-subhead">{{ sub.title }}</div>
              <button
                v-for="child in sub.items"
                :key="child.title"
                type="button"
                role="menuitem"
                class="rail-flyout-item"
                :class="{ 'rail-flyout-item--active': routeMatches(child.route) }"
                @mousedown.stop
                @pointerdown="onFlyoutChildPointerDown(child, $event); expandedHoveredCascade = null"
                @click.stop="onFlyoutChildClick(child); expandedHoveredCascade = null"
              ><span>{{ child.title }}</span>
                <span v-if="child.badge" class="rail-flyout-item__badge">{{ child.badge }}</span>
                <Crown v-if="isLocked(flyoutGroup!)" :size="12" :stroke-width="1.75" />
                <v-tooltip v-if="isItemLocked(child)" location="end" text="Upgrade to unlock">
                  <template #activator="{ props: lockTipProps }">
                    <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
                  </template>
                </v-tooltip>
              </button>
            </template>
          </template>
          <template v-if="railFlatItems(flyoutGroup).length">
            <div class="rail-flyout-divider" />
            <button
              v-for="flat in railFlatItems(flyoutGroup)"
              :key="flat.title"
              type="button"
              role="menuitem"
              class="rail-flyout-item"
              :class="{ 'rail-flyout-item--active': routeMatches(flat.route) }"
              @mousedown.stop
              @pointerdown="onFlyoutChildPointerDown(flat, $event); expandedHoveredCascade = null"
              @click.stop="onFlyoutChildClick(flat); expandedHoveredCascade = null"
            ><span>{{ flat.title }}</span>
              <Crown v-if="isLocked(flyoutGroup!)" :size="12" :stroke-width="1.75" />
              <v-tooltip v-if="isItemLocked(flat)" location="end" text="Upgrade to unlock">
                <template #activator="{ props: lockTipProps }">
                  <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
                </template>
              </v-tooltip>
            </button>
          </template>
        </div>
        <div
          v-if="expandedHoveredCascade && expandedCascadeItems.length"
          class="rail-flyout-card"
        >
          <button
            v-for="child in expandedCascadeItems"
            :key="child.title"
            type="button"
            role="menuitem"
            class="rail-flyout-item"
            :class="{ 'rail-flyout-item--active': routeMatches(child.route) }"
            @mousedown.stop
            @pointerdown="onFlyoutChildPointerDown(child, $event)"
            @click.stop="onFlyoutChildClick(child)"
          ><span>{{ child.title }}</span>
            <span v-if="child.badge" class="rail-flyout-item__badge">{{ child.badge }}</span>
            <Crown v-if="isLocked(flyoutGroup!)" :size="12" :stroke-width="1.75" />
            <v-tooltip v-if="isItemLocked(child)" location="end" text="Upgrade to unlock">
              <template #activator="{ props: lockTipProps }">
                <Crown v-bind="lockTipProps" :size="12" :stroke-width="1.75" />
              </template>
            </v-tooltip>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped lang="scss">
/* Defaults at zero specificity: the skins in sidebar-*.css redefine these same variables on
   `[data-sidebar] .mp-sidebar`, and a scoped rule of equal weight beat them whenever this
   component's stylesheet loaded after theirs (Storybook, where it loads lazily). With :where()
   the skin wins in any load order, as it does in the app. */
:where(.mp-sidebar) {
  --sidebar-bg: var(--mp-color-sidebar-surface, var(--surface-primary));
  --sidebar-border: var(--mp-color-sidebar-border, var(--border-subtle));
  --sidebar-line: var(--sidebar-border);
  --sidebar-text: var(--mp-color-sidebar-text, var(--text-primary));
  --sidebar-muted: var(--mp-color-sidebar-textMuted, var(--muted));
  --sidebar-hover-bg: color-mix(in oklch, var(--sidebar-text) 5%, transparent);
  --sidebar-active-bg: color-mix(in oklch, var(--sidebar-text) 7%, transparent);
  --sidebar-active-text: var(--sidebar-text);
  --sidebar-focus-ring: color-mix(in oklch, var(--sidebar-text) 55%, transparent);
  /* 8 is the chips-and-menu-items step, 10 the controls step, of the one
     concentric radius system (P2-6). */
  --sidebar-radius: var(--mp-component-nav-itemRadius);
  --sidebar-radius-sm: var(--mp-component-input-radius);
  --sidebar-transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease), border-color var(--dur-fast) var(--ease);
}

.mp-sidebar {
  background: var(--sidebar-bg) !important;
  border-right: 1px solid var(--sidebar-border) !important;
  color: var(--sidebar-text);
}

.mp-sidebar :deep(.v-navigation-drawer__content) {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: visible;
}

.sidebar-header {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  /* Height matches the app bar (layout.appbarHeight + its 1px divider) so the two
     header dividers line up. A shell-alignment constant, not a spacing step. */
  height: calc(var(--mp-layout-appbarHeight) + 1px);
  padding: 0 var(--mp-space-16) 0 var(--mp-space-20);
  margin-bottom: var(--mp-space-6);
  border-bottom: 1px solid var(--sidebar-border);
  background: var(--sidebar-bg);
  z-index: 2;
}

.sidebar-header--rail {
  justify-content: center;
  padding: 0 var(--mp-space-8);
}

/* PLG trial onboarding — pinned Get Started entry */
.sidebar-get-started {
  flex-shrink: 0;
  display: block;
  width: calc(100% - var(--mp-space-16));
  margin: var(--mp-space-2) var(--mp-space-8) var(--mp-space-6);
  padding: var(--mp-space-8) var(--mp-space-10);
  border: 1px solid var(--sidebar-border);
  border-radius: var(--sidebar-radius-sm);
  background: var(--sidebar-hover-bg);
  color: var(--sidebar-text);
  text-align: left;
  cursor: pointer;
}

.sidebar-get-started:hover,
.sidebar-get-started:focus-visible {
  background: var(--sidebar-active-bg);
}

.sidebar-get-started:focus-visible {
  outline: 2px solid var(--sidebar-focus-ring);
  outline-offset: 1px;
}

.sidebar-get-started__row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.sidebar-get-started__title {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1;
}

.sidebar-get-started__count {
  margin-left: auto;
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  opacity: 0.7;
}

.sidebar-get-started__bar {
  margin-top: var(--mp-space-8);
}

.sidebar-get-started--rail {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  margin: var(--mp-space-2) auto var(--mp-space-6);
  padding: 0;
}

.sidebar-toggle-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  border: 1px solid color-mix(in oklch, var(--sidebar-text) 28%, transparent);
  border-radius: var(--mp-radius-full);
  background: var(--sidebar-bg);
  cursor: pointer;
  flex-shrink: 0;
  box-shadow: var(--elevation-raised);
  transition: background var(--dur-fast) var(--ease), border-color var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
}

.sidebar-toggle-pill :deep(.v-icon) {
  color: var(--sidebar-text) !important;
  opacity: 0.95;
  transition: opacity var(--dur-fast) var(--ease);
}

.sidebar-toggle-pill:hover {
  background: color-mix(in oklch, var(--sidebar-bg) 86%, var(--sidebar-text));
  border-color: color-mix(in oklch, var(--sidebar-text) 50%, transparent);
  box-shadow: var(--elevation-overlay);
}

.sidebar-toggle-pill:hover :deep(.v-icon) {
  opacity: 1;
}

.sidebar-toggle-pill:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--sidebar-focus-ring),
              var(--elevation-raised);
}

/* Anchored variant — sits half-outside the header's right edge */
.sidebar-toggle-pill--anchored {
  position: absolute;
  top: 50%;
  right: calc(var(--mp-space-12) * -1);
  transform: translateY(-50%);
  z-index: var(--mp-zIndex-navSidebarTogglePill);
  transition: top 0.2s cubic-bezier(0.4, 0, 0.2, 1),
              background var(--dur-fast) var(--ease),
              border-color var(--dur-fast) var(--ease),
              box-shadow var(--dur-fast) var(--ease);
}

/* Rail state — drop the pill to overlap the divider below the brand */
.sidebar-header--rail .sidebar-toggle-pill--anchored {
  top: 100%;
}

.sidebar-brand {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  appearance: none;
  border: 0;
  background: transparent;
  cursor: pointer;
  font: inherit;
  padding: 0;
}

.sidebar-brand:focus-visible {
  outline: none;
  border-radius: var(--sidebar-radius-sm);
  box-shadow: 0 0 0 3px var(--sidebar-focus-ring);
}

.sidebar-brand__mark-simple {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--mp-space-24);
  height: var(--mp-space-24);
  color: var(--sidebar-text);
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-heavy);
  transition: opacity var(--dur-fast) var(--ease);
}

.sidebar-brand--rail {
  width: 100%;
  justify-content: center;
}

.rail-brand-box {
  width: var(--mp-space-32);
  height: var(--mp-space-32);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--mp-radius-4);
  background: var(--sidebar-text);
  color: var(--sidebar-bg);
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: -0.5px;
  transition: opacity var(--dur-fast) var(--ease);
}

.sidebar-brand--rail:hover .rail-brand-box {
  opacity: 0.82;
}

.sidebar-brand__logo {
  display: inline-flex;
  align-items: center;
  color: var(--sidebar-text);
}

.sidebar-brand__logo :deep(svg) {
  display: block;
  height: var(--mp-fontSize-18);
  width: auto;
}

.sidebar-apps-toggle {
  width: var(--mp-space-28) !important;
  height: var(--mp-space-28) !important;
  min-width: var(--mp-space-28) !important;
  min-height: var(--mp-space-28) !important;
  color: var(--sidebar-muted) !important;
}

.sidebar-apps-toggle:hover {
  background: var(--sidebar-hover-bg) !important;
  color: var(--sidebar-active-text) !important;
}

.sidebar-apps-toggle:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--sidebar-focus-ring);
}

.sidebar-installed-apps {
  margin: 0 0 var(--mp-space-6);
}

.sidebar-app-item {
  --indent-padding: var(--mp-space-20);
}

.sidebar-app-item :deep(.v-list-item__prepend > .v-icon) {
  margin-inline-end: var(--mp-space-8);
  color: var(--sidebar-muted);
}

.sidebar-app-item__status {
  color: var(--sidebar-muted);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.sidebar-scroll {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: var(--mp-space-4) var(--mp-space-8) var(--mp-space-12);
  scrollbar-width: thin;
}

.sidebar-divider {
  border-color: var(--sidebar-border) !important;
  opacity: 1;
  margin: var(--mp-space-6) 0 !important;
}

.sidebar-badge {
  height: var(--mp-component-chip-height-sm) !important;
  padding-inline: var(--mp-component-chip-paddingInline);
  border-radius: var(--sidebar-radius) !important;
  background: var(--sidebar-active-bg) !important;
  color: var(--sidebar-muted) !important;
  font-size: var(--mp-fontSize-10) !important;
  letter-spacing: 0.04em;
}

.mp-sidebar :deep(.active-nav-item) {
  position: relative;
  background: var(--sidebar-active-bg) !important;
  box-shadow: none;
  color: var(--sidebar-active-text) !important;
  font-weight: var(--mp-fontWeight-semibold);
}

/* ─── Expanded-mode parent row: hover chevron (HubSpot-style) ─── */
.sidebar-parent-row {
  position: relative;
}

.sidebar-parent-row__label {
  padding-right: var(--mp-space-28) !important;
}

.mp-sidebar :deep(.sidebar-parent-row__chevron) {
  opacity: 0 !important;
  color: var(--sidebar-muted);
  transition: opacity var(--dur-fast) var(--ease);
}

.mp-sidebar :deep(.sidebar-parent-row:hover .sidebar-parent-row__chevron) {
  opacity: 1 !important;
}

/* The arrow is part of the row, so it takes no hover fill of its own over the row's. */
.mp-sidebar :deep(.sidebar-parent-row .sidebar-parent-row__chevron:hover) {
  background: none !important;
}

/* ─── Expanded-mode click flyout parent highlight ───
   No fill here: the open row has the active one (`isModuleActive`), and a second on this square box
   made it twice as dark, with the box's corners showing. */
.mp-sidebar :deep(.sidebar-parent--flyout-open) {
  color: var(--sidebar-active-text) !important;
  font-weight: var(--mp-fontWeight-semibold);
}

.mp-sidebar :deep(.sidebar-parent--flyout-open .v-list-item__prepend > .v-icon),
.mp-sidebar :deep(.sidebar-parent--flyout-open .v-list-item-title) {
  color: var(--sidebar-active-text) !important;
  font-weight: var(--mp-fontWeight-semibold);
}

.mp-sidebar :deep(.active-nav-item::before) {
  display: none;
}

.mp-sidebar :deep(.active-nav-item > .v-list-item__overlay) {
  opacity: 0 !important;
}

.mp-sidebar :deep(.active-nav-item .v-list-item__prepend > .v-icon),
.mp-sidebar :deep(.active-nav-item .v-list-item-title) {
  color: var(--sidebar-active-text) !important;
}

.mp-sidebar :deep(.active-nav-item .v-list-item-title),
.mp-sidebar :deep(.v-list-item--active .v-list-item-title) {
  font-weight: var(--mp-fontWeight-semibold);
}

.mp-sidebar :deep(.v-list-item__prepend .v-icon),
.mp-sidebar :deep(.v-list-item-title) {
  color: var(--sidebar-text);
}

/* Rail icon hover state when flyout menu is open */
.mp-sidebar :deep(.rail-icon-hovered) {
  background: var(--sidebar-active-bg) !important;
}

.mp-sidebar :deep(.rail-icon-hovered > .v-list-item__overlay) {
  opacity: 0 !important;
}

.mp-sidebar :deep(.rail-icon-hovered .v-list-item__prepend > .v-icon) {
  color: var(--sidebar-active-text) !important;
}

.mp-sidebar :deep(.v-list-item-subtitle) {
  color: var(--sidebar-muted);
}

.mp-sidebar :deep(.v-list-item) {
  /* Same `component.listItem.*` height and block rhythm as MpSectionRail and
     MpListRow, so the global sidebar, an in-content rail and a list row all sit
     on one 40px baseline (P4-7). Block padding was 10 here and 8 there.

     The INLINE inset is deliberately 16, not listItem.paddingInline (12): this
     drawer insets its scroller by 8, the section rail insets its own by 12, and
     what has to line up between them is the label column's distance from the
     panel edge — 8 + 16 here, 12 + 12 there, both 24. Matching the raw number
     instead would misalign them by 4px.

     `padding-inline` is stated on a two-class descendant so it beats Vuetify's
     own `.v-list-item--density-compact…{padding-inline:16px}` (0,3,0) rule
     deterministically. A plain scoped selector ties it and loses on source
     order — the same trap global.scss's table-padding comment documents. */
  --v-list-prepend-gap: var(--mp-space-16);
  min-height: var(--mp-component-listItem-minHeight);
  margin-bottom: var(--mp-space-2);
  /* Room for the focus ring when the menu scrolls to a row. */
  scroll-margin-block: var(--mp-space-4);
  padding-block: var(--mp-component-listItem-paddingBlock);
  border-radius: var(--sidebar-radius) !important;
  color: var(--sidebar-text);
}

/* Vuetify clips a list in a drawer, which cut the sides off a row's focus ring. `.sidebar-scroll` around
   it still clips, 8 further out. */
.mp-sidebar :deep(.v-list) {
  overflow: visible;
}

.mp-sidebar :deep(.v-list .v-list-item) {
  padding-inline: var(--mp-space-16);
}

.mp-sidebar :deep(.v-list-item:hover:not(.v-list-item--active):not(.active-nav-item)) {
  background: var(--sidebar-hover-bg) !important;
}

.mp-sidebar :deep(.v-list-item:focus-visible),
.mp-sidebar :deep(.v-list-item--focus-visible) {
  outline: none;
  box-shadow: 0 0 0 2px var(--sidebar-focus-ring);
}

.mp-sidebar :deep(.v-list-item--active) {
  background: var(--sidebar-active-bg) !important;
  color: var(--sidebar-active-text) !important;
  border-radius: var(--sidebar-radius) !important;
}

.mp-sidebar :deep(.v-list-item-title) {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.2;
}

.mp-sidebar :deep(.v-list-item__prepend) {
  width: auto !important;
  min-width: 0 !important;
  margin-inline-end: 0 !important;
  padding-inline-end: 0 !important;
}

.mp-sidebar :deep(.v-list-item__prepend > .v-icon ~ .v-list-item__spacer) {
  width: var(--mp-space-16) !important;
  min-width: var(--mp-space-16) !important;
  flex-shrink: 0;
}

.mp-sidebar :deep(.v-list-item__prepend > .v-icon) {
  font-size: var(--mp-fontSize-20);
  margin-inline-end: 0;
}

.mp-sidebar :deep(.v-list-item__content) {
  padding-inline-start: 0 !important;
}

.mp-sidebar :deep(.v-list-item:hover > .v-list-item__overlay) {
  opacity: 0 !important;
}

/* The drawer (phones, small tablets): rows sized for a finger, a module's pages under it. */
.mp-sidebar.v-navigation-drawer--temporary :deep(.v-list .v-list-item),
.sidebar-pages .rail-flyout-item {
  min-height: var(--mp-component-control-touchTarget);
}

/* Always there: a finger has no hover to bring it up. */
.mp-sidebar.v-navigation-drawer--temporary :deep(.sidebar-parent-row__chevron) {
  opacity: 1 !important;
  transition: transform var(--dur-fast) var(--ease);
}

.mp-sidebar.v-navigation-drawer--temporary :deep([aria-expanded="true"] .sidebar-parent-row__chevron) {
  transform: rotate(90deg);
}

.sidebar-pages {
  /* The pages' text lines up with the module's name: past its inset, icon and gap. */
  --sidebar-pages-indent: calc(var(--mp-space-16) + var(--mp-fontSize-20) + var(--mp-space-16) - var(--mp-component-listItem-paddingInline));
  padding: 0 var(--mp-space-8) var(--mp-space-8) calc(var(--mp-space-8) + var(--sidebar-pages-indent));
}

/* Expanded-mode click flyout panel (teleported). A column from under the app bar (which is drawn
   over this layer) to the foot of the window: the spacer holds the menu level with its parent row
   and is the first to give way, so a menu that would run off the bottom moves up, and only one
   taller than the column scrolls. The column itself takes no clicks: the page beside the menu
   stays usable. */
.sidebar-expanded-flyout {
  --flyout-column-top: calc(var(--mp-layout-appbarHeight) + var(--mp-space-12));
  position: fixed;
  top: var(--flyout-column-top);
  bottom: var(--mp-space-12);
  left: var(--mp-layout-sidebarWidth);
  z-index: var(--mp-zIndex-navSidebarFlyout);
  display: flex;
  flex-direction: column;
  pointer-events: none;
}

.sidebar-expanded-flyout::before {
  content: '';
  flex: 0 1 calc(var(--flyout-anchor-top) - var(--flyout-column-top));
}

.sidebar-expanded-flyout > * {
  flex: none;
  pointer-events: auto;
}

.sidebar-expanded-flyout .rail-flyout-card {
  max-height: calc(100dvh - var(--flyout-column-top) - var(--mp-space-12));
}

/* Rail flyout — single card (tokens: sidebar-dark.css + light defaults below) */
:where(.rail-flyout-card) {
  --sidebar-border: var(--border-subtle);
  --sidebar-text: var(--text-primary);
  --sidebar-muted: color-mix(in oklch, var(--text-primary) 62%, transparent);
  --sidebar-hover-bg: color-mix(in oklch, var(--sidebar-text) 7%, transparent);
  --sidebar-active-bg: color-mix(in oklch, var(--sidebar-text) 11%, transparent);
  --sidebar-active-text: var(--sidebar-text);
  --sidebar-radius: var(--mp-component-nav-itemRadius);
}

.rail-flyout-card {
  background: var(--surface-primary);
  /* Shared popover chrome (matches .v-menu overlay surfaces in global.scss) */
  border: 1px solid var(--mp-border-subtle);
  border-radius: var(--mp-radius-12);
  box-shadow: var(--mp-shadow-lg), var(--mp-shadow-md);
  padding: var(--mp-space-6);
  /* Popover measure, not a spacing step. */
  min-width: 200px;
  max-width: var(--mp-layout-sectionRailWidth);
  /* Never taller than the room it is given: the window less the 12 Vuetify keeps a menu from its
     edges in the rail, the column above when expanded. On a short window the menu scrolls. */
  max-height: calc(100dvh - 2 * var(--mp-space-12));
  overflow: hidden auto;
  overscroll-behavior: contain;
}

.rail-flyout-card__header {
  z-index: 1;
  margin: calc(var(--mp-space-2) * -1) calc(var(--mp-space-2) * -1) var(--mp-space-4);
  padding: var(--mp-space-8) var(--mp-space-10);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.25;
  color: var(--sidebar-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  border-bottom: 1px solid var(--sidebar-border);
  background: inherit;
}

.rail-flyout-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  /* A flyout row is still a nav row — same listItem geometry as the rail rows
     it stands in for. Was 34px tall at 7px block padding. */
  gap: var(--mp-space-8);
  min-height: var(--mp-component-listItem-minHeight);
  padding: var(--mp-component-listItem-paddingBlock) var(--mp-component-listItem-paddingInline);
  border-radius: var(--sidebar-radius);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
  line-height: 1.35;
  color: var(--sidebar-text);
  cursor: pointer;
  transition: background 100ms ease, color 100ms ease;
  user-select: none;
  /* Items render as <button> for keyboard focus + SR semantics — reset UA styles */
  width: 100%;
  border: 0;
  background: transparent;
  appearance: none;
  text-align: left;
  font-family: inherit;
}

.rail-flyout-item:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

.rail-flyout-item:hover {
  background: var(--sidebar-hover-bg);
}

.rail-flyout-item--active {
  background: var(--sidebar-active-bg);
  color: var(--sidebar-active-text);
  font-weight: var(--mp-fontWeight-semibold);
}

.rail-flyout-item__badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--mp-component-chip-height-sm);
  height: var(--mp-component-chip-height-sm);
  padding-inline: var(--mp-space-6);
  border-radius: var(--mp-radius-full);
  background: var(--accent-default);
  color: var(--accent-on);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
}

.rail-flyout-item svg {
  flex-shrink: 0;
  width: var(--mp-space-12);
  height: var(--mp-space-12);
  opacity: 0.55;
}

.rail-flyout-item--active svg,
.rail-flyout-item:hover svg {
  opacity: 0.75;
}

.rail-flyout-divider {
  margin: var(--mp-space-4) var(--mp-space-6);
  border-top: 1px solid var(--sidebar-border);
}

/* A sub-group's name over its pages ("Orders", "B2B"): without it "Plans" and "Settings" do not say
   what they belong to. Quieter than the card's header: sentence case, no rule. */
.rail-flyout-subhead {
  padding: var(--mp-space-6) var(--mp-component-listItem-paddingInline) var(--mp-space-2);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.25;
  color: var(--sidebar-muted);
}

.rail-cascade-wrap {
  display: flex;
  gap: var(--mp-space-4);
  align-items: flex-start;
}
</style>
