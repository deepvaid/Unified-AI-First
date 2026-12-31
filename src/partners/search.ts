// What the search in the portal's top bar finds: pages by their names and the words people use for them, things to start,
// and records by name or number. It ranks as the app's own search does (src/navigation/appSearch.ts). Pure, see model.ts.

import { searchPages, searchRecords } from '../navigation/appSearch.ts'
import type { PortalPlace } from './activity.ts'
import type { PartnerApplication } from './applications.ts'
import type { MadeApp } from './maropost.ts'
import { adminMenu, pagesFor } from './menu.ts'
import type { PartnerCompany } from './model.ts'
import { refersCustomers, sellsApps, typesText } from './model.ts'
import type { Referral } from './referrals.ts'
import type { CompanyRecord } from './seedKit.ts'
import type { PartnerTheme } from './themes.ts'

/** A row of the search's panel, and where it leads. */
export interface Found {
  id: string
  kind: 'action' | 'nav'
  /** What kind of thing it is: the heading above the first of them. */
  sectionLabel: string
  icon: string
  title: string
  subtitle: string
  to: PortalPlace | string
}

interface Page { path: string; title: string; icon: string; about: string; words: string[] }
interface Shelf { label: string; rows: Omit<Found, 'kind' | 'sectionLabel'>[] }
export interface SearchIndex {
  pages: Page[]
  /** Forms that can be opened from anywhere: `?new=1` on their page. */
  starts: Shelf['rows']
  records: Shelf[]
}

/** What a page holds, then other words people look for it by. */
const ABOUT: Record<string, [about: string, ...words: string[]]> = {
  '/partners': ['What to do next, and what happened lately', 'dashboard', 'to do', 'tasks', 'tier', 'activity'],
  '/partners/apps': ['Your apps, where each one stands, and their keys', 'listing', 'app keys', 'app reviews'],
  '/partners/themes': ['The store designs you make', 'design', 'zip file'],
  '/partners/profile': ['How merchants see you in the directory', 'directory', 'agency reviews'],
  '/partners/referrals': ['The customers you sent, and your link', 'customers', 'leads', 'referral link', 'campaigns'],
  '/partners/earnings': ['What you earned, statements and payouts', 'payouts', 'statements', 'revenue', 'commission', 'money', 'paid'],
  '/partners/accounts': ['Accounts to build in, and handing one over', 'test accounts', 'hand over', 'transfer ownership'],
  '/partners/team': ['Who works here, and what each person can do', 'users', 'people', 'invite', 'members'],
  '/partners/settings': ['Your address, and what a payout needs', 'company details', 'bank account', 'tax number', 'payout details', 'address'],
  '/partners/docs': ['Guides and APIs', 'api', 'documentation', 'guides'],
  '/partner-admin': ['What waits, and how the funnels stand', 'home', 'dashboard', 'waiting', 'funnel'],
  '/partner-admin/partners': ['Every partner, its tier, and who applied', 'tiers', 'applications', 'companies'],
  '/partner-admin/apps': ['From the day an app is sent to the day it is live', 'app review', 'pipeline', 'approve'],
  '/partner-admin/themes': ['Try a theme, approve it or send it back', 'theme review', 'design'],
  '/partner-admin/profiles': ['Read a profile before merchants do', 'directory', 'agencies'],
  '/partner-admin/submissions': ['The customers our partners sent', 'referrals', 'leads', 'customers'],
  '/partner-admin/billing': ['What stores paid, our share, and payouts', 'payouts', 'commission', 'revenue', 'share'],
  '/partner-admin/accounts': ['What partners build in', 'test accounts', 'hand over'],
}
const page = (path: string, title: string, icon: string): Page => {
  const [about, ...words] = ABOUT[path] ?? ['']
  return { path, title, icon, about, words }
}
/** Three tabs of Settings that people look for by name. */
const SETTINGS_TABS: Page[] = [
  { path: '/partners/settings?tab=documents', title: 'Documents', icon: 'file-text', about: 'In Settings: tax forms, registrations and insurance', words: ['files', 'tax forms', 'insurance'] },
  { path: '/partners/settings?tab=roles', title: 'Roles', icon: 'key-round', about: 'In Settings: what each role can see and do', words: ['permissions', 'access'] },
  { path: '/partners/settings?tab=agreement', title: 'Partner agreement', icon: 'file-signature', about: 'In Settings: what you signed', words: ['contract', 'terms', 'sign'] },
]

/** With nothing typed: what can be started, as the menu names the pages already, or the pages where nothing can. Otherwise the pages, forms and records that fit. */
export function find(text: string, { pages, starts, records }: SearchIndex): Found[] {
  const asked = text.trim()
  const byPath = new Map(pages.map((one) => [one.path, one]))
  const asPlaces = pages.map((one) => ({ id: one.path, label: one.title, trail: one.title, about: one.about, words: one.words, to: () => one.path }))
  const named = (asked ? searchPages(asked, 5, asPlaces).map((place) => byPath.get(place.id)!) : pages)
    .map((one): Found => ({ id: one.path, kind: 'nav', sectionLabel: 'Pages', icon: one.icon, title: one.title, subtitle: one.about, to: one.path }))
  const doable = starts.filter((one) => `${one.title} ${one.subtitle}`.toLowerCase().includes(asked.toLowerCase())).map((one): Found => ({ ...one, kind: 'action', sectionLabel: 'Start' }))
  if (!asked) return doable.length ? doable : named
  return [...named, ...doable, ...records.flatMap(({ label, rows }) => searchRecords(rows, asked, 3, (row) => `${row.title} ${row.subtitle}`).map((row): Found => ({ ...row, kind: 'nav', sectionLabel: label })))]
}

/** What a partner can find: its own pages and records. `locked`: nothing is sent before the agreement is signed. */
export function partnerIndex(company: PartnerCompany, record: CompanyRecord, locked: boolean): SearchIndex {
  const start = (name: string, title: string, subtitle: string, icon: string) => ({ id: `start-${name}`, icon, title, subtitle, to: { name, query: { new: '1' } } })
  return {
    pages: [...pagesFor(company).map((one) => page(one.path, one.title, one.icon)), ...SETTINGS_TABS],
    starts: [
      ...(sellsApps(company) ? [start('PartnerApps', 'Add an app', 'A name is enough to start', 'plus')] : []),
      ...(sellsApps(company) && !locked ? [start('PartnerThemes', 'Send in a theme', 'As a ZIP file', 'upload')] : []),
      ...(refersCustomers(company) && !locked ? [start('PartnerReferrals', 'Refer a customer', 'Tell us who to talk to', 'user-plus')] : []),
      ...(locked ? [] : [start('PartnerAccounts', 'Create a sandbox account', 'A Maropost account to build in', 'flask-conical')]),
      start('PartnerTeam', 'Invite someone to your team', 'They get an email with a link', 'users'),
    ],
    records: [
      { label: 'Apps', rows: record.apps.map((app) => ({ id: `app-${app.id}`, icon: app.look.icon ?? 'blocks', title: app.name, subtitle: `App ${app.id} · ${app.status}`, to: { name: 'PartnerApp', params: { appId: app.id } } })) },
      { label: 'Themes', rows: record.themes.map((theme) => ({ id: `theme-${theme.id}`, icon: 'palette', title: theme.name, subtitle: `Theme · ${theme.status}`, to: { name: 'PartnerTheme', params: { themeId: theme.id } } })) },
      { label: 'Referrals', rows: record.referrals.map((referral) => ({ id: `referral-${referral.id}`, icon: 'handshake', title: referral.company, subtitle: `Referral ${referral.id} · ${referral.stage}`, to: { name: 'PartnerReferrals', query: { open: referral.id } } })) },
      { label: 'Sandbox accounts', rows: record.accounts.map((account) => ({ id: `account-${account.id}`, icon: 'flask-conical', title: account.name, subtitle: `Sandbox account · ${account.status}`, to: { name: 'PartnerAccounts', query: { open: account.id } } })) },
    ],
  }
}

/** What Maropost's partner team can find: every partner's. */
export const adminIndex = (all: {
  companies: PartnerCompany[]
  applications: PartnerApplication[]
  apps: MadeApp[]
  themes: { theme: PartnerTheme; company: PartnerCompany }[]
  referrals: { referral: Referral; company: PartnerCompany }[]
}): SearchIndex => ({
  pages: adminMenu({}).groups.map((group) => page(group.singleRoute!, group.title, group.icon)),
  starts: [],
  records: [
    {
      label: 'Partners',
      rows: [
        ...all.companies.map((company) => ({ id: `partner-${company.id}`, icon: 'building-2', title: company.name, subtitle: `${typesText(company)} · ${company.tier}`, to: { name: 'PartnerAdminPartners', query: { find: company.name } } })),
        ...all.applications.filter((one) => one.status === 'Waiting').map((one) => ({ id: `applied-${one.id}`, icon: 'user-plus', title: one.business, subtitle: 'Applied, waiting for an answer', to: { name: 'PartnerAdminPartners', query: { tab: 'applied', open: one.id } } })),
      ],
    },
    { label: 'Apps', rows: all.apps.map(({ app, company }) => ({ id: `app-${app.id}`, icon: app.look.icon ?? 'blocks', title: app.name, subtitle: `App ${app.id} · ${company.name} · ${app.status}`, to: { name: 'PartnerAdminApp', params: { appId: app.id } } })) },
    { label: 'Themes', rows: all.themes.map(({ theme, company }) => ({ id: `theme-${theme.id}`, icon: 'palette', title: theme.name, subtitle: `${company.name} · ${theme.status}`, to: { name: 'PartnerAdminThemes', query: { open: theme.id } } })) },
    { label: 'Submissions', rows: all.referrals.map(({ referral, company }) => ({ id: `referral-${referral.id}`, icon: 'handshake', title: referral.company, subtitle: `${referral.id} · ${company.name} · ${referral.stage}`, to: { name: 'PartnerAdminSubmissions', query: { open: referral.id } } })) },
  ],
})
