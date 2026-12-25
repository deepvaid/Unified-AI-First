import { computed, nextTick, ref, watch, type Ref } from 'vue'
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
  /** The product left the pins by a press in the warning: it is not selected any more. */
  onGone: (productId: string) => void
}) {
  const store = useMerchandisingStore()
  const links = useMerchLinks()
  const toast = useToast()

  const nameOf = (id: string): string => {
    const known = store.merchProduct(id)?.title ?? input.rule()?.names?.[id]
    const place = input.pinnedIds.value.indexOf(id)
    return known ?? (place < 0 ? 'A deleted product' : `A deleted product (pin ${place + 1})`)
  }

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
    input.onGone(id)
    input.onGone(by)
    void nextTick(keepFocusOnPage)
  }

  function unpin(id: string): void {
    input.pinnedIds.value = input.pinnedIds.value.filter((pinned) => pinned !== id)
    input.onGone(id)
    void nextTick(keepFocusOnPage)
  }

  const historyOpen = ref(false)
  const history = computed(() => input.rule()?.history ?? [])
  function restore(version: PinVersion): void {
    const before = [...input.pinnedIds.value]
    input.pinnedIds.value = [...version.pinnedProductIds]
    const message = toast.info('These pins are back in the editor. Save to use them.', { title: `Pins of ${version.at}`, action: { label: 'Undo', onClick: () => { input.pinnedIds.value = before } } })
    // The next change of the pins is newer than what Undo would put back.
    watch(() => input.pinnedIds.value.join(), () => toast.dismiss(message), { once: true, flush: 'sync' })
  }

  /** How many are pinned, one whose product is gone among them: as the list counts them. */
  const pinnedCount = (shown: number): number => (links.liveOnly ? shown : input.pinnedIds.value.length)

  return { pinnedCount, toCheck, replace, unpinIssue: unpin, historyOpen, history, restore, nameOf, showsHistory: !links.liveOnly }
}
