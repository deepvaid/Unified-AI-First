// Which sales channel a revenue question is about ("my Amazon sales", "in store", "without eBay"). Pure —
// unit-tested under `node --test` (tests/davinci/revenueSource.test.ts). Every question used to be answered
// with the whole shop's revenue, whatever channel it named.

export interface RevenueSource {
  /** The orders counted, by their sales channel's name; null for all of them. */
  counts: ((salesChannel: string) => boolean) | null
  /** "from Amazon", "in store", "without Amazon": as the answer says it. */
  phrase: string
  /** Where the money came from by another measure ("email", "Google"): the orders' channel does not say. */
  elsewhere?: string
  /** Two channels or more, set side by side ("compare Amazon and eBay"): each is told on its own. */
  each?: { phrase: string; counts: (salesChannel: string) => boolean }[]
}

/** The channels orders are taken in, with the words people use for them. */
const CHANNELS: { name: string; phrase: string; words: RegExp }[] = [
  { name: 'Amazon', phrase: 'from Amazon', words: /\bamazon\b/ },
  { name: 'eBay', phrase: 'from eBay', words: /\be-?bay\b/ },
  { name: 'Instagram Shop', phrase: 'from the Instagram Shop', words: /\b(?:instagram|insta)\b/ },
  { name: 'POS', phrase: 'in store', words: /\b(?:in[- ]stores?|in person|in the (?:store|shop)|(?:in|at|from) (?:(?:the|our|my|your) )?(?:stores|shops)|the stores|our stores|(?<!online |web |my |our |total |all |overall )store sales|pos|registers?|(?:the|our|my) tills?|retail|(?:physical|brick[- ]and[- ]mortar) (?:store|shop)s?|offline)\b/ },
  { name: 'Online Store', phrase: 'from the online store', words: /\b(?:online(?: (?:store|shop))?|web(?:site| ?store| ?shop)?)\b/ },
]
/** Places to sell that the shop may ask about and has no orders from. */
const OTHER_CHANNELS = /\b(walmart|tiktok(?: shop)?|temu|etsy|facebook(?: shop)?)\b/
/** What brought the shopper, which is the Sales Summary's measure and not the order's sales channel. */
const BROUGHT_BY = /\b(?:from|through|via|by|came from|out of) (?:our |my |the )?(e-?mails?|sms|texts?|google|organic(?: search)?|paid (?:search|social)|ads|social(?: media)?|referrals?|affiliates?)\b/

/** Every word that names a sales channel: what is left of a question beside them is something else (figureScope.ts). */
export const SALES_CHANNEL_WORDS = new RegExp([...CHANNELS.map(({ words }) => words.source), OTHER_CHANNELS.source, '\\bmarket ?places?\\b'].join('|'))
const COMPARES = /\b(?:compared?|comparing|vs\.?|versus|against|or|than|difference between)\b/

const NOT = /\b(?:without|excluding|except(?: for)?|apart from|other than|not counting|not including|outside(?: of)?|besides|non|minus)\b/

const named = (text: string): string => text.replace(/\b(?:tiktok|walmart|temu|etsy|facebook|shop)\b/g, (word) => (word === 'tiktok' ? 'TikTok' : word[0]!.toUpperCase() + word.slice(1)))

export function revenueSource(text: string): RevenueSource {
  // The marketplaces the shop sells on.
  const t = text.toLowerCase().replace(/\s+/g, ' ').replace(/\b(?:the |our )?market ?places?\b/g, 'amazon and ebay')
  const brought = BROUGHT_BY.exec(t)?.[1]
  if (brought) return { counts: null, phrase: '', elsewhere: brought }

  const not = NOT.exec(t)?.index ?? Infinity
  const found = CHANNELS.map((channel) => ({ ...channel, at: t.search(channel.words) })).filter(({ at }) => at >= 0)
  const wanted = found.filter(({ at }) => at < not)
  const left = found.filter(({ at }) => at > not)
  const other = OTHER_CHANNELS.exec(t)?.[1]
  if (!wanted.length && !left.length) {
    return other ? { counts: (channel) => channel.toLowerCase().startsWith(other.split(' ')[0]!), phrase: `from ${named(other)}` } : { counts: null, phrase: '' }
  }
  const phrases = [wanted.map(({ phrase }) => phrase).join(' and '), left.length ? `without ${left.map(({ name }) => (name === 'POS' ? 'the stores' : name)).join(' and ')}` : '']
  return {
    counts: (channel) => (wanted.length ? wanted.some(({ name }) => name === channel) : true) && !left.some(({ name }) => name === channel),
    phrase: phrases.filter(Boolean).join(', '),
    ...(wanted.length > 1 && !left.length && COMPARES.test(t) ? { each: [...wanted].sort((a, b) => a.at - b.at).map(({ name, phrase }) => ({ phrase, counts: (channel: string) => channel === name })) } : {}),
  }
}
