// The partner portal's menus as data: the partner's, whose pages follow what it does with Maropost, and Maropost's.
// Pure, see model.ts.

import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import type { SidebarMenu } from '../navigation/appMenu.ts'
import type { PartnerCompany } from './model.ts'
import { isAgency, refersCustomers, sellsApps } from './model.ts'

export const PORTAL_HOME = '/partners'
/** Today's portal, drawn to compare. An address of its own, so nobody takes one for the other. */
export const TODAY_HOME = '/partners-today'
/** Both, for the router: the same pages are under each, and a link by a page's name stays in the one it is followed from. */
export const PORTAL_ROUTE = '/partners:today(-today)?'

export interface PartnerPage {
  path: string
  title: string
  icon: string
  /** Which companies have it; every company when absent. */
  shown?: (company: PartnerCompany) => boolean
  /** Not in today's portal: asked for in MEI-581. */
  isNew?: boolean
}

export const PARTNER_PAGES: PartnerPage[] = [
  { path: PORTAL_HOME, title: 'Home', icon: 'house' },
  { path: '/partners/apps', title: 'My apps', icon: 'blocks', shown: sellsApps, isNew: true },
  { path: '/partners/themes', title: 'Themes', icon: 'palette', shown: sellsApps },
  { path: '/partners/profile', title: 'Agency profile', icon: 'store', shown: isAgency, isNew: true },
  { path: '/partners/referrals', title: 'Referrals', icon: 'handshake', shown: refersCustomers },
  { path: '/partners/earnings', title: 'Earnings', icon: 'wallet', isNew: true },
  { path: '/partners/merchants', title: 'Merchant accounts', icon: 'key-round', isNew: true },
  { path: '/partners/accounts', title: 'Sandbox accounts', icon: 'flask-conical' },
  { path: '/partners/team', title: 'Team', icon: 'users' },
  { path: '/partners/settings', title: 'Settings', icon: 'settings' },
  { path: '/partners/docs', title: 'Developer docs', icon: 'book-open' },
]

/** The routes of the new pages, for whatever leads to one. */
export const NEW_ROUTES = ['PartnerApps', 'PartnerApp', 'PartnerProfile', 'PartnerEarnings', 'PartnerTier', 'PartnerMerchants']

/**
 * Before a page of either portal opens, for the router. Every page has one address, as the same page at two would be two
 * places to the menu and to Back: in small letters, with the param also where a link by name from outside leaves it out,
 * and at the portal that a link from when both shared one asks for (`?view=today`, `?view=future`). A page today's portal
 * does not have opens its Home.
 */
export function enterPortal({ name, path, params, hash, query: { view, ...query } }: RouteLocationNormalized): RouteLocationRaw | true {
  const address = path.replace(/^\/partners(-today)?/i, (home) => (view === undefined ? home.toLowerCase() : view === 'today' ? TODAY_HOME : PORTAL_HOME))
  if (address !== path || view !== undefined || !('today' in params)) return { path: address, query, hash }
  return params.today && NEW_ROUTES.includes(String(name)) ? { name: 'PartnerHome', params: { today: params.today } } : true
}

/** The page an address belongs to, in either portal: an app's own page belongs to My apps. */
export function pageAt(address: string): PartnerPage | undefined {
  const path = address.replace(TODAY_HOME, PORTAL_HOME)
  return PARTNER_PAGES.find((page) => page.path === path) ?? PARTNER_PAGES.find((page) => page.path !== PORTAL_HOME && path.startsWith(`${page.path}/`))
}

/** `todayOnly` leaves out what today's portal does not have. */
export const pagesFor = (company: PartnerCompany, todayOnly = false): PartnerPage[] =>
  PARTNER_PAGES.filter((page) => (!page.shown || page.shown(company)) && !(todayOnly && page.isNew))

export const partnerMenu = (company: PartnerCompany, todayOnly = false): SidebarMenu => {
  const at = (path: string) => (todayOnly ? path.replace(PORTAL_HOME, TODAY_HOME) : path)
  return {
    homeRoute: at(PORTAL_HOME),
    namesFit: true,
    groups: pagesFor(company, todayOnly).map((page, index, pages) => ({
      title: page.title,
      icon: page.icon,
      singleRoute: at(page.path),
      exact: page.path === PORTAL_HOME,
      // The work, then the partner's own company.
      dividerAfter: pages[index + 1]?.path === '/partners/accounts',
      items: [],
    })),
  }
}

export const ADMIN_HOME = '/partner-admin'

/** The menu of Maropost's side, with how much waits at each page. */
export const adminMenu = (waiting: Record<string, number>): SidebarMenu => {
  const page = (title: string, icon: string, path = '', count = 0) => ({ title, icon, singleRoute: `${ADMIN_HOME}${path}`, exact: !path, items: [], ...(count && { badge: String(count) }) })
  return {
    homeRoute: ADMIN_HOME,
    namesFit: true,
    groups: [
      page('Overview', 'house'),
      page('Partners', 'users', '/partners', waiting.partners),
      page('Apps', 'blocks', '/apps', waiting.apps),
      page('Themes', 'palette', '/themes', waiting.themes),
      page('Agency partners', 'store', '/profiles', waiting.profiles),
      page('Submissions', 'handshake', '/submissions', waiting.submissions),
      page('Approvals', 'check-check', '/approvals', waiting.approvals),
      page('App billing', 'receipt', '/billing'),
      page('Sandbox accounts', 'flask-conical', '/accounts'),
    ],
  }
}
