// What a store lets its subscribers do themselves, on the account page and in the
// chat (Commerce › Subscriptions › Settings). Pure rules, like plans.ts and
// contracts.ts beside it: no Vue, no Pinia, no `@/` imports, so
// `npm run test:subscriptions` runs them.
//
// Cancelling is always offered: a store cannot switch it off (a plan's minimum
// orders can only delay it, contracts.ts). The defaults are what shoppers could do
// before these settings existed.

import { sentencesOf } from '../storefront/productPage.ts'
import { CANCEL_REASONS, allowedActions } from './contracts.ts'
import type { ContractAction, SubscriptionContract } from './contracts.ts'
import { cancelTermsText } from './plans.ts'
import type { SubscriptionPlan } from './plans.ts'

export interface SelfServiceSettings {
  /** The shopper can skip a delivery. */
  skip: boolean
  /** The shopper can pause. */
  pause: boolean
  /** The shopper can move to another of the product's plans (another delivery interval). */
  changeFrequency: boolean
  /** The shopper can change how many they get each delivery. */
  changeQuantity: boolean
  /**
   * How many days ahead of a charge the shopper must make a change to that delivery
   * (skip, pause, plan, quantity, address). 0: up to the charge day itself.
   */
  cutoffDays: number
  /** The most deliveries a shopper's pause lasts before it starts again by itself; null: until they resume it. */
  maxPauseDeliveries: number | null
  /** What a shopper picks from when they cancel. */
  cancelReasons: string[]
}

/** A store until it changes them: what shoppers could always do. */
export const DEFAULT_SELF_SERVICE: Readonly<SelfServiceSettings> = {
  skip: true,
  pause: true,
  changeFrequency: true,
  changeQuantity: true,
  cutoffDays: 0,
  maxPauseDeliveries: null,
  cancelReasons: [...CANCEL_REASONS],
}

/** A copy that shares nothing with the settings it came from. */
export function copySelfService(settings: Readonly<SelfServiceSettings>): SelfServiceSettings {
  return { ...settings, cancelReasons: [...settings.cancelReasons] }
}

const isWhole = (value: unknown, min: number, max: number): boolean => Number.isInteger(value) && (value as number) >= min && (value as number) <= max

/** Saved settings are only read back when they still look like settings. */
export function isSelfServiceSettings(value: unknown): value is SelfServiceSettings {
  const s = value as Partial<SelfServiceSettings> | null
  return !!s && typeof s === 'object'
    && typeof s.skip === 'boolean' && typeof s.pause === 'boolean' && typeof s.changeFrequency === 'boolean' && typeof s.changeQuantity === 'boolean'
    && isWhole(s.cutoffDays, 0, 30) && (s.maxPauseDeliveries === null || isWhole(s.maxPauseDeliveries, 1, 12))
    && Array.isArray(s.cancelReasons) && s.cancelReasons.length > 0 && s.cancelReasons.every((reason) => typeof reason === 'string' && reason.trim() !== '')
}

export type SelfServiceField = 'cutoffDays' | 'maxPauseDeliveries' | 'cancelReasons'

/** What stops the settings form from being saved, by field. Empty when it can be. Reasons are compared trimmed. */
export function selfServiceErrors(settings: SelfServiceSettings): Partial<Record<SelfServiceField, string>> {
  const errors: Partial<Record<SelfServiceField, string>> = {}
  if (!isWhole(settings.cutoffDays, 0, 30)) errors.cutoffDays = 'Enter a whole number of days from 0 to 30.'
  if (settings.maxPauseDeliveries !== null && !isWhole(settings.maxPauseDeliveries, 1, 12)) errors.maxPauseDeliveries = 'Enter a whole number from 1 to 12, or leave it empty.'
  const reasons = settings.cancelReasons.map((reason) => reason.trim().toLowerCase())
  if (!reasons.length) errors.cancelReasons = 'Keep at least one reason.'
  else if (reasons.some((reason) => !reason)) errors.cancelReasons = 'Give every reason some words, or remove it.'
  else if (new Set(reasons).size < reasons.length) errors.cancelReasons = 'Each reason can be listed once.'
  return errors
}

/** Whole days from `today` to `date` ("YYYY-MM-DD"); negative when it has passed. */
function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(`${date.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today.slice(0, 10)}T00:00:00Z`)) / 86_400_000)
}

/** The actions that change the coming delivery, which close `cutoffDays` before it is charged. */
const BEFORE_CUTOFF: ContractAction[] = ['skip', 'pause', 'changePlan', 'quantity', 'address']

/**
 * Whether the coming delivery is inside the store's cutoff today, so the shopper can
 * no longer change it. A charge date that has passed is not: renewals are charged
 * by hand, so an overdue delivery is still the shopper's to change, as before.
 */
export function changesClosed(contract: Pick<SubscriptionContract, 'nextChargeOn'>, settings: Pick<SelfServiceSettings, 'cutoffDays'>, today: string): boolean {
  if (!contract.nextChargeOn) return false
  const days = daysUntil(contract.nextChargeOn, today)
  return days >= 0 && days < settings.cutoffDays
}

/**
 * What a store's shopper may do with their subscription today: what its status
 * lets a shopper do (allowedActions), less what the store switched off, less the
 * changes to the coming delivery once its cutoff has passed.
 */
export function shopperActions(contract: SubscriptionContract, settings: Readonly<SelfServiceSettings>, today: string): ContractAction[] {
  const off = new Set<ContractAction>([
    ...(settings.skip ? [] : ['skip' as const]),
    ...(settings.pause ? [] : ['pause' as const]),
    ...(settings.changeFrequency ? [] : ['changePlan' as const]),
    ...(settings.changeQuantity ? [] : ['quantity' as const]),
  ])
  const closed = changesClosed(contract, settings, today)
  return allowedActions(contract, 'customer').filter((action) => !off.has(action) && !(closed && BEFORE_CUTOFF.includes(action)))
}

/** A sentence that is a promise and nothing else: "Skip or pause anytime.", "Pause, skip or cancel any time." */
const PROMISE = /^((?:skip|pause|cancel)(?:(?:, or |, | or )(?:skip|pause|cancel))*) (any ?time)([.!]?)$/i

/**
 * A store's own words about its subscriptions, without the skip or the pause it has
 * switched off: "Skip or pause anytime." becomes "Skip anytime." where pausing is off.
 * A longer sentence that offers one is left out. Everything else reads as written.
 */
export function keptPromises(text: string, can: Pick<SelfServiceSettings, 'skip' | 'pause'>): string {
  const broken = (words: string): boolean => (!can.skip && /\bskip/i.test(words)) || (!can.pause && /\bpaus/i.test(words))
  if (!broken(text)) return text
  return sentencesOf(text).flatMap((sentence) => {
    if (!broken(sentence)) return [sentence]
    const [, verbs = '', when, end] = PROMISE.exec(sentence) ?? []
    const left = (verbs.toLowerCase().match(/skip|pause|cancel/g) ?? []).filter((verb) => !broken(verb)).join(' or ')
    return left ? [`${left.charAt(0).toUpperCase()}${left.slice(1)} ${when}${end}`] : []
  }).join(' ')
}

/**
 * A product page's "How subscriptions work", in the store's own words as keptPromises
 * keeps them. When any had to go, when a shopper can skip, pause or cancel follows
 * from the product's plans (cancelTermsText), so what was still true is said.
 */
export function keptTerms(paragraphs: string[], plans: Pick<SubscriptionPlan, 'status' | 'name' | 'minOrders'>[], can: Pick<SelfServiceSettings, 'skip' | 'pause'>): string[] {
  const kept = paragraphs.map((paragraph) => keptPromises(paragraph, can))
  if (kept.every((paragraph, i) => paragraph === paragraphs[i])) return paragraphs
  return [...kept, cancelTermsText(plans, can)].filter(Boolean)
}

/** What a subscriber does from their account page, in a line: "Skip, pause or change it from your account". */
export function manageText(can: Pick<SelfServiceSettings, 'skip' | 'pause'>): string {
  const verbs = [...(can.skip ? ['skip'] : []), ...(can.pause ? ['pause'] : [])]
  const text = verbs.length ? `${verbs.join(', ')} or change it` : 'change it'
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} from your account`
}
