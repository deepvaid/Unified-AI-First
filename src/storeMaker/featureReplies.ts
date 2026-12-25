// What Da Vinci says about bookings, subscriptions and business accounts, and the answers it offers. Pure.

import { bookTitle, lengthText, seatsText, weekText, type BookingSetup } from '../bookings/setup.ts'
import { withArticle, listed, priceText, type CatalogItem, type Currency } from './catalog.ts'
import { missing, type Adding, type Every, type Feature, type FeatureQuestion, type StoreFeatures, type SubscribeSetup, type TradeSetup } from './features.ts'
import type { Answer } from './conversation.ts'

/** What each is called when Da Vinci speaks of it. */
export const FEATURE_NAMES: Readonly<Record<Feature, string>> = { booking: 'bookings', subscribe: 'subscribe and save', trade: 'business accounts' }
export const WHICH_FEATURE = 'I can build three things into the store: a page where people book a time with you, subscribe and save for things they buy again and again, or accounts for businesses that buy from you. Which one?'

const START: Readonly<Record<Feature, string>> = {
  booking: 'Yes, I’ll make a page for that.',
  subscribe: 'Yes, shoppers can have a delivery again and again.',
  trade: 'Yes, businesses can ask for an account, and you approve each one.',
}

/** The next thing to ask. `first`: the reply to the request itself. */
export function askFeature(adding: Adding, first = false): string {
  const { feature, said } = adding
  const question = missing(adding)
  const hello = first && feature ? `${START[feature]} ` : ''
  switch (question) {
    case 'which': return WHICH_FEATURE
    case 'what': return `${hello}What would people book? “A class” or “a visit” is enough.`
    case 'week': return `${hello}When can people come? Days and times, like “Tuesdays at 6 and 8”.`
    case 'times': return `${hello}At what time on those days?`
    case 'days': return `${hello}And on which days?`
    case 'seats': return `${hello}How many people fit at one time?`
    case 'price': return `${hello}What does ${withArticle(said.what!)} cost for one person?`
    case 'discount': return feature === 'trade' ? `${hello}How much less than your shop price do they pay?` : `${hello}How much do they save on each one?`
    case null: return ''
  }
}

/** Asked again when the answer did not hold one. */
export const FEATURE_AGAIN: Readonly<Record<FeatureQuestion, string>> = {
  which: 'Which one shall I build: bookings, subscribe and save, or business accounts?',
  what: 'In a word or two: “a class”, say, or “a fitting”.',
  week: 'I need the days and the times: “Saturdays at 10 and 2”, or “weekdays from 9 to 5”.',
  days: 'Which days of the week? “Saturdays”, say, or “weekdays”.',
  times: 'At what time? “10 and 2”, say, or “from 9 to 5”.',
  seats: 'Just the number of people will do.',
  price: 'Just the price for one person, or “it’s free”.',
  discount: 'A percentage will do, or “no discount”.',
}

const say = (text: string, icon?: string): Answer => ({ label: text, text, ...(icon && { icon }) })

/** The buttons under a question about a feature. Days, places and prices are the merchant's own: only the rehearsed shop has them at hand. */
export function featureAnswers(adding: Adding, sample: boolean): Answer[] {
  const { feature } = adding
  switch (missing(adding)) {
    case 'which': return [say('Let people book', 'calendar-check'), say('Subscribe and save', 'repeat'), say('Business accounts', 'briefcase-business')]
    case 'what': return [say('A class'), say('A visit'), say('An appointment')]
    case 'week': return [...(sample ? [say('Saturdays at 10 and 2')] : []), say('Weekdays from 9 to 5'), say('Saturdays from 10 to 4')]
    case 'days': return [say('Saturdays'), say('Weekdays'), say('Every day')]
    case 'seats': return [...(sample ? [say('8 people')] : []), say('One at a time'), say('Up to 6')]
    case 'price': return [...(sample ? [say('$45 each')] : []), say('It’s free')]
    case 'discount': return feature === 'trade' ? [say('20% less'), say('30% less'), say('No discount')] : [say('10%'), say('15%'), say('No discount')]
    default: return []
  }
}

// ── What it is now ───────────────────────────────────────────────────────────

/** "Saturdays at 10 AM and 2 PM, up to 8 people, $45 each". */
export function bookingFacts(setup: BookingSetup, currency: Currency): string {
  const parts = [seatsText(setup.seats), setup.price === null ? 'free' : `${priceText(setup.price, currency)}${setup.seats === 1 ? '' : ' each'}`, ...(setup.minutes ? [lengthText(setup.minutes)] : [])]
  return `${weekText(setup.week)}, ${parts.join(', ')}${setup.open ? '' : ' (closed for now)'}`
}

const oneOf = ({ count, unit }: Every, short = false): string => (count === 1 ? unit : `${count} ${short && count === 1 ? unit : `${unit}s`}`)
/** "every month, 2 months or 3 months". */
export const everyText = (every: readonly Every[]): string => `every ${every.length > 1 ? `${every.slice(0, -1).map((each) => oneOf(each)).join(', ')} or ${oneOf(every[every.length - 1]!)}` : oneOf(every[0]!)}`

const waresOf = (setup: SubscribeSetup, catalog: readonly CatalogItem[]): string => {
  const wares = catalog.filter((item) => !item.parts && item.price !== null)
  const named = setup.itemIds ? wares.filter((item) => setup.itemIds!.includes(item.id)) : wares
  return setup.itemIds || named.length < 4 ? listed(named.map((item) => `the ${item.name.toLowerCase()}`)) : 'everything you sell'
}
export const subscribeFacts = (setup: SubscribeSetup, catalog: readonly CatalogItem[]): string =>
  `${waresOf(setup, catalog)}, ${everyText(setup.every)}${setup.discount ? `, ${setup.discount}% off` : ''}`.replace(/^./, (first) => first.toUpperCase())

export const tradeFacts = (setup: TradeSetup, currency: Currency): string =>
  [setup.discount ? `${setup.discount}% off your prices` : 'Your usual prices', ...(setup.minOrder ? [`orders from ${priceText(setup.minOrder, currency)}`] : []), ...(setup.approvedOnly ? ['only approved businesses see prices'] : [])].join(', ')

/** What the store can do beyond selling, a line for each: for the brief beside the conversation. */
export function featureLines(features: StoreFeatures, catalog: readonly CatalogItem[], currency: Currency): { feature: Feature; label: string; value: string }[] {
  return [
    ...(features.booking ? [{ feature: 'booking' as const, label: 'Bookings', value: bookingFacts(features.booking, currency) }] : []),
    ...(features.subscribe ? [{ feature: 'subscribe' as const, label: 'Subscriptions', value: subscribeFacts(features.subscribe, catalog) }] : []),
    ...(features.trade ? [{ feature: 'trade' as const, label: 'Businesses', value: tradeFacts(features.trade, currency) }] : []),
  ]
}

// ── What was done ────────────────────────────────────────────────────────────

/** Said when a feature is in the store. */
export function featureAdded(feature: Feature, features: StoreFeatures, catalog: readonly CatalogItem[], currency: Currency): string {
  if (feature === 'booking') {
    const setup = features.booking!
    return `People can ${bookTitle(setup.what).toLowerCase()} now: ${bookingFacts(setup, currency).replace(/^Every/, 'every')}. “${bookTitle(setup.what)}” is in the menu and on the home page.${setup.price === null ? '' : ' They pay when they come, not online.'}`
  }
  if (feature === 'subscribe') {
    const setup = features.subscribe!
    return `Shoppers can subscribe to ${waresOf(setup, catalog)} now${setup.discount ? ` and save ${setup.discount}%` : ''}. They choose a delivery ${everyText(setup.every)}, and can stop on their account page.`
  }
  const setup = features.trade!
  return `Businesses can apply for an account now. Once you approve one, it ${setup.discount ? `pays ${setup.discount}% less` : 'pays your usual prices'}${setup.minOrder ? `, on orders from ${priceText(setup.minOrder, currency)}` : ''}.${setup.approvedOnly ? ' Everyone else sees no prices.' : ''} The applications come to B2B, under Commerce.`
}

/** Said when a feature that is there was changed. */
export function featureChanged(feature: Feature, before: StoreFeatures, features: StoreFeatures, catalog: readonly CatalogItem[], currency: Currency): string {
  if (feature === 'subscribe') return `Subscriptions are now: ${subscribeFacts(features.subscribe!, catalog).replace(/^T/, 't')}.`
  if (feature === 'trade') return `Business accounts are now: ${tradeFacts(features.trade!, currency).replace(/^Your/, 'your')}.`
  const [was, is] = [before.booking!, features.booking!]
  const said = [
    ...(was.open !== is.open ? [is.open ? 'People can book again.' : 'Nobody can book for now: the page says so, and what was booked stands.'] : []),
    ...(was.what !== is.what ? [`People ${bookTitle(is.what).toLowerCase()} now.`] : []),
    ...(JSON.stringify(was.week) !== JSON.stringify(is.week) ? [`People can come ${weekText(is.week).replace(/^Every/, 'every')} now.`] : []),
    ...(was.seats !== is.seats ? [`There is room for ${seatsText(is.seats)} now.`] : []),
    ...(was.price !== is.price ? [is.price === null ? 'It’s free now.' : `It costs ${priceText(is.price, currency)}${is.seats === 1 ? '' : ' each'} now.`] : []),
    ...(was.minutes !== is.minutes && is.minutes ? [`The page says it takes ${lengthText(is.minutes)}.`] : []),
    ...(was.about !== is.about ? ['The page says more about it now.'] : []),
    ...(was.phone !== is.phone ? [is.phone === 'required' ? 'People have to leave a phone number now.' : is.phone === 'off' ? 'The form doesn’t ask for a phone number now.' : 'The form asks for a phone number now; it can be left empty.'] : []),
    ...(was.question !== is.question ? [is.question ? `The form asks “${is.question}” now.` : 'The extra question is gone.'] : []),
  ]
  return said.join(' ')
}

export const FEATURE_OFF: Readonly<Record<Feature, string>> = {
  booking: 'Nobody can book from the store now. The bookings you have stay under Bookings on the store’s page.',
  subscribe: 'Nobody can start a subscription now. The ones shoppers have go on until they or you stop them.',
  trade: 'The store takes no new business accounts now, and the prices for businesses are off.',
}
export const notOn = (feature: Feature): string => `The store has no ${feature === 'subscribe' ? 'subscriptions' : FEATURE_NAMES[feature]}, so there is nothing to take out.`
export const onAlready = (feature: Feature, facts: string): string => `${feature === 'subscribe' ? 'Subscriptions' : feature === 'trade' ? 'Business accounts' : 'Bookings'} are on already: ${facts.replace(/^./, (first) => first.toLowerCase()).replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)day/gi, (day) => day.charAt(0).toUpperCase() + day.slice(1))}. Tell me what to change.`
export const NO_TIMES_LEFT = 'That would leave no time to book. Tell me the new days and times, or say “take out the bookings”.'
export const OTHER_MONEY = 'The store’s prices are in another currency. What is it in that?'
export const WHO_BOOKED = 'You find everyone who booked, and can cancel a booking, under Bookings on the store’s page.'
export const NOT_THEN = 'Then not. The store stays as it is.'
