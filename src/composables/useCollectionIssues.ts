import { useRouter } from 'vue-router'
import { issueText, type CollectionIssue } from '@/merchandising/collectionHealth'
import { useMerchandisingStore, type SmartCollection } from '@/stores/useMerchandising'
import { useMerchLinks } from './useMerchLinks'
import { useMerchSync } from './useMerchSync'
import { useToast } from './useToast'

/** What needs a look on a store's collections, in words, and the press that puts it right. */
export function useCollectionIssues() {
  const store = useMerchandisingStore()
  const links = useMerchLinks()
  const router = useRouter()
  const toast = useToast()
  const { platform } = useMerchSync(links.channelId)

  // The live app has none of this, so its replica does not either.
  const issuesOf = (collection: SmartCollection): CollectionIssue[] => (links.liveOnly ? [] : store.issuesOf(collection))
  const textOf = (issue: CollectionIssue) => issueText(issue, platform.value)

  /** Puts it right here, with a way back; a product missing from search is dealt with on Product sync. */
  function settle(collection: SmartCollection, issue: CollectionIssue): void {
    if (issue.kind === 'not_in_search') return void router.push(links.to('MerchandisingChannelProductSync'))
    const undo = store.settleIssue(collection.id, issue)
    const done = {
      unsupported: `${collection.name} keeps its products. ${platform.value} no longer changes them.`,
      moved: issue.kind === 'moved' ? `${collection.name} now has the address /${issue.to}.` : '',
      differs: `${collection.name} holds what ${platform.value} has.`,
      empty: `${collection.name} is turned off.`,
    }[issue.kind]
    toast.success(done, { action: { label: 'Undo', onClick: undo } })
  }

  return { platform, issuesOf, textOf, settle }
}
