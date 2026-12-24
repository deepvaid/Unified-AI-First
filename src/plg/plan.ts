/**
 * What an account's plan state means: which clouds it opens, how each one is billed, and what a cart
 * changes. Pure (types only from the store), so node:test runs it (tests/plg/planApp.test.ts).
 */
import type { BillingCycle, PlanTier, PlgAccountState, PlgCloud } from '../stores/usePlg.ts'
import { CLOUD_NAMES } from '../router/access.ts'

/** The clouds a free trial opens. Retail Cloud has none. */
export const TRIAL_CLOUDS: readonly PlgCloud[] = ['marketing', 'commerce', 'service']

const CLOUDS: readonly PlgCloud[] = ['marketing', 'commerce', 'retail', 'service']
const DAY_MS = 86_400_000

/** How one cloud is billed. Clouds bought on different days have different terms. */
export interface PlanTerm {
  cycle: BillingCycle
  startedAt: string
  renewsAt?: string
}

/** A cloud's own term; a state saved before clouds had their own has one for the account. */
export function termOf(state: PlgAccountState, cloud: PlgCloud): PlanTerm {
  return state.terms?.[cloud] ?? { cycle: state.cycle, startedAt: state.startedAt, renewsAt: state.renewsAt }
}

export const paidClouds = (state: PlgAccountState): PlgCloud[] => CLOUDS.filter((cloud) => state.tiers[cloud])

export const trialOver = (state: PlgAccountState, now = Date.now()): boolean =>
  state.status === 'trial_expired' || new Date(state.trialEndsAt).getTime() <= now

/** The trial's clouds that are not paid for, while the trial of an account someone signed up for runs. */
export const cloudsOnTrial = (state: PlgAccountState, signedUp: boolean, now = Date.now()): PlgCloud[] =>
  signedUp && !trialOver(state, now) ? TRIAL_CLOUDS.filter((cloud) => !state.tiers[cloud]) : []

/**
 * The clouds a plan opens: the ones paid for, and the trial's until it ends, also when one was bought
 * early. Null leaves the account as it is: a demo account shown as a trial (`?plg=trial-d3`) is a view of
 * the trial, not an account on one.
 */
export function cloudsHeld(state: PlgAccountState, signedUp: boolean): readonly PlgCloud[] | null {
  if (state.mode !== 'paid' && !signedUp) return null
  return [...paidClouds(state), ...cloudsOnTrial(state, signedUp)]
}

/** Every cloud's term after buying some of them: the bought ones start today, the others keep theirs. */
export function termsAfterPurchase(state: PlgAccountState, bought: PlgCloud[], cycle: BillingCycle, now = Date.now()): Partial<Record<PlgCloud, PlanTerm>> {
  const terms: Partial<Record<PlgCloud, PlanTerm>> = {}
  for (const cloud of paidClouds(state)) terms[cloud] = termOf(state, cloud)
  for (const cloud of bought) {
    terms[cloud] = {
      cycle,
      startedAt: new Date(now).toISOString(),
      renewsAt: new Date(now + (cycle === 'annual' ? 365 : 30) * DAY_MS).toISOString(),
    }
  }
  return terms
}

/** The days the clouds renew, or end once cancelled, first to last. */
export function renewals(state: PlgAccountState): string[] {
  return paidClouds(state).map((cloud) => termOf(state, cloud).renewsAt).filter((iso) => iso !== undefined).sort()
}

/** Takes off the clouds of a cancelled plan whose paid period is over. */
export function endCancelled(state: PlgAccountState, now = Date.now()): void {
  if (state.status !== 'cancelled_pending' || state.mode !== 'paid') return
  for (const cloud of paidClouds(state)) {
    const end = termOf(state, cloud).renewsAt ?? state.cancelAt
    if (end && new Date(end).getTime() <= now) delete state.tiers[cloud]
  }
  if (!paidClouds(state).length) state.addOns = []
}

/** The same tier can be bought again only to move it from monthly to annual. */
export function canBuy(state: PlgAccountState, cloud: PlgCloud, tier: PlanTier, cycle: BillingCycle): boolean {
  if (state.mode !== 'paid' || state.tiers[cloud] !== tier) return true
  return cycle === 'annual' && termOf(state, cloud).cycle === 'monthly'
}

const tierName = (tier: PlanTier): string => tier[0]!.toUpperCase() + tier.slice(1)
const billed = (cycle: BillingCycle): string => (cycle === 'annual' ? 'billed annually' : 'billed monthly')
/** "Commerce Cloud and Service Cloud". */
export const listed = (names: string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? ''))

/** What a cart changes for a paying customer, and what it leaves alone. Nothing for a new one. */
export function cartNotes(state: PlgAccountState, cart: Partial<Record<PlgCloud, PlanTier>>, cycle: BillingCycle): string[] {
  if (state.mode !== 'paid') return []
  const notes: string[] = []
  for (const cloud of paidClouds(state)) {
    const from = state.tiers[cloud]!
    const to = cart[cloud]
    if (!to) continue
    const was = termOf(state, cloud).cycle
    if (from !== to) notes.push(`${CLOUD_NAMES[cloud]} moves from ${tierName(from)}, ${billed(was)}, to ${tierName(to)}, ${billed(cycle)}.`)
    else if (was !== cycle) notes.push(`${CLOUD_NAMES[cloud]} ${tierName(to)} moves from ${was} to ${cycle} billing.`)
  }
  const rest = paidClouds(state).filter((cloud) => !cart[cloud]).map((cloud) => CLOUD_NAMES[cloud])
  if (rest.length && Object.keys(cart).length) {
    notes.push(rest.length > 1 ? `${listed(rest)} stay as they are and are not charged today.` : `${rest[0]} stays as it is and is not charged today.`)
  }
  return notes
}
