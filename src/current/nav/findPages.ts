// What the top bar's search finds: the pages of the side menu, of the menu under the name and of
// Settings. The menu under the name draws its rows from here too, so it and the search say the same.
import type { SearchBarItem } from '@/components/MpSearchBar.vue'
import { cur } from '../paths'
import { buildCurrentMenu } from './currentMenu'
import { SECTIONS } from './settingsRail'

export interface MenuPage {
  title: string
  icon: string
  to: string
  /** What is on the page, at the row's end. */
  aside?: string
}

/** "This account" in the menu under the name: the same pages in every product and for every role. */
export const accountPages = (accountId: string): MenuPage[] => [
  { title: 'Account & billing', icon: 'credit-card', to: cur(`/accounts/${accountId}/account-&-billing`) },
  { title: 'Users & roles', icon: 'users', to: cur(`/accounts/${accountId}/users-&-permissions`) },
  { title: 'API keys', icon: 'key-round', to: cur(`/accounts/${accountId}/settings/api-keys`) },
  { title: 'Integrations', icon: 'plug', to: cur(`/accounts/${accountId}/integrations`) },
  { title: 'Background jobs', icon: 'list-checks', to: cur(`/accounts/${accountId}/process-queue`) },
  { title: 'All settings', icon: 'settings', to: cur(`/accounts/${accountId}/settings`) },
]

/** "You" in the same menu. */
export const YOUR_PAGES: MenuPage[] = [
  { title: 'Profile & security', icon: 'user', to: cur('/profile') },
  { title: 'Preferences', icon: 'sliders-horizontal', to: cur('/profile?tab=preferences'), aside: 'Timezone, alerts' },
]

export type FoundPage = SearchBarItem & { to: string }

function allPages(accountId: string): FoundPage[] {
  const found = new Map<string, FoundPage>()
  // The first to name an address keeps it: Commerce and Retail share their order pages.
  const add = (section: string, icon: string, title: string, to: string | undefined, subtitle?: string) => {
    if (to && !found.has(to)) found.set(to, { id: to, kind: 'nav', sectionLabel: section, icon, title, subtitle, to })
  }
  for (const page of accountPages(accountId)) add('Pages', page.icon, page.title, page.to, 'This account')
  for (const page of YOUR_PAGES) add('Pages', page.icon, page.title, page.to, 'You')
  for (const group of buildCurrentMenu(accountId).groups) {
    add('Pages', group.icon, group.title, group.singleRoute)
    for (const item of group.items) {
      for (const child of 'isSubGroup' in item ? item.items : [item]) add('Pages', group.icon, child.title, child.route, group.title)
    }
  }
  for (const section of SECTIONS) {
    for (const card of section.cards) add('Settings', card.icon, card.label, cur(`/${card.scope}/${accountId}${card.path}`), section.title)
  }
  return [...found.values()]
}

/** The pages whose name or place holds every word typed; none while nothing is. */
export function findPages(accountId: string, typed: string): FoundPage[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return allPages(accountId).filter((page) => {
    const text = `${page.title} ${page.subtitle ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}
