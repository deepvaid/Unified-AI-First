import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import { listed, type JobTools } from '@/composables/useDaVinciGoods'
import { audienceMeant, audiencesNamed } from '@/davinci/campaignTurn'
import type { Audience, JobAct, JobCardProps } from '@/davinci/jobs/card'
import { peopleSaid, type PeopleAsk } from '@/davinci/jobs/people'
import { answerSegmentRequest } from '@/davinci/segmentRequest'
import { isoDate } from '@/segments/describedDates'
import { printOf, useAudienceMembers } from '@/composables/useAudienceMembers'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContactsStore } from '@/stores/useContacts'
import { useCopilotStore, type IntentCardsProps } from '@/stores/useCopilot'
import { useDaVinciOnboardingStore } from '@/stores/useDaVinciOnboarding'
import { contactCsvColumns } from '@/utils/contactCsv'
import { downloadCsv } from '@/utils/exportCsv'

// "Tag my VIPs as Holiday 2026", "export my lapsed buyers": whom that is, looked up in the account — a list or a segment by its
// name, the people of the answer before, a description such as "everyone who spent over $1,000", or one person — and the
// card that says how many they are. Tags can be taken back; an export is a file on the merchant's own computer.

const SHOWN = 4
const count = (n: number) => n.toLocaleString('en-US')
const contactsIn = (n: number) => `${count(n)} ${n === 1 ? 'contact' : 'contacts'}`
const quoted = (name: string) => `“${name}”`
const wordsIn = (text: string): string[] => text.toLowerCase().split(/[^a-z0-9%à-ÿ]+/).filter(Boolean)
const chip = (label: string, value: string, icon: string) => ({ label, value, icon })
/** "loyalty member" is the tag Loyalty_Member. */
const sameTag = (a: string, b: string) => a.toLowerCase().replace(/[\s_-]+/g, '') === b.toLowerCase().replace(/[\s_-]+/g, '')
const fileOf = (name: string) => `${name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[$€£]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'contacts'}`.replace(/(?<!contacts)$/, '-contacts')

const EVERYONE = /^(?:everyone|everybody|(?:all|every)(?: of)?(?: my| our| the)? ?(?:contacts?|people)?|(?:(?:my|our|the)(?: whole| entire| full)? )?(?:contacts|contact list|people|database)|(?:my|our|the)(?: whole| entire| full)? list)$/i
const BUYERS = /^(?:(?:all|every)(?: of)?(?: my| our| the)? ?|(?:my|our|the) )?(?:customers?|buyers?|shoppers?|clients?|customer list)$/i
const BY_STATUS: Array<[RegExp, 'Subscribed' | 'Unsubscribed' | 'Bounced' | 'Spam', string]> = [
  [/^(?:(?:all|every)(?: of)?(?: my| our| the)? ?|(?:my|our|the) )?(?:(?:e-?mail )?subscribers?|(?:e-?mail|mailing) list|(?:subscribed|opted[- ]in) (?:contacts|people|customers))$/i, 'Subscribed', 'Subscribed contacts'],
  [/^(?:(?:all|every)(?: of)?(?: my| our| the)? ?|(?:my|our|the) )?(?:unsubscribed (?:contacts|people|customers)|(?:people|contacts|everyone|customers) who (?:have )?unsubscribed|unsubscribes)$/i, 'Unsubscribed', 'Unsubscribed contacts'],
  [/^(?:(?:all|every)(?: of)?(?: my| our| the)? ?|(?:my|our|the) )?(?:bounced (?:contacts|e-?mails?|addresses|people)|(?:people|contacts) who bounced)$/i, 'Bounced', 'Bounced contacts'],
]

const THOSE = "(?:(?:(?:all|every|only)(?: of)?(?: my| our| the)? ?|(?:my|our|the) )?(?:everyone|everybody|anyone|those|contacts?|customers?|people|subscribers?|buyers?|ones)?)"
/** "Everyone tagged VIP", "contacts with the tag Newsletter", "people who have the VIP tag". */
const TAGGED = [
  new RegExp(`^${THOSE} ?(?:(?:who|that)(?: are| is|'s|'re)? )?(?:tagged|labell?ed)(?: (?:as|with))?(?: the tag)? (.+)$`, 'i'),
  new RegExp(`^${THOSE} ?(?:with|having|(?:who|that) (?:has|have|got|carry))(?: got)?(?: the| a| my| our)? (?:tag|label)(?: called)? (.+)$`, 'i'),
  new RegExp(`^${THOSE} ?(?:with|having|(?:who|that) (?:has|have|got|carry))(?: got)?(?: the| a| my| our)? (.+?) (?:tag|label)$`, 'i'),
]
/** "The ones who already have VIP": a tag, when there is one called that. */
const HAS = new RegExp(`^${THOSE} ?(?:who|that) (?:already )?(?:has|have)(?: got)? (?:the )?(.+)$`, 'i')
/** Nobody in particular: what stands beside it says who. */
const ANYBODY = new RegExp(`^${THOSE}$`, 'i')
/** A word for people: each part of "my VIPs, lapsed customers and new signups" has one. */
const GROUP = /\b(?:customers?|contacts?|subscribers?|buyers?|shoppers?|people|everyone|everybody|vips?|members?|leads?|sign-?ups?|clients?|segment|list)\b/i
/** "Customers on my VIP list", "people in the Lapsed 90 Days segment". */
const ON_LIST = new RegExp(`^${THOSE} ?(?:(?:who|that) (?:are |is )?)?(?:on|in|from|of) (?:my |the |our )?(.+?) (list|segment)$`, 'i')
/** Fewer of a group: "VIPs who spent over $1,000", "lapsed customers in Texas". */
const NARROWED = /^(.+?)\s+((?:who|that|whose|with|without|in|from|on|tagged|labell?ed|near|over|under)\b.+)$/i
const LEFT_OUT = /^(.+?)[ ,]+(?:but not|except(?: for)?|excluding|apart from|other than|minus|but|without|not)\s+(.+)$/i
/** Whose tag is taken off: "everyone who has it". */
const WHO_HAS_IT = new RegExp(`^${THOSE} ?(?:(?:who|that) (?:has|have|got)(?: got)?|with) (?:it|that|this|the tag|that tag|this tag)$`, 'i')

/** `several` fit: which one is asked. */
export type Found = { who: Audience; note?: string } | { several: Audience[] } | { none: string }

export function useDaVinciContacts({ records, may, say, show, waitFor, closeOlder }: JobTools) {
  const contacts = useContactsStore()
  const cdp = useCdpEntitiesStore()

  const { idsOf } = useAudienceMembers(records)

  type Named = { name: string; count: number; who: Audience }
  const audiences = (): Named[] => [
    ...cdp.lists.map(({ id, name, count: size }): Named => ({ name, count: size, who: { of: 'list', id, name } })),
    ...contacts.segments.map(({ id, name, count: size }): Named => ({ name, count: size, who: { of: 'segment', id, name } })),
  ]

  /** The people of the answer before: a segment just drafted or shown, or whom the last card was about. */
  function shownBefore(): Audience | null {
    const last = [...useCopilotStore().messages].reverse().find(({ role }) => role === 'assistant')
    for (const part of last?.componentData ?? []) {
      if (part.type === 'intentCards') {
        for (const card of (part.props as IntentCardsProps).cards ?? []) {
          if (card.type === 'segment') {
            const { name, savedSegmentId, model, estimatedSize } = card.props
            const saved = savedSegmentId === undefined ? undefined : contacts.segments.find(({ id }) => id === savedSegmentId)
            if (saved) return { of: 'segment', id: saved.id, name: saved.name }
            if (model) return { of: 'rules', model, estimate: estimatedSize, name }
          }
          if (card.type === 'job') {
            const act = card.props.button?.act
            if (act?.kind === 'tag-contacts' || act?.kind === 'export-contacts') return act.who
            const to = act?.kind === 'new-text' ? act.input.audience : act?.kind === 'pause-campaigns' && act.of[0]?.kind === 'email' ? useCampaignsStore().getCampaign(act.of[0].id)?.listName : undefined
            const named = to && audiences().find(({ name }) => name === to)
            if (named) return named.who
          }
        }
      }
      if (part.type === 'campaignOnboarding') {
        const chosen = useDaVinciOnboardingStore().activeSession?.brief.audience
        if (chosen) return { of: chosen.kind, id: chosen.id, name: chosen.name }
      }
    }
    return null
  }

  /** Everyone with that name or address. */
  function peopleCalled(said: string): Audience[] {
    const address = said.includes('@') ? said.toLowerCase().trim() : null
    const words = said.toLowerCase().split(/\s+/)
    if (!address && (words.length < 2 || words.length > 3)) return []
    return records.contacts.value.filter(({ firstName, lastName, email }) => (address ? email.toLowerCase() === address : `${firstName} ${lastName}`.toLowerCase() === words.join(' ')))
      .map(({ id, firstName, lastName, email }) => ({ of: 'person', id, name: `${`${firstName} ${lastName}`.trim() || email}, ${email}` }))
  }

  const nameOf = (who: Audience): string => (who.of === 'person' ? who.name.split(', ')[0]! : who.name)
  const mailOf = (who: Audience): string | undefined => (who.of === 'person' ? who.name.split(', ')[1] : undefined)
  const areNamed = (who: Audience): boolean => who.of === 'any' && who.all.every((each) => each.of === 'person')
  /** "Olivia Murphy (olivia@example.com)", "The 2 contacts called Olivia Murphy", "The 312 contacts in “VIP Members”". */
  const theseSaid = (who: Audience, n: number): string => (who.of === 'person' ? `${nameOf(who)}${mailOf(who) ? ` (${mailOf(who)})` : ''}` : areNamed(who) ? `The ${contactsIn(n)} called ${who.name}` : `The ${contactsIn(n)} in ${quoted(who.name)}`)

  /**
   * Whom a request names. Nothing beside the name is dropped: "VIPs who spent over $500" is not all of the VIPs, and what can't
   * be looked up is said. `kind`: it was called a list, or a segment. `toSend`: a send goes to a list or a segment there is, so
   * one with the same rules will do.
   */
  function lookUp(said: string, kind?: 'list' | 'segment', toSend = false): Found {
    const text = said.trim().replace(/\s+/g, ' ')
    const whole = kind ? `${text} ${kind}` : text
    const all = audiences()
    const isName = (name: string, words: string) => name.toLowerCase() === words.toLowerCase()
    const everybody: Audience = { of: 'all', name: 'All contacts' }

    // The people of the card above, by the name it gave them.
    const shown = shownBefore()
    if (shown && isName(shown.name, text)) return { who: shown }
    const exact = all.find(({ name }) => isName(name, whole)) ?? all.find(({ name, who }) => isName(name, text) && who.of === kind) ?? all.find(({ name }) => isName(name, text))
    if (exact) return { who: exact.who }
    if (EVERYONE.test(whole)) return { who: everybody }
    const tagged = TAGGED.map((pattern) => pattern.exec(text)?.[1]).find(Boolean)?.replace(/[“”"]/g, '')
    const has = tagged ? undefined : HAS.exec(text)?.[1]?.replace(/[“”"]/g, '')
    const tag = tagged ?? has ? tagCalled((tagged ?? has)!) : undefined
    if (tag) return { who: { of: 'tag', tag, name: `Tagged ${tag}` } }
    if (tagged) return { none: `No contact here has a tag called ${quoted(tagged)}.` }
    const [, on, noun] = ON_LIST.exec(text) ?? []
    if (on && noun) return lookUp(on, noun.toLowerCase() as 'list' | 'segment')
    const status = BY_STATUS.find(([pattern]) => pattern.test(whole))
    if (status) return { who: { of: status[1], name: status[2] } }
    if (BUYERS.test(whole)) return { who: { of: 'buyers', name: 'Everyone who has bought' }, note: 'Customers are the contacts who have ordered at least once.' }
    const people = peopleCalled(text)
    if (people.length) return people.length === 1 ? { who: people[0]! } : { several: people }

    // "The newsletter list", "my VIP segment": the one with these words in its name.
    if (kind) {
      const words = wordsIn(text).filter((word) => !/^(?:the|my|our)$/.test(word))
      const near = all.filter(({ name, who }) => who.of === kind && words.length && words.every((word) => wordsIn(name).some((own) => own.startsWith(word.replace(/s$/, '')))))
      if (near.length) return near.length === 1 ? { who: near[0]!.who } : { several: near.map(({ who }) => who) }
    }

    // "My VIPs and repeat buyers": both groups. "Customers who ordered twice and spent over $500" is one.
    const parts = text.split(/\s*,\s*(?:(?:and|or|plus)\s+)?|\s+(?:and|or|plus|&)\s+(?:also\s+)?/i).filter(Boolean)
    const called = parts.length > 1 ? parts.map((part) => peopleCalled(part).length) : []
    if (called.length && called.every((n) => n > 0) && called.some((n) => n > 1)) return { none: `${called.find((n) => n > 1)} contacts are called ${parts[called.findIndex((n) => n > 1)]}: ask me for one person at a time.` }
    if (parts.length > 1 && parts.every((part) => GROUP.test(part) || peopleCalled(part).length === 1 || all.some(({ name }) => isName(name, part)))) return together(parts.map((part) => lookUp(part)), 'any', 'and')
    // "Everyone except my VIPs". "Customers without an email" is a description.
    const [, from, not] = LEFT_OUT.exec(text) ?? []
    if (from && not) {
      const found = [lookUp(from), lookUp(not)]
      if (!/ without /i.test(text) || found.every((entry) => 'who' in entry)) return together(found, 'but', 'except')
    }
    // "VIPs who spent over $1,000": those of a group there is.
    const [, group, more] = NARROWED.exec(text) ?? []
    if (group && more && !ANYBODY.test(group)) {
      const base = lookUp(group)
      if ('who' in base && /^(?:segment|list|tag|any|both|but)$/.test(base.who.of)) {
        const rest = lookUp(`people ${more}`)
        return 'who' in rest ? { who: { of: 'both', all: [base.who, rest.who], name: `${base.who.name} ${more}` } } : rest
      }
    }

    // Only a name, and the small words around one.
    const [named] = audiencesNamed(text, all)
    const beside = (name: string) => text.toLowerCase().replace(name.toLowerCase(), ' ').replace(/\b(?:the|my|our|all|of|in|on|from|contacts?|people|customers?|subscribers?|everyone|everybody|segment|list|audience)\b/g, ' ').replace(/[^a-z0-9$]+/g, '')
    if (named && !beside(named.name)) return { who: named.who }
    const asked = answerSegmentRequest(`Create a segment of ${text}`, contacts.segments, contacts.lists.find(({ id }) => id === 1)?.subscribers ?? records.contacts.value.length)
    if (asked.unused.length) return { none: `I can’t use ${asked.unused.map(quoted).join(' or ')} to pick contacts.` }
    // "Lapsed customers" are the segment of that name. "Everyone who spent over $500" is everyone who did, as All Contacts counts them.
    const isDescribed = /\d/.test(text) && /\b(?:who|that|with|without|whose)\b/i.test(text)
    if (asked.existing && (toSend || !isDescribed || !asked.spec)) return { who: { of: 'segment', id: asked.existing.id, name: asked.existing.name } }
    // Called what the merchant called it: “Customers who ordered yesterday”.
    if (asked.spec) return { who: { of: 'rules', model: asked.spec.model, name: text.replace(/^(?:the|my|our|all(?: the| my| our)?) /i, '').replace(/^\p{Ll}/u, (letter) => letter.toUpperCase()) } }
    const meant = audienceMeant(text, all)
    return meant ? { who: meant.who } : { none: `I can’t find a list, a segment or a person called ${quoted(whole)}.` }
  }
  /** Several groups as one: each of them has to be found. */
  function together(found: Found[], of: 'any' | 'but', word: string): Found {
    const missing = found.find((entry) => !('who' in entry))
    if (missing) return missing
    const each = found.map((entry) => (entry as { who: Audience }).who)
    const names = [...new Set(each.map(nameOf))]
    const last = names.pop()!
    return { who: { of, all: each, name: names.length ? `${names.join(', ')} ${word} ${last}` : last }, ...(of === 'any' && each.some((who) => who.of !== 'person') ? { note: 'That is everyone who is in at least one of them, counted once.' } : {}) }
  }

  /** Whether a request read as "maybe" names somebody here: "export Lapsed 90 Days". */
  const fits = (ask: PeopleAsk): boolean => ask.who?.by === 'said' && !('none' in lookUp(ask.who.who, ask.who.in))

  /** How a request names them, so that it finds the same people again. */
  const callOf = (who: Audience, said: string | null): string => (who.of === 'person' ? who.name.split(', ').pop()!
    : who.of === 'tag' ? `everyone tagged ${who.tag}` : /^(?:rules|any|both|but)$/.test(who.of) && said ? said : who.name)

  // ── The card ───────────────────────────────────────────────────────────────

  const HOW = 'I can use the name of a list, a segment or a tag, what people ordered or spent, the emails they opened, or when they joined.'
  /** The request with nobody in it, which the open question holds. */
  const openFor = (ask: PeopleAsk): string => (ask.job === 'export-contacts' ? 'Export contacts' : ask.tag ? peopleSaid({ ...ask, who: null }, 'contacts') : ask.remove ? 'Untag contacts' : 'Tag contacts')
  function askWho(ask: PeopleAsk, lead: string, question: string): DvIntentResult {
    const some = contacts.segments.filter(({ count: size }) => size > 0).slice(0, SHOWN)
    return waitFor('who', openFor(ask), say(`${lead ? `${lead} ` : ''}${question}`, {
      speech: `${lead ? `${lead} ` : ''}${question} ${listed(some.map(({ name }) => name), 'or')}?`,
      quickReplies: some.map(({ name, count: size }) => chip(`${name} · ${count(size)}`, peopleSaid(ask, name), 'users')),
    }), some.map(({ name }) => name))
  }

  function prepare(ask: PeopleAsk): DvIntentResult {
    const tags = ask.job === 'tag-contacts'
    if (tags && !may('marketing.audience.edit')) return say('Your role can’t change contacts. Someone who edits the audience can tag them in All Contacts.')
    if (!records.contacts.value.length) return say('There are no contacts in this account yet.')
    const question = tags ? (ask.remove ? 'Whose tag should I take off?' : 'Who should get the tag?') : 'Whom should I export?'
    if (!ask.who) return askWho(ask, '', question)
    const said = ask.who.by === 'said' ? ask.who.who : null
    const shown = said === null ? shownBefore() : null
    if (said === null && !shown) return askWho(ask, 'I’m not sure who you mean.', question)
    const found: Found = shown ? { who: shown } : tags && ask.remove && WHO_HAS_IT.test(said!) ? { who: { of: 'all', name: 'All contacts' } } : lookUp(said!, ask.who.by === 'said' ? ask.who.in : undefined)
    if ('none' in found) return askWho(ask, `${found.none} ${HOW}`, question)
    if ('several' in found) {
      // "The hotmail one", "the second one", "all of them": of those that were found, and nobody else.
      const some = found.several.slice(0, SHOWN)
      const isPerson = some[0]!.of === 'person'
      const what = isPerson ? `${found.several.length} contacts are called ${some[0]!.name.split(', ')[0]!}.` : `${found.several.length} ${some[0]!.of === 'list' ? 'lists' : 'segments'} fit that name.`
      return waitFor('who', openFor(ask), say(`${what}${found.several.length > SHOWN ? ` Here are the first ${SHOWN}.` : ''} Which one is it?`, {
        speech: `${what} Which one is it: ${listed(some.map((who) => callOf(who, null)), 'or')}?`,
        quickReplies: some.map((who) => chip(callOf(who, null), peopleSaid(ask, callOf(who, null)), isPerson ? 'user' : 'users')),
      }), found.several.map((who) => callOf(who, null)))
    }
    const { who } = found
    const ids = idsOf(who)
    const note = found.note ?? estimated(shown, ids)
    if (!ids.length) return say(`Nobody is in ${quoted(who.name)} yet.`)
    const call = callOf(who, said)
    return tags ? tagCard(ask, who, ids, call, note) : exportCard(who, ids, call, note)
  }

  /** The segment just drafted held an estimate, and these are the ones who fit it. */
  const estimated = (shown: Audience | null, ids: number[]): string | undefined =>
    shown?.of === 'rules' && shown.estimate !== undefined && ids.length < shown.estimate ? `The segment was estimated at ${count(shown.estimate)}: ${contactsIn(ids.length)} fit it today.` : undefined
  /** Those who no longer want email are among them: said, unless they were asked for by that. */
  function unsubscribedIn(who: Audience, ids: number[]): number {
    if (who.of === 'Unsubscribed' || who.of === 'Bounced' || who.of === 'Spam') return 0
    const wanted = new Set(ids)
    return records.contacts.value.filter(({ id, status }) => wanted.has(id) && status !== 'Subscribed').length
  }

  function exportCard(who: Audience, ids: number[], call: string, note?: string): DvIntentResult {
    closeOlder((act) => act.kind === 'export-contacts')
    const file = `${fileOf(nameOf(who))}.csv`
    const away = unsubscribedIn(who, ids)
    const size = contactsIn(ids.length)
    return show([who.of === 'person' ? `This is ${theseSaid(who, 1)} alone.` : areNamed(who) ? `These are the ${size} called ${who.name}.` : `${quoted(who.name)} has ${size}.`, ...(note ? [note] : []), 'Check it, then press Download file. It holds names, emails and phone numbers, so keep it safe.'].join(' '), {
      title: 'Export contacts', subtitle: nameOf(who),
      figure: { value: count(ids.length), note: ids.length === 1 ? 'contact' : 'contacts' },
      rows: [
        ...(away ? [{ label: 'Not subscribed', value: `${count(away)} of them` }] : []),
        { label: 'File', value: file },
        { label: 'In it', value: 'Name, email, phone, status, tags, orders and what they spent' },
      ],
      button: { label: 'Download file', does: 'confirm', act: { kind: 'export-contacts', who, count: ids.length, print: printOf(ids) } },
      state: 'open',
    }, { about: peopleSaid({ job: 'export-contacts', who: null }, call) })
  }

  /** The account's own spelling of a tag, wherever it is used: spelled as it was said, before one that only sounds the same. */
  function tagCalled(said: string): string | undefined {
    const used = new Set([...cdp.tags.map(({ name }) => name), ...(records.own.value ? records.contacts.value.flatMap(({ tags }) => tags) : contacts.tagCounts.keys())])
    return used.has(said) ? said : [...used].find((tag) => tag.toLowerCase() === said.toLowerCase()) ?? [...used].find((tag) => sameTag(tag, said))
  }

  function tagCard(ask: Extract<PeopleAsk, { job: 'tag-contacts' }>, who: Audience, ids: number[], call: string, note?: string): DvIntentResult {
    const name = nameOf(who)
    const again = (tag: string | null) => peopleSaid({ ...ask, tag }, call)
    if (!ask.tag) {
      const wanted = new Set(ids)
      // The ones they have, when one is taken off; else the account's most used.
      const theirs = new Map<string, number>()
      if (ask.remove) for (const { id, tags } of records.contacts.value) if (wanted.has(id)) for (const tag of tags) theirs.set(tag, (theirs.get(tag) ?? 0) + 1)
      const offered = ask.remove ? [...theirs].sort((a, b) => b[1] - a[1]).map(([tag]) => tag) : [...cdp.tags].sort((a, b) => b.count - a.count).map((tag) => tag.name)
      if (ask.remove && !offered.length) return say(`Nobody in ${quoted(name)} has a tag.`)
      const asks = ask.remove ? `Which tag should I take off the ${contactsIn(ids.length)} in ${quoted(name)}?` : `Which tag should the ${contactsIn(ids.length)} in ${quoted(name)} get? Give me one of yours, or a new one.`
      return waitFor('tag', again(null), say(asks, {
        speech: `${asks} ${listed(offered.slice(0, SHOWN), 'or')}?`,
        quickReplies: offered.slice(0, SHOWN).map((tag) => chip(tag, again(tag), 'tag')),
      }), offered.slice(0, SHOWN))
    }
    const known = tagCalled(ask.tag)
    const tag = known ?? ask.tag
    if (ask.remove && !known) return say(`No contact here has a tag called ${quoted(ask.tag)}.`)
    const wanted = new Set(ids)
    const have = records.contacts.value.filter(({ id, tags }) => wanted.has(id) && tags.includes(tag)).length
    const changes = ask.remove ? have : ids.length - have
    const one = ids.length === 1
    const these = theseSaid(who, ids.length)
    if (!changes) return say(ask.remove ? (one ? `${these} does not have the tag ${quoted(tag)}.` : `Nobody ${areNamed(who) ? 'called' : 'in'} ${areNamed(who) ? name : quoted(name)} has the tag ${quoted(tag)}.`) : `${these} ${one ? 'has' : 'have'} the tag ${quoted(tag)} already.`)
    closeOlder((act) => act.kind === 'tag-contacts' && act.tag === tag && act.who.name === who.name)
    const button: JobCardProps['button'] = { label: `${ask.remove ? 'Untag' : 'Tag'} ${contactsIn(changes)}`, does: 'confirm', act: { kind: 'tag-contacts', who, tag, on: !ask.remove, count: changes, print: printOf(ids) } }
    const what = ask.remove ? `The tag ${quoted(tag)} comes off ${one ? these : `${theseSaid(who, changes).replace(/^The/, 'the')} who have it`}.`
      : `${these} ${one ? 'gets' : 'get'} the tag ${quoted(tag)}${known ? '' : ', a new one'}.${have ? ` ${count(have)} ${have === 1 ? 'has' : 'have'} it already.` : ''}`
    return show([what, ...(note ? [note] : []), `Check it, then press ${button.label}.`].join(' '), {
      title: ask.remove ? 'Take a tag off' : 'Tag contacts', subtitle: name,
      rows: [
        { label: 'Tag', value: known ? tag : `${tag} (new)` },
        ...(mailOf(who) ? [{ label: 'Email', value: mailOf(who)! }] : [{ label: 'Contacts', value: count(ids.length) }]),
        ...(have && !ask.remove ? [{ label: 'Have it already', value: count(have) }] : []),
      ],
      button, state: 'open',
    }, { about: peopleSaid({ ...ask, tag }, call) })
  }

  // ── Doing it ───────────────────────────────────────────────────────────────

  function confirm(card: JobCardProps, act: Extract<JobAct, { kind: 'tag-contacts' | 'export-contacts' }>): DaVinciToastInput | null {
    // Looked up again: the card is for the people it was made for, or for nobody.
    const ids = idsOf(act.who)
    const isSame = printOf(ids) === act.print
    if (act.kind === 'export-contacts') {
      if (!may('marketing.audience.view')) return { tone: 'warning', title: 'Your role can’t see contacts', sub: 'Nothing was downloaded.' }
      if (!isSame) return changed(card, 'Nothing was downloaded.')
      const wanted = new Map(ids.map((id, at) => [id, at]))
      const rows = records.contacts.value.filter(({ id }) => wanted.has(id)).sort((a, b) => wanted.get(a.id)! - wanted.get(b.id)!)
      const file = fileOf(nameOf(act.who))
      downloadCsv(file, rows, contactCsvColumns)
      card.state = 'done'
      card.result = `Downloaded: ${contactsIn(rows.length)} in ${file}.csv.`
      return null
    }
    if (!may('marketing.audience.edit')) return { tone: 'warning', title: 'Your role can’t change contacts', sub: 'Nothing was changed.' }
    const wanted = new Set(ids)
    const changes = records.contacts.value.filter(({ id, tags }) => wanted.has(id) && tags.includes(act.tag) !== act.on).length
    if (!isSame || changes !== act.count) return changed(card, 'Nothing was changed.')
    const isNew = act.on && !cdp.tags.some(({ name }) => name === act.tag)
    if (isNew) cdp.addTag(act.tag)
    const change = contacts.tagContacts(ids, act.tag, act.on, isNew)
    if (!change) return changed(card, 'Nothing was changed.')
    card.state = 'done'
    // "6 contacts have it now" of a group where 306 had it before is only half of it.
    const all = act.on && change.count < ids.length
    card.result = all ? `${count(change.count)} more ${change.count === 1 ? 'contact has' : 'contacts have'} the tag ${quoted(act.tag)} now, so all ${count(ids.length)} do.`
      : act.on ? `${contactsIn(change.count)} ${change.count === 1 ? 'has' : 'have'} the tag ${quoted(act.tag)} now.` : `The tag ${quoted(act.tag)} is off ${contactsIn(change.count)}.`
    const others = cdp.tags.find(({ name }) => name === act.tag)!.count > ids.length
    if (act.on) card.link = { label: others ? `See everyone tagged ${act.tag}` : 'See them', act: { kind: 'open-page', routeName: 'AllContacts', query: { tag: act.tag } } }
    card.undo = { kind: 'tag-contacts', day: isoDate(new Date()), change: change.id }
    return null
  }
  function changed(card: JobCardProps, sub: string): DaVinciToastInput {
    card.state = 'closed'
    return { tone: 'warning', title: 'These contacts have changed since', sub: `${sub} Ask again, and the card is up to date.` }
  }

  function undo(card: JobCardProps, act: Extract<JobAct, { kind: 'tag-contacts' }>): DaVinciToastInput | null {
    if (!may('marketing.audience.edit')) return { tone: 'warning', title: 'Your role can’t change contacts', sub: 'It stays as it is.' }
    const id = card.undo?.kind === 'tag-contacts' ? card.undo.change : ''
    const isNew = contacts.tagChanges.find((change) => change.id === id)?.isNew
    // Deleted on the Tags page since: it does not come back by itself.
    if (!act.on && !cdp.tags.some(({ name }) => name === act.tag)) return { tone: 'warning', title: `The tag ${quoted(act.tag)} was deleted since`, sub: 'It stays off these contacts.' }
    const back = contacts.takeBackTags(id)
    if (back === 'later') return { tone: 'warning', title: `The tag ${quoted(act.tag)} was changed again since`, sub: 'Take back the later change first.' }
    delete card.undo
    if (back === 'gone') return { tone: 'warning', title: 'This can’t be taken back any more', sub: 'You can change the tags on the contacts themselves.' }
    // A tag that came with it, and that nobody else has got since, goes with it.
    const row = isNew ? cdp.tags.find(({ name }) => name === act.tag) : undefined
    if (row && !row.count) cdp.deleteTag(row.id)
    delete card.link
    card.state = 'undone'
    const left = act.count - back
    const also = left ? ` ${count(left)} ${left === 1 ? 'was' : 'were'} changed by hand since.` : ''
    card.result = !back ? `Nothing to take back: none of them ${act.on ? 'has' : 'lacks'} the tag ${quoted(act.tag)} any more.`
      : act.on ? `Taken back: ${contactsIn(back)} ${back === 1 ? 'is' : 'are'} without the tag again.${also}` : `Taken back: ${contactsIn(back)} ${back === 1 ? 'has' : 'have'} the tag again.${also}`
    return null
  }

  return { prepare, fits, lookUp, shownBefore, confirm, undo }
}
