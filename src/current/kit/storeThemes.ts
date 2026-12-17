// A web store's themes in the replica: the current one, the installed ones and the two Maropost ones
// live offers (Aurora, Lumos). Each opens in the theme builder on its own draft, made from the target
// app's theme for that look and kept here for the visit: nothing written here reaches the target.
import { reactive } from 'vue'
import { useStoreThemesStore } from '@/stores/useStoreThemes'
import type { StoreTheme } from '@/stores/themeBuilderData'
import { SAMPLE_TODAY, ago, liveDateTime } from './seed'
import { WEB_STORES, type WebStore } from './stores'

export interface ThemeRow {
  id: string
  name: string
  /** The target's demo store whose theme draws it. */
  look: string
  picture: string
  version: string
  updatedAt: string
}

export interface StoreThemes {
  current: ThemeRow
  installed: ThemeRow[]
}

/** Live's "Themes In Focus", with the versions seen there. */
export const IN_FOCUS = [
  { name: 'Aurora', look: 'aurora-demo', picture: '/storefront/aurora/theme.jpg', version: 'v.1.9.8' },
  { name: 'Lumos', look: 'lumos-demo', picture: '/storefront/lumos/theme.jpg', version: 'v.1.2.12' },
] as const
/** Live's "1/20 Themes Installed". */
export const THEME_LIMIT = 20

const held = new Map<string, StoreThemes>()
const drafts = new Map<string, { theme: StoreTheme; saved: string; published: string }>()
let made = 0

export function useStoreThemes(store: WebStore): StoreThemes {
  let themes = held.get(store.key)
  if (!themes) {
    themes = reactive<StoreThemes>({
      current: {
        id: store.key, name: store.title, look: store.channelId, picture: `/storefront/${store.key}/theme.jpg`, version: 'v.1.0.0',
        updatedAt: liveDateTime(ago(3, store.number * 37)),
      },
      installed: IN_FOCUS.filter((t) => t.look !== store.channelId).slice(0, 1).map((t) => ({
        ...t, id: t.name.toLowerCase(), updatedAt: liveDateTime(ago(store.addedDaysAgo, 12)),
      })),
    })
    held.set(store.key, themes)
  }
  return themes
}

export const newThemeRow = (from: Omit<ThemeRow, 'id' | 'updatedAt'>): ThemeRow => ({
  ...from, id: `${from.look.replace('-demo', '')}-${++made}`, updatedAt: liveDateTime(SAMPLE_TODAY),
})

/** The theme an address names, on this store. */
export function themeRow(store: WebStore, id: unknown): ThemeRow | undefined {
  const { current, installed } = useStoreThemes(store)
  return [current, ...installed].find((row) => row.id === id)
}

const copy = (theme: StoreTheme): StoreTheme => JSON.parse(JSON.stringify(theme)) as StoreTheme

/** The theme's draft in the builder, and what it was when last saved and last published. */
export function themeDraft(store: WebStore, row: ThemeRow) {
  const key = `${store.key}/${row.id}`
  let draft = drafts.get(key)
  if (!draft) {
    const look = useStoreThemesStore().themeForChannel(row.look) ?? useStoreThemesStore().themeForChannel(WEB_STORES[0]!.channelId)!
    const theme = copy(look)
    draft = reactive({ theme, saved: JSON.stringify(theme), published: JSON.stringify(theme) })
    drafts.set(key, draft)
  }
  return draft
}
