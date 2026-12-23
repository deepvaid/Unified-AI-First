// What the store on screen may use in Merchandising: the rules are src/plg/merchandising.ts, the counts
// are the store's own (useMerchandising). The pages ask here, so none of them reads a package's name.
import { computed } from 'vue'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import {
  ENGINE_FEATURES, firstWith, includes, limitOf, limitSentence, MERCH_PLAN_NAMES, MERCH_SESSIONS, sessionState,
  type MerchFeature, type MerchLimit,
} from '@/plg/merchandising'
import { useMerchLinks } from '@/composables/useMerchLinks'
import { usePlgLinks } from '@/composables/usePlgLinks'
import { useMerchandisingStore, type EngineType } from '@/stores/useMerchandising'

export function useMerchPackage() {
  const { accountId, channelId } = useMerchLinks()
  const merch = useMerchandisingStore()
  const route = useRoute()
  const links = usePlgLinks()

  const plan = computed(() => merch.planFor(channelId.value))
  const planName = computed(() => MERCH_PLAN_NAMES[plan.value])
  /** A store with every feature and no meter on it says nothing about packages. */
  const metered = computed(() => plan.value !== 'enterprise')
  /** The packages for this store. Paying comes back to this page; `feature` is what the merchant came for, which the suggestion goes by. */
  const plansFor = (feature?: MerchFeature): RouteLocationRaw =>
    links.plans(accountId.value, { tab: 'merchandising', store: channelId.value, ...(feature && { feature }), return: route.fullPath })

  const has = (key: MerchFeature): boolean => includes(plan.value, key)

  /** Why a feature is locked, under its name: "Available from the Build package. The free trial doesn’t include it." */
  function lockText(key: MerchFeature): string {
    const missing = plan.value === 'trial' ? 'The free trial doesn’t include it.' : `This store is on ${planName.value}.`
    return `Available from the ${MERCH_PLAN_NAMES[firstWith(key)]} package. ${missing}`
  }

  function limitFor(key: MerchLimit) {
    const max = limitOf(plan.value, key)
    const used = merch.madeOf(key, channelId.value)
    return { max, used, reached: max !== -1 && used >= max }
  }

  /** What stops an engine of the type, in words; '' when there is room for it. */
  function engineNote(type: EngineType, exceptId?: string): string {
    const room = merch.engineRoom(type, exceptId, channelId.value)
    if (room === 'locked') return `Available from the ${MERCH_PLAN_NAMES[firstWith(ENGINE_FEATURES[type])]} package`
    return room === 'full' ? limitSentence('engines') : ''
  }

  const sessions = computed(() => {
    const used = merch.sessionsUsed(channelId.value)
    return { used, allowed: MERCH_SESSIONS[plan.value], state: sessionState(plan.value, used) }
  })

  return { plan, planName, metered, plansFor, has, lockText, limitFor, engineNote, sessions }
}
