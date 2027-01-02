import { nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * The open tab of a page that also opens records in a drawer (`useOpenRecord`), kept in the address as `?tab=`, so that a
 * reload or a link finds it. The first one has no name there.
 *
 * A drawer closes at every change of address. So while one is open (`?open=`) the page can move to another tab, and the
 * address follows once the drawer is closed. `missing`: the address names a record that is not here, so nothing is open.
 */
export function useTabInAddress(keys: readonly string[], missing: () => boolean) {
  const route = useRoute()
  const router = useRouter()
  const first = keys[0]!
  const page = route.name
  const asked = () => keys.find((key) => key === route.query.tab) ?? first
  const tab = ref(asked())

  watch(() => route.query.tab, () => { if (route.name === page && !route.query.open) tab.value = asked() })
  watch([tab, () => route.query.open], async () => {
    await nextTick()
    // Left by a link in the drawer: the address is another page's now.
    if (route.name !== page || (route.query.open && !missing()) || tab.value === asked()) return
    const { tab: _tab, open: _open, ...rest } = route.query
    void router.replace({ query: tab.value === first ? rest : { ...rest, tab: tab.value } })
  })
  return tab
}
