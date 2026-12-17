// The Settings rail: live's eight sections and their items (pages/accounts/settings/data.ts), drawn
// as the target app draws Settings. The Settings page and the rail read the one list. Pure: the route
// table reads it.
import { SECTIONS, type SettingsCard } from '../pages/accounts/settings/data'

const routePath = (card: SettingsCard) => `${card.scope}/:accountId${card.path}`

/** Every item's route path with its title, so an item whose page is not rebuilt still opens beside the rail. */
export const SETTINGS_PATHS: [path: string, title: string][] = SECTIONS.flatMap((section) =>
  section.cards.map((card): [string, string] => [routePath(card), card.label]),
)

/** An item whose pages sit beside its own address, not under it. */
const FAMILY: Record<string, string> = {
  'commerce/:accountId/settings/shipping-options/shipstation': 'commerce/:accountId/settings/shipping-options',
}
const under = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

/** The item a page belongs to: its own page or one below it. */
export function settingsItemOf(path: string): string | undefined {
  return SETTINGS_PATHS.map(([item]) => item).find((item) => under(path, FAMILY[item] ?? item))
}

export function isSettingsPath(path: string): boolean {
  return path === 'accounts/:accountId/settings' || settingsItemOf(path) !== undefined
}

export { SECTIONS, routePath }
