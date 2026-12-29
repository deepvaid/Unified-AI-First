import type { RouteRecordRaw } from 'vue-router'
import { buildCurrentMenu } from './nav/currentMenu'
import { SETTINGS_PATHS, isSettingsPath } from './nav/settingsRail'
import { CURRENT_ACCOUNT_ID, CURRENT_PREFIX, cur } from './paths'
import type { NavGroup } from '@/navigation/appMenu'

/**
 * The replica of the current live app, at `/current` — spread into `src/router/index.ts`.
 *
 * A screen is registered by its file: `pages/<live path>/page.vue`, where the live path drops the
 * account id and a `[name]` folder is a parameter. So
 *   pages/accounts/contacts/page.vue               → /current/accounts/:accountId/contacts
 *   pages/commerce/orders/[orderId]/page.vue        → /current/commerce/:accountId/orders/:orderId
 *   pages/davinci/chat/page.vue                     → /current/davinci/chat
 * Every page of the live menu has a route from the start; one with no file yet shows "Not rebuilt
 * yet", and so does any other address under /current. Adding a screen never means editing this file.
 *
 * A screen is drawn inside one of the target app's shells by its address: a Settings page beside the
 * Settings rail, a web store's page beside that store's rail, a POS channel's beside that channel's,
 * a store's theme builder in the frame alone, a store's Merchandising page beside that store's
 * Merchandising rail.
 * Each route is named `cur:<path>`, which is how a rail knows the page it is on.
 */

export type CurrentShell = 'settings' | 'store' | 'pos' | 'builder' | 'merch'

declare module 'vue-router' {
  interface RouteMeta {
    /** A screen of the replica: its menu title and whether it has been rebuilt. */
    current?: { title?: string; built: boolean }
    /** The target app's shell the screen sits in (shell/CurrentLayout.vue). */
    currentShell?: CurrentShell
  }
}

const pages = import.meta.glob('./pages/**/page.vue')
const NotBuilt = () => import('./kit/CurNotBuilt.vue')

/** Folders under the account: the live app keeps the account id right after these. */
const ACCOUNT_ROOTS = new Set(['accounts', 'commerce', 'service', 'merchandise'])

/** `./pages/accounts/contacts/[contactId]/page.vue` → `accounts/:accountId/contacts/:contactId`. */
export function routePathOf(file: string): string {
  const parts = file.replace(/^\.\/pages\//, '').replace(/\/?page\.vue$/, '').split('/').filter(Boolean)
  const path = parts.map((part) => part.replace(/^\[(.+)\]$/, ':$1'))
  if (ACCOUNT_ROOTS.has(path[0] ?? '')) path.splice(1, 0, ':accountId')
  return path.join('/')
}

/** The menu's pages as route paths with titles, each once (Commerce and Retail share their order pages). */
function menuScreens(groups: NavGroup[]): Map<string, string> {
  const screens = new Map<string, string>()
  const add = (route: string | undefined, title: string) => {
    if (!route) return
    const path = route.slice(CURRENT_PREFIX.length + 1).split('?')[0] ?? ''
    if (!screens.has(path)) screens.set(path, title)
  }
  for (const group of groups) {
    add(group.singleRoute, group.title)
    for (const item of group.items) {
      if ('isSubGroup' in item) item.items.forEach((child) => add(child.route, child.title))
      else add(item.route, item.title)
    }
  }
  return screens
}

/** Screens the live app opens from outside the left menu. */
const OTHER_SCREENS: [path: string, title: string][] = [
  ['accounts/:accountId/settings', 'Settings'],
  ['accounts/:accountId/onboarding', 'Get Started with Maropost'],
  ['accounts/:accountId/notifications', 'Notifications'],
  // The target's plan screens, for an account someone signed up for (kit/trialAccount.ts).
  ['accounts/:accountId/plans', 'Subscription plans'],
  ['accounts/:accountId/trial-ended', 'Your free trial has ended'],
  // The target's Chatbots flow, which the menu's Chatbots opens.
  ['accounts/:accountId/chatbot/archived', 'Archived Chatbots'],
  ['accounts/:accountId/chatbot/:id', 'Chatbot builder'],
  ['accounts/:accountId/chatbot/:id/conversations', 'Conversations'],
]

/** A web store's screens its built ones lead to: they say "Not rebuilt yet" beside the store's own rail. */
const STORE_SCREENS: [path: string, title: string][] = [
  ['themes/:themeId/code', 'Edit Code'],
  ['checkout-builder', 'Checkout Builder'],
  ['integrations/hcaptcha', 'HCaptcha'],
  ['integrations/google-places', 'Google Places'],
  ['integrations/google-login', 'Google Login'],
  ['integrations/microsoft-login', 'Microsoft Login'],
  ['integrations/apple-login', 'Apple Login'],
]

const built = new Map(Object.entries(pages).map(([file, load]) => [routePathOf(file), load]))
const known = menuScreens(buildCurrentMenu(':accountId').groups)
const STORE_ROOT = 'commerce/:accountId/stores/:storeId'
const POS_ROOT = 'commerce/:accountId/pos/:posId'
const MERCH_ROOT = 'merchandise/:accountId/stores/:storeId'
const storeScreens = STORE_SCREENS.map(([path, title]): [string, string] => [`${STORE_ROOT}/${path}`, title])
for (const [path, title] of [...OTHER_SCREENS, ...SETTINGS_PATHS, ...storeScreens]) if (!known.has(path)) known.set(path, title)

function shellOf(path: string): CurrentShell | undefined {
  if (path === `${STORE_ROOT}/themes/:themeId/builder`) return 'builder'
  // A chatbot's builder has the frame to itself too.
  if (path === 'accounts/:accountId/chatbot/:id') return 'builder'
  if (path.startsWith(`${STORE_ROOT}/`)) return 'store'
  if (path.startsWith(`${POS_ROOT}/`)) return 'pos'
  if (path.startsWith(`${MERCH_ROOT}/`)) return 'merch'
  return isSettingsPath(path) ? 'settings' : undefined
}

const screenRoutes: RouteRecordRaw[] = [...new Set([...known.keys(), ...built.keys()])].map((path) => ({
  path,
  name: `cur:${path}`,
  component: built.get(path) ?? NotBuilt,
  meta: { current: { title: known.get(path), built: built.has(path) }, currentShell: shellOf(path) },
}))

export const currentRoutes: RouteRecordRaw[] = [
  {
    path: CURRENT_PREFIX,
    component: () => import('./shell/CurrentLayout.vue'),
    meta: { fullPage: true, currentApp: true },
    children: [
      { path: '', redirect: cur(`/accounts/${CURRENT_ACCOUNT_ID}/dashboard`) },
      // Signing up is a page the two apps share, as live's is hosted by Identity. The account opens here.
      { path: 'signup', redirect: { path: '/signup', query: { app: 'current' } } },
      ...screenRoutes,
      // Live opens a web store on its General settings.
      { path: STORE_ROOT, redirect: (to) => `${to.path.replace(/\/$/, '')}/settings/general` },
      // Live opens a store's Merchandising on its Overview.
      { path: MERCH_ROOT, redirect: (to) => `${to.path.replace(/\/$/, '')}/home` },
      { path: ':pathMatch(.*)*', component: NotBuilt, meta: { current: { built: false } } },
    ],
  },
]
