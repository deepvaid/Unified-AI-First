import { computed, nextTick, ref, type Ref } from 'vue'
import type { PinToCheck } from '@/components/merchandising/MerchPinIssues.vue'
import { PIN_ISSUE_TEXT, replacementFor, type PinIssue, type PinVersion } from '@/merchandising/pinHealth'
import { useMerchandisingStore, type MerchProduct } from '@/stores/useMerchandising'
import { keepFocusOnPage } from '@/utils/returnFocus'
import { useMerchLinks } from './useMerchLinks'
import { useToast } from './useToast'

/** What both pin editors do with pins that no longer work, and with the rule's earlier saves. */
export function usePinHealth(input: {
  pinnedIds: Ref<string[]>
  /** The rule as it is kept, for its history and the names of products that are gone. */
  rule: () => { history?: PinVersion[]; names?: Record<string, string> } | null | undefined
  issueOf: (productId: string) => PinIssue | null
  /** Where a replacement is looked for: the collection, or what the query finds. */
  candidates: () => MerchProduct[]
}) {
  const store = useMerchandisingStore()
  const links = useMerchLinks()
  const toast = useToast()

  const nameOf = (id: string): string => store.merchProduct(id)?.title ?? input.rule()?.names?.[id] ?? 'A deleted product'

  // The live app has none of this, so its replica does not either.
  const toCheck = computed<PinToCheck[]>(() => {
    if (links.liveOnly) return []
    const taken = [...input.pinnedIds.value]
    return input.pinnedIds.value.flatMap((id) => {
      const issue = input.issueOf(id)
      if (!issue) return []
      const replacement = replacementFor(input.candidates().filter(store.isSellable), taken)
      // Two pins are not offered the same product.
      if (replacement) taken.push(replacement.id)
      return [{ id, title: nameOf(id), why: PIN_ISSUE_TEXT[issue], replacement: replacement && { id: replacement.id, title: replacement.title } }]
    })
  })

  function replace(id: string, by: string): void {
    input.pinnedIds.value = input.pinnedIds.value.map((pinned) => (pinned === id ? by : pinned))
    void nextTick(keepFocusOnPage)
  }

  function unpin(id: string): void {
    input.pinnedIds.value = input.pinnedIds.value.filter((pinned) => pinned !== id)
    void nextTick(keepFocusOnPage)
  }

  const historyOpen = ref(false)
  const history = computed(() => input.rule()?.history ?? [])
  function restore(version: PinVersion): void {
    input.pinnedIds.value = [...version.pinnedProductIds]
    toast.info('These pins are back in the editor. Save to use them.', { title: `Pins of ${version.at}` })
  }

  return { toCheck, replace, unpinIssue: unpin, historyOpen, history, restore, nameOf, showsHistory: !links.liveOnly }
}
