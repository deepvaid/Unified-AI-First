import { computed, getCurrentInstance, inject, onMounted, ref, unref, type InjectionKey, type MaybeRef } from 'vue'
import { useDisplay } from 'vuetify'
import {
  mp_layout_tableColumnsLg,
  mp_layout_tableColumnsMd,
  mp_layout_tableColumnsSm,
} from '@/design-tokens/generated/tokens'
import { useElementSize } from '@/composables/useElementSize'

/**
 * Breakpoint below which a column is hidden.
 * - `'sm'` → hidden on xs (< 600px)
 * - `'md'` → hidden on xs + sm (< 960px, i.e. phones/small tablets)
 * - `'lg'` → hidden on xs + sm + md (< 1280px, i.e. everything below desktop)
 *
 * The same three priorities are also measured against the table's own width
 * (`layout.tableColumns{Sm,Md,Lg}`): Da Vinci docked beside a page narrows it and not the window.
 * Inside a shell that provides `TABLE_FITS_CONTAINER` only the table's own width counts.
 */
export type HideBelow = 'sm' | 'md' | 'lg'

export interface ResponsiveHeader {
  key: string
  /** Priority marker: the column is dropped on viewports narrower than this breakpoint. */
  hideBelow?: HideBelow
  [prop: string]: unknown
}

/**
 * A shell whose content column is much narrower than the window (a rail shell such as Settings)
 * provides `true`. Its tables then choose columns by the width they actually have: at a 1440px
 * window a Settings table is about 800px wide, and window breakpoints kept every column.
 */
export const TABLE_FITS_CONTAINER: InjectionKey<boolean> = Symbol('tableFitsContainer')

const STOPS = {
  sm: parseFloat(mp_layout_tableColumnsSm),
  md: parseFloat(mp_layout_tableColumnsMd),
  lg: parseFloat(mp_layout_tableColumnsLg),
}

/** Width of the component that called the composable — the page or tab that holds the table. */
function useOwnWidth() {
  const instance = getCurrentInstance()
  const element = ref<HTMLElement | null>(null)
  onMounted(() => {
    const root = instance?.proxy?.$el
    element.value = root instanceof HTMLElement ? root : null
  })
  const { size } = useElementSize(element)
  return computed(() => size.value.width)
}

/**
 * Column-priority responsive strategy for `v-data-table`.
 *
 * Hidden columns simply aren't rendered, so existing `#item.<key>` cell
 * templates keep working untouched. On a phone the columns' `width` and `minWidth`
 * are let go too: made for a desktop table, they squeezed the name and pushed the
 * row's menu out of the card (`actions` keeps its own, the menu's). Optionally merges
 * a manual column-hide selection (e.g. from `MpDataTableToolbar`'s column menu).
 */
export function useResponsiveTableHeaders<T extends ResponsiveHeader>(
  headers: MaybeRef<T[]>,
  hiddenColumns?: MaybeRef<string[]>,
) {
  const { xs, smAndDown, mdAndDown } = useDisplay()
  const fitsContainer = inject(TABLE_FITS_CONTAINER, false)
  const ownWidth = useOwnWidth()

  // Until the table has been measured (first render) the window decides.
  const below = computed(() => {
    const width = ownWidth.value || Infinity
    const byWindow = width === Infinity || !fitsContainer
    return {
      sm: width < STOPS.sm || (byWindow && xs.value),
      md: width < STOPS.md || (byWindow && smAndDown.value),
      lg: width < STOPS.lg || (byWindow && mdAndDown.value),
    }
  })

  const visibleHeaders = computed(() => {
    const manualHidden = unref(hiddenColumns) ?? []
    return unref(headers).filter((header) => {
      if (manualHidden.includes(header.key)) return false
      return !(header.hideBelow && below.value[header.hideBelow])
    }).map((header) => (below.value.sm && header.key !== 'actions' ? { ...header, width: undefined, minWidth: undefined } : header))
  })

  /** True while the column with this key is on screen — for folding its content into another cell. */
  const isVisible = (key: string) => visibleHeaders.value.some((header) => header.key === key)

  return { visibleHeaders, isVisible }
}
