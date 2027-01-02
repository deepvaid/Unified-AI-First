import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * The record a page shows in a drawer, named by `?open=` in the address, so a link can open one.
 *
 * A drawer (`MpDrawerWrapper`) closes itself on every change of address. So the address changes first, and the
 * record opens once that has passed.
 */
export function useOpenRecord<T>(find: (id: string) => T | undefined) {
  const route = useRoute()
  const router = useRouter()

  const id = ref('')
  watch(() => route.query.open, async (asked) => {
    await nextTick()
    id.value = String(asked ?? '')
  }, { immediate: true })

  const record = computed(() => (id.value ? find(id.value) : undefined))
  /** The address names one that is not here. */
  const missing = computed(() => !!id.value && !record.value)
  /** The last one that was open: the drawer keeps its words while it slides away. */
  const shown = shallowRef(record.value)
  watch(record, (now) => { if (now) shown.value = now })

  const open = (one: string) => void router.replace({ query: { ...route.query, open: one } })
  const drawer = computed({
    get: () => !!record.value,
    set: (on) => {
      // Closed by a new address that names another record, or a form: that one is on its way.
      if (on || route.query.open !== id.value) return
      id.value = ''
      const { open: _open, ...rest } = route.query
      void router.replace({ query: rest })
    },
  })
  return { record, shown, missing, drawer, open }
}

/**
 * What an address asks a page to do once. The address becomes the page's own again first: a drawer closes itself on
 * that change, a reload should not do it twice, and the same link can then ask again.
 */
function useAskedOnce(key: string, act: (value: string) => void) {
  const route = useRoute()
  const router = useRouter()
  watch(() => route.query[key], async (asked) => {
    if (!asked) return
    const { [key]: _asked, ...query } = route.query
    await router.replace({ query })
    await nextTick()
    act(String(asked))
  }, { immediate: true })
}
/** The form a page opens for `?new=1`: from the search, a step on Home or the help chat. */
export const useNewForm = (start: () => void) => useAskedOnce('new', start)
/** The one record a list shows for `?find=`: from the search. */
export const useFindInList = (show: (name: string) => void) => useAskedOnce('find', show)
