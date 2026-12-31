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
  /** The last one that was open: the drawer keeps its words while it slides away. */
  const shown = shallowRef(record.value)
  watch(record, (now) => { if (now) shown.value = now })

  const open = (one: string) => void router.replace({ query: { ...route.query, open: one } })
  const drawer = computed({
    get: () => !!record.value,
    set: (on) => {
      if (on) return
      id.value = ''
      const { open: _open, ...rest } = route.query
      void router.replace({ query: rest })
    },
  })
  return { record, shown, drawer, open }
}
