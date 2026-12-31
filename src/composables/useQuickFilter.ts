import { computed, ref, type Ref } from 'vue'

/**
 * The one filter a list keeps in its toolbar (the quick filter of `MpDataTableToolbar`): its options, read from the rows
 * and what is chosen (a tab may have none of it), the rows it leaves, and the chip that says it is on. `order` sorts the options where the alphabet would not.
 */
export function useQuickFilter<T>(label: string, rows: Ref<T[]>, valuesOf: (row: T) => string[], order: readonly string[] = []) {
  const chosen = ref<string[]>([])
  const kept = computed(() => (chosen.value.length ? rows.value.filter((row) => valuesOf(row).some((value) => chosen.value.includes(value))) : rows.value))
  const toolbar = computed(() => ({
    quickFilter: {
      key: 'quick',
      label,
      options: [...new Set([...rows.value.flatMap(valuesOf), ...chosen.value])].sort((a, b) => order.indexOf(a) - order.indexOf(b) || a.localeCompare(b)).map((value) => ({ label: value, value })),
    },
    activeFilters: chosen.value.length ? [{ key: 'quick', label: `${label}: ${chosen.value.join(', ')}` }] : [],
  }))
  const clear = () => { chosen.value = [] }
  return { chosen, kept, toolbar, clear }
}
