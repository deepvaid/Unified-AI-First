// What a page beside a rail needs to know: the rail's own root, whose name and link the page's head
// then leaves out (kit/CurPage.vue). Provided by shell/SettingsShell.vue, shell/StoreShell.vue
// and shell/PosShell.vue.
import type { ComputedRef, InjectionKey } from 'vue'

export interface RailRoot {
  /** The root's name as a trail writes it ("Settings"). */
  title: ComputedRef<string>
  /** Its address. */
  path: ComputedRef<string>
}

export const RAIL_ROOT: InjectionKey<RailRoot> = Symbol('current-rail-root')
