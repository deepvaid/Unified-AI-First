// What a campaign request already says — the occasion it is for and the goal that implies — and the
// copy a draft starts with. Pure — unit-tested under `node --test` (tests/davinci/campaignBrief.test.ts).
//
// The bug this replaces: "Draft a Black Friday email campaign for my VIP customers" was asked "what
// should this campaign achieve?", and the draft came out as "First campaign — Special offer" with the
// subject "A special offer, picked for you" — the occasion was dropped, and an established store was
// told it was writing its first campaign.

export type CampaignObjectiveKey = 'generic' | 'promotion' | 'announcement' | 'reconnect' | 'newsletter'

export interface CampaignRequest {
  /** The occasion or theme the request names ("Black Friday", "Summer Sale"), in title case. */
  topic: string | null
  /** The goal the request implies; null when it has to be asked. */
  objective: Exclude<CampaignObjectiveKey, 'generic'> | null
}

/** The wizard's own goal labels — the value an inferred objective is recorded as. */
export const OBJECTIVE_LABELS: Record<Exclude<CampaignObjectiveKey, 'generic'>, string> = {
  promotion: 'Promote an offer',
  announcement: 'Announce something',
  reconnect: 'Reconnect with customers',
  newsletter: 'Share a newsletter',
}

const OCCASIONS: Array<[RegExp, string]> = [
  [/\bblack friday\b/, 'Black Friday'],
  [/\bcyber monday\b/, 'Cyber Monday'],
  [/\bcyber week\b/, 'Cyber Week'],
  [/\bboxing day\b/, 'Boxing Day'],
  [/\b(?:christmas|xmas)\b/, 'Christmas'],
  [/\bnew year(?:'s|s)?\b/, 'New Year'],
  [/\bvalentine(?:'s|s)?(?: day)?\b/, 'Valentine’s Day'],
  [/\bmother(?:'s|s) day\b/, 'Mother’s Day'],
  [/\bfather(?:'s|s) day\b/, 'Father’s Day'],
  [/\beaster\b/, 'Easter'],
  [/\bhalloween\b/, 'Halloween'],
  [/\bthanksgiving\b/, 'Thanksgiving'],
  [/\bback[- ]to[- ]school\b/, 'Back to School'],
  [/\bend[- ]of[- ]season\b/, 'End of Season'],
  [/\b(?:holidays?|festive)\b/, 'Holiday'],
  [/\bsummer\b/, 'Summer'],
  [/\bspring\b/, 'Spring'],
  [/\b(?:fall|autumn)\b/, 'Fall'],
  [/\bwinter\b/, 'Winter'],
  [/\bflash\b/, 'Flash'],
  [/\bclearance\b/, 'Clearance'],
  [/\banniversary\b/, 'Anniversary'],
]
/** Occasions that are a sale by themselves — "Black Friday" needs no "Sale" after it. */
const SALE_BY_NAME = new Set(['Black Friday', 'Cyber Monday', 'Cyber Week', 'Boxing Day', 'Clearance'])

const PROMOTION = /\b(?:sales?|offers?|deals?|discounts?|promos?|promotions?|coupons?|vouchers?|black friday|cyber monday|cyber week|boxing day|clearance|flash)\b|\d+ ?(?:%|percent) off/
const ANNOUNCEMENT = /\b(?:announc\w*|launch\w*|introduc\w*|restock\w*|back in stock|new (?:arrivals?|collection|products?|range|line|store|feature))\b/
const RECONNECT = /\b(?:reconnect|win[- ]?back|lapsed|miss you|come back|re-?engage)\b/
const NEWSLETTER = /\b(?:newsletters?|digest|round-?up|(?:weekly|monthly) update)\b/

/** The occasion and goal a campaign request states up front. */
export function readCampaignRequest(text: string): CampaignRequest {
  const t = text.toLowerCase()
  const occasion = OCCASIONS.find(([pattern]) => pattern.test(t))?.[1] ?? null
  const isSale = /\bsales?\b/.test(t)
  const topic = occasion && isSale && !SALE_BY_NAME.has(occasion) ? `${occasion} Sale` : occasion

  const objective = PROMOTION.test(t) ? 'promotion'
    : ANNOUNCEMENT.test(t) ? 'announcement'
      : RECONNECT.test(t) ? 'reconnect'
        : NEWSLETTER.test(t) ? 'newsletter'
          : null
  return { topic, objective }
}

/** The goal a wizard answer names ("Promote an offer", or the merchant's own words). */
export function objectiveKey(text: string): CampaignObjectiveKey {
  const normalized = text.toLowerCase().trim()
  if (!normalized) return 'generic'
  // Newsletter first, and "new" as a whole word: "Share a newsletter" used to match "new" and become an announcement.
  if (/newsletter|update|digest/.test(normalized)) return 'newsletter'
  if (/announce|launch|\bnew\b/.test(normalized)) return 'announcement'
  if (/reconnect|win.?back|lapsed|miss/.test(normalized)) return 'reconnect'
  return 'promotion'
}

/** What else a request says, beyond the occasion, the goal and the audience. */
export interface CampaignDetails {
  /** The subject line it gives, word for word. */
  subject: string | null
  /** The discount it names: "20% off", "$10 off". */
  offer: string | null
  /** When it should go out, as written ("January 5 at 9am"): Da Vinci sets no date, so it says so. */
  sendTime: string | null
}

const SUBJECT_SAID = /\bsubject(?: line)?(?: (?:is|of|should be))?\s*:?\s*["“]([^"“”]+)["”]/i
const OFFER_SAID = /\b(\d{1,2}) ?(?:%|percent) off\b|[$€£] ?(\d[\d,]*(?:\.\d{2})?) off\b/i
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const NTH = '\\d{1,2}(?:st|nd|rd|th)?'
const DAY_PART = '(?: (?:morning|afternoon|evening|night))?'
const SEND_DAY = `(?:${MONTH}\\.? ${NTH}|${NTH} (?:of )?${MONTH}|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|(?:(?:next|this) )?(?<!\\b(?:black|good|cyber) )(?:mon|tues|wednes|thurs|fri|satur|sun)day${DAY_PART}|tomorrow${DAY_PART}|tonight|next (?:week|month))`
const SEND_HOUR = '(?:\\d{1,2}(?::\\d{2})? ?(?:am|pm)\\b|\\d{1,2}:\\d{2}|noon|midnight)'
const SEND_TIME = new RegExp(`\\b(?:${SEND_DAY}\\b(?:,? (?:at )?${SEND_HOUR})?|${SEND_HOUR}(?: (?:on )?${SEND_DAY}\\b)?)`, 'i')

export function readCampaignDetails(text: string): CampaignDetails {
  const subject = SUBJECT_SAID.exec(text)?.[1]?.trim() || null
  const rest = subject ? text.replace(SUBJECT_SAID, ' ') : text
  const offer = OFFER_SAID.exec(rest)
  return {
    subject,
    offer: offer ? (offer[1] ? `${offer[1]}% off` : offer[0].replace(/\s+(?=\d)/, '')) : null,
    sendTime: SEND_TIME.exec(rest)?.[0].trim() ?? null,
  }
}

/** A text message, not an email: a campaign Da Vinci has no brief for. */
export const isTextCampaign = (text: string): boolean => /\b(?:sms|mms|text messages?|text campaigns?|texts|whats ?app|push notifications?)\b/i.test(text) && !/\be-?mails?\b/i.test(text)

export interface CampaignCopy {
  name: string
  subject: string
  preheader: string
}

const BASE_COPY: Record<CampaignObjectiveKey, CampaignCopy> = {
  generic: {
    name: 'New campaign',
    subject: 'An update for you',
    preheader: 'Draft created with Da Vinci — you control content, timing, and send.',
  },
  promotion: {
    name: 'Special offer',
    subject: 'A special offer, picked for you',
    preheader: 'A timely offer for our subscribers.',
  },
  announcement: {
    name: 'New announcement',
    subject: 'Something new is here',
    preheader: 'Be among the first to see what is new.',
  },
  reconnect: {
    name: 'We miss you',
    subject: 'It’s been a while — here’s what’s new',
    preheader: 'A personal reason to come back and take another look.',
  },
  newsletter: {
    name: 'Newsletter',
    subject: 'Your latest update',
    preheader: 'News, ideas, and updates selected for you.',
  },
}

/**
 * The name, subject and preheader a draft starts with. A named occasion leads all three; `first` keeps
 * the "First campaign" framing for an account that has never sent one (guided onboarding). A subject
 * line the request gave is used as it is, and a discount it named is in the subject.
 */
export function campaignCopy(objective: CampaignObjectiveKey, topic: string | null, first: boolean, details: Partial<CampaignDetails> = {}): CampaignCopy {
  const copy = baseCopy(objective, topic, first)
  const { subject, offer } = details
  if (subject) return { ...copy, subject }
  return offer && objective === 'promotion' ? { ...copy, subject: topic ? `${topic}: ${offer}, picked for you` : `${offer}, picked for you` } : copy
}

function baseCopy(objective: CampaignObjectiveKey, topic: string | null, first: boolean): CampaignCopy {
  const base = BASE_COPY[objective]
  if (topic) {
    switch (objective) {
      case 'promotion':
        return { name: `${topic} — Special offer`, subject: `${topic}: an offer picked for you`, preheader: `Our ${topic} offer is live — see what’s inside.` }
      case 'announcement':
        return { name: `${topic} — Announcement`, subject: `${topic} is here`, preheader: base.preheader }
      case 'reconnect':
        return { name: `${topic} — We miss you`, subject: `It’s been a while — come back for ${topic}`, preheader: base.preheader }
      case 'newsletter':
        return { name: `${topic} — Newsletter`, subject: `${topic}: your latest update`, preheader: base.preheader }
      default:
        return { name: `${topic} campaign`, subject: topic, preheader: base.preheader }
    }
  }
  if (!first) return base
  return objective === 'generic'
    ? { name: 'First campaign', subject: 'Your first campaign', preheader: base.preheader }
    : { ...base, name: `First campaign — ${base.name}` }
}
