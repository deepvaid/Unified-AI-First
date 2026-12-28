import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import type { JobTools } from '@/composables/useDaVinciGoods'
import { audienceMeant, audiencesNamed } from '@/davinci/campaignTurn'
import type { Audience, JobAct, JobCardProps } from '@/davinci/jobs/card'
import { peopleSaid, type PeopleAsk } from '@/davinci/jobs/people'
import { answerSegmentRequest } from '@/davinci/segmentRequest'
import { isoDate } from '@/segments/describedDates'
import { demoMembers, listMembers, segmentMembers } from '@/segments/members'
import { addDays, startOfDay } from '@/stores/dashboards/period'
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
/** How many days of orders are on record one by one (src/business/orders.ts); older ones are counted. */
const RECENT_DAYS = 60
const count = (n: number) => n.toLocaleString('en-US')
const contactsIn = (n: number) => `${count(n)} ${n === 1 ? 'contact' : 'contacts'}`
const quoted = (name: string) => `“${name}”`
const chip = (label: string, value: string, icon: string) => ({ label, value, icon })
/** "loyalty member" is the tag Loyalty_Member. */
const sameTag = (a: string, b: string) => a.toLowerCase().replace(/[\s_-]+/g, '') === b.toLowerCase().replace(/[\s_-]+/g, '')
const fileOf = (name: string) => `${name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[$€£]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'contacts'}`.replace(/(?<!contacts)$/, '-contacts')

const EVERYONE = /^(?:everyone|everybody|(?:all|every)(?: of)?(?: my| our| the)? ?(?:contacts?|people)?|(?:my|our|the)(?: whole| entire| full)? (?:contacts|contact list|list|people|database))$/i
const BUYERS = /^(?:(?:all|every)(?: of)?(?: my| our| the)? ?|(?:my|our|the) )?(?:customers?|buyers?|shoppers?|clients?)$/i
const BY_STATUS: Array<[RegExp, 'Subscribed' | 'Unsubscribed' | 'Bounced' | 'Spam', string]> = [
  [/^(?:(?:all|every)(?: of)?(?: my| our| the)? ?|(?:my|our|the) )?(?:(?:e-?mail )?subscribers?|(?:subscribed|opted[- ]in) (?:contacts|people|customers))$/i, 'Subscribed', 'Subscribed contacts'],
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
/** Whose tag is taken off: "everyone who has it". */
const WHO_HAS_IT = new RegExp(`^${THOSE} ?(?:(?:who|that) (?:has|have|got)(?: got)?|with) (?:it|that|this|the tag|that tag|this tag)$`, 'i')

export type Found = { who: Audience; note?: string } | { several: Audience[] } | { none: string }

export function useDaVinciContacts({ records, may, say, show, waitFor, closeOlder }: JobTools) {
  const contacts = useContactsStore()
  const cdp = useCdpEntitiesStore()

  // ── Who is in it ───────────────────────────────────────────────────────────

  /** The numbers of an audience's contacts, as they are now. */
  function idsOf(who: Audience): number[] {
    const everyone = records.contacts.value
    const today = isoDate(new Date())
    switch (who.of) {
      case 'all': return everyone.map(({ id }) => id)
      case 'buyers': return everyone.filter(({ orders }) => orders > 0).map(({ id }) => id)
      case 'Subscribed': case 'Unsubscribed': case 'Bounced': case 'Spam': return everyone.filter(({ status }) => status === who.of).map(({ id }) => id)
      case 'tag': return everyone.filter(({ tags }) => tags.includes(who.tag)).map(({ id }) => id)
      case 'person': return everyone.some(({ id }) => id === who.id) ? [who.id] : []
    }
    // An account someone signed up for: counted contact by contact, as its Segments and Lists pages do.
    if (records.own.value) {
      if (who.of === 'list') return everyone.filter(({ listId }) => listId === who.id).map(({ id }) => id)
      const segment = who.of === 'rules' ? { matchLogic: 'all' as const, nextGen: who.model } : contacts.segments.find(({ id }) => id === who.id)
      return segment ? contacts.idsHere(segment) : []
    }
    const since = isoDate(addDays(startOfDay(new Date()), -RECENT_DAYS))
    const recent = new Map<string, Array<{ date: string; total: number }>>()
    for (const { customer, date, total } of records.orders.value) {
      if (date.slice(0, 10) < since || !customer.email) continue
      const email = customer.email.toLowerCase()
      recent.set(email, [...(recent.get(email) ?? []), { date: date.slice(0, 10), total: parseFloat(total) }])
    }
    const members = demoMembers(everyone, recent, since)
    if (who.of === 'rules') return segmentMembers({ matchLogic: 'all', nextGen: who.model, count: who.most }, members, today)
    if (who.of === 'segment') {
      const segment = contacts.segments.find(({ id }) => id === who.id)
      return segment ? segmentMembers(segment, members, today) : []
    }
    const list = cdp.lists.find(({ id }) => id === who.id)
    return list ? listMembers(list, members, today) : []
  }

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
            if (model) return { of: 'rules', model, most: estimatedSize, name }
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
  /** Their name, for a text message to "them". */
  const shownName = (): string | null => shownBefore()?.name ?? null

  /** Everyone with that name or address. */
  function peopleCalled(said: string): Audience[] {
    const address = said.includes('@') ? said.toLowerCase().trim() : null
    const words = said.toLowerCase().split(/\s+/)
    if (!address && (words.length < 2 || words.length > 3)) return []
    return records.contacts.value.filter(({ firstName, lastName, email }) => (address ? email.toLowerCase() === address : `${firstName} ${lastName}`.toLowerCase() === words.join(' ')))
      .map(({ id, firstName, lastName, email }) => ({ of: 'person', id, name: `${`${firstName} ${lastName}`.trim() || email}, ${email}` }))
  }

  /** Whom a request names. Nothing beside the name is dropped: "VIPs who spent over $500" is not all of the VIPs. */
  function lookUp(said: string): Found {
    const text = said.trim()
    const all = audiences()
    const exact = all.find(({ name }) => name.toLowerCase() === text.toLowerCase())
    if (exact) return { who: exact.who }
    if (EVERYONE.test(text)) return { who: { of: 'all', name: 'All contacts' } }
    const tagged = TAGGED.map((pattern) => pattern.exec(text)?.[1]).find(Boolean)?.replace(/[“”"]/g, '')
    if (tagged) {
      const tag = tagCalled(tagged)
      return tag ? { who: { of: 'tag', tag, name: `Tagged ${tag}` } } : { none: `No contact here has a tag called ${quoted(tagged)}.` }
    }
    const status = BY_STATUS.find(([pattern]) => pattern.test(text))
    if (status) return { who: { of: status[1], name: status[2] } }
    if (BUYERS.test(text)) return { who: { of: 'buyers', name: 'Everyone who has bought' }, note: 'Customers are the contacts who have ordered at least once.' }
    const people = peopleCalled(text)
    if (people.length) return people.length === 1 ? { who: people[0]! } : { several: people }
    // Only a name, and the small words around one.
    const [named] = audiencesNamed(text, all)
    const beside = (name: string) => text.toLowerCase().replace(name.toLowerCase(), ' ').replace(/\b(?:the|my|our|all|of|in|on|from|contacts?|people|customers?|subscribers?|everyone|everybody|segment|list|audience)\b/g, ' ').replace(/[^a-z0-9$]+/g, '')
    if (named && !beside(named.name)) return { who: named.who }
    // "Lapsed 90 Days who spent over $100": one of them by its whole name, and fewer than are in it.
    if (named && text.toLowerCase().startsWith(`${named.name.toLowerCase()} `)) return { none: `I use ${quoted(named.name)} as it is, and can’t add ${quoted(text.slice(named.name.length).trim())} to it.` }
    const asked = answerSegmentRequest(`Create a segment of ${text}`, contacts.segments, contacts.lists.find(({ id }) => id === 1)?.subscribers ?? records.contacts.value.length)
    if (asked.unused.length) return { none: `I can’t use ${asked.unused.map(quoted).join(' or ')} to pick contacts.` }
    if (asked.existing) return { who: { of: 'segment', id: asked.existing.id, name: asked.existing.name } }
    if (asked.spec) return { who: { of: 'rules', model: asked.spec.model, most: records.own.value ? Number.MAX_SAFE_INTEGER : asked.size, name: asked.spec.name } }
    const meant = audienceMeant(text, all)
    return meant ? { who: meant.who } : { none: `I can’t find a list, a segment or a person called ${quoted(text)}.` }
  }

  /** Whether a request read as "maybe" names somebody here: "export Lapsed 90 Days". */
  const fits = (ask: PeopleAsk): boolean => ask.who?.by === 'said' && 'who' in lookUp(ask.who.who)

  /** How a request names them, so that it finds the same people again. */
  const callOf = (who: Audience, said: string | null): string => (who.of === 'person' ? who.name.split(', ').pop()! : who.of === 'rules' && said ? said : who.name)

  // ── The card ───────────────────────────────────────────────────────────────

  const HOW = 'I can use the name of a list, a segment or a tag, what people ordered or spent, the emails they opened, or when they joined.'
  function askWho(ask: PeopleAsk, lead: string, question: string): DvIntentResult {
    const some = contacts.segments.filter(({ count: size }) => size > 0).slice(0, SHOWN)
    const again = { ...ask, who: null }
    return waitFor('who', ask.job === 'export-contacts' ? 'Export contacts' : ask.tag ? peopleSaid(again, 'contacts') : ask.remove ? 'Untag contacts' : 'Tag contacts', say(`${lead ? `${lead} ` : ''}${question}`, {
      quickReplies: some.map(({ name, count: size }) => chip(`${name} · ${count(size)}`, peopleSaid(ask, name), 'users')),
    }))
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
    const found: Found = shown ? { who: shown } : tags && ask.remove && WHO_HAS_IT.test(said!) ? { who: { of: 'all', name: 'All contacts' } } : lookUp(said!)
    if ('none' in found) return askWho(ask, `${found.none} ${HOW}`, question)
    if ('several' in found) {
      const some = found.several.slice(0, SHOWN)
      const name = some[0]!.name.split(', ')[0]!
      return waitFor('who', peopleSaid({ ...ask, who: null }, 'contacts'), say(`${found.several.length} contacts are called ${name}.${found.several.length > SHOWN ? ` Here are the first ${SHOWN}.` : ''} Which one is it?`, {
        quickReplies: some.map((person) => chip(person.name.split(', ').pop()!, peopleSaid(ask, callOf(person, null)), 'user')),
      }))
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
    shown?.of === 'rules' && shown.most !== Number.MAX_SAFE_INTEGER && ids.length < shown.most ? `The segment said about ${count(shown.most)}: ${contactsIn(ids.length)} fit it today.` : undefined
  const nameOf = (who: Audience) => (who.of === 'person' ? who.name.split(', ')[0]! : who.name)
  /** Those who no longer want email are among them: said, where the audience was not asked for by its status. */
  function unsubscribedIn(who: Audience, ids: number[]): number {
    if (who.of !== 'segment' && who.of !== 'list' && who.of !== 'buyers') return 0
    const wanted = new Set(ids)
    return records.contacts.value.filter(({ id, status }) => wanted.has(id) && status !== 'Subscribed').length
  }

  function exportCard(who: Audience, ids: number[], call: string, note?: string): DvIntentResult {
    closeOlder((act) => act.kind === 'export-contacts')
    const file = `${fileOf(nameOf(who))}.csv`
    const away = unsubscribedIn(who, ids)
    const size = contactsIn(ids.length)
    return show([who.of === 'person' ? `This is ${nameOf(who)} alone.` : `${quoted(nameOf(who))} has ${size}.`, ...(note ? [note] : []), 'Check it, then press Download file. It holds names, emails and phone numbers, so keep it safe.'].join(' '), {
      title: 'Export contacts', subtitle: nameOf(who),
      figure: { value: count(ids.length), note: ids.length === 1 ? 'contact' : 'contacts' },
      rows: [
        ...(away ? [{ label: 'Not subscribed', value: `${count(away)} of them` }] : []),
        { label: 'File', value: file },
        { label: 'In it', value: 'Name, email, phone, status, tags, orders and what they spent' },
      ],
      button: { label: 'Download file', does: 'confirm', act: { kind: 'export-contacts', who, count: ids.length } },
      state: 'open',
    }, { about: peopleSaid({ job: 'export-contacts', who: null }, call) })
  }

  /** The account's own spelling of a tag, wherever it is used. */
  function tagCalled(said: string): string | undefined {
    const listed = cdp.tags.find(({ name }) => sameTag(name, said))?.name
    return listed ?? records.contacts.value.find(({ tags }) => tags.some((tag) => sameTag(tag, said)))?.tags.find((tag) => sameTag(tag, said))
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
      return waitFor('tag', again(null), say(ask.remove ? `Which tag should I take off the ${contactsIn(ids.length)} in ${quoted(name)}?` : `Which tag should the ${contactsIn(ids.length)} in ${quoted(name)} get? Give me one of yours, or a new one.`, {
        quickReplies: offered.slice(0, SHOWN).map((tag) => chip(tag, again(tag), 'tag')),
      }))
    }
    const known = tagCalled(ask.tag)
    const tag = known ?? ask.tag
    if (ask.remove && !known) return say(`No contact here has a tag called ${quoted(ask.tag)}.`)
    const wanted = new Set(ids)
    const have = records.contacts.value.filter(({ id, tags }) => wanted.has(id) && tags.includes(tag)).length
    const changes = ask.remove ? have : ids.length - have
    const one = ids.length === 1
    if (!changes) return say(ask.remove ? `${one ? name : `Nobody in ${quoted(name)}`} ${one ? 'does not have' : 'has'} the tag ${quoted(tag)}.` : one ? `${name} has the tag ${quoted(tag)} already.` : `All ${count(ids.length)} contacts in ${quoted(name)} have the tag ${quoted(tag)} already.`)
    closeOlder((act) => act.kind === 'tag-contacts' && act.tag === tag && act.who.name === who.name)
    const button: JobCardProps['button'] = { label: `${ask.remove ? 'Untag' : 'Tag'} ${contactsIn(changes)}`, does: 'confirm', act: { kind: 'tag-contacts', who, tag, on: !ask.remove, count: changes, ...(known ? {} : { isNew: true as const }) } }
    const what = ask.remove ? `The tag ${quoted(tag)} comes off ${one ? name : `the ${contactsIn(changes)} in ${quoted(name)} who have it`}.`
      : `${one ? name : `The ${contactsIn(ids.length)} in ${quoted(name)}`} ${one ? 'gets' : 'get'} the tag ${quoted(tag)}${known ? '' : ', a new one'}.${have ? ` ${count(have)} ${have === 1 ? 'has' : 'have'} it already.` : ''}`
    return show([what, ...(note ? [note] : []), `Check it, then press ${button.label}.`].join(' '), {
      title: ask.remove ? 'Take a tag off' : 'Tag contacts', subtitle: name,
      rows: [
        { label: 'Tag', value: known ? tag : `${tag} (new)` },
        { label: 'Contacts', value: count(ids.length) },
        ...(have && !ask.remove ? [{ label: 'Have it already', value: count(have) }] : []),
      ],
      button, state: 'open',
    }, { about: peopleSaid({ ...ask, tag }, call) })
  }

  // ── Doing it ───────────────────────────────────────────────────────────────

  function confirm(card: JobCardProps, act: Extract<JobAct, { kind: 'tag-contacts' | 'export-contacts' }>): DaVinciToastInput | null {
    const ids = idsOf(act.who)
    if (act.kind === 'export-contacts') {
      if (!may('marketing.audience.view')) return { tone: 'warning', title: 'Your role can’t see contacts', sub: 'Nothing was downloaded.' }
      // Not the number the card says: it is read again before anything leaves.
      if (ids.length !== act.count) return changed(card, 'Nothing was downloaded.')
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
    if (changes !== act.count) return changed(card, 'Nothing was changed.')
    if (act.on && !cdp.tags.some(({ name }) => name === act.tag)) cdp.addTag(act.tag)
    const change = contacts.tagContacts(ids, act.tag, act.on, act.isNew)
    if (!change) return changed(card, 'Nothing was changed.')
    card.state = 'done'
    card.result = act.on ? `${contactsIn(change.count)} ${change.count === 1 ? 'has' : 'have'} the tag ${quoted(act.tag)} now.` : `The tag ${quoted(act.tag)} is off ${contactsIn(change.count)}.`
    if (act.on) card.link = { label: 'See them', act: { kind: 'open-page', routeName: 'AllContacts', query: { search: act.tag } } }
    card.undo = { kind: 'tag-contacts', day: isoDate(new Date()), change: change.id }
    return null
  }
  function changed(card: JobCardProps, sub: string): DaVinciToastInput {
    card.state = 'closed'
    return { tone: 'warning', title: 'These contacts have changed since', sub: `${sub} Ask again, and the card is up to date.` }
  }

  function undo(card: JobCardProps, act: Extract<JobAct, { kind: 'tag-contacts' }>): DaVinciToastInput | null {
    if (!may('marketing.audience.edit')) return { tone: 'warning', title: 'Your role can’t change contacts', sub: 'It stays as it is.' }
    const change = card.undo?.kind === 'tag-contacts' ? card.undo.change : ''
    const isNew = contacts.tagChanges.find(({ id }) => id === change)?.isNew
    delete card.undo
    if (!contacts.takeBackTags(change)) return { tone: 'warning', title: 'This can’t be taken back any more', sub: 'You can change the tags on the contacts themselves.' }
    // A tag that came with it, and that nobody else has got since, goes with it.
    const row = isNew ? cdp.tags.find(({ name }) => name === act.tag) : undefined
    if (row && !records.contacts.value.some(({ tags }) => tags.includes(act.tag))) cdp.deleteTag(row.id)
    card.state = 'undone'
    delete card.link
    card.result = act.on ? `Taken back: ${contactsIn(act.count)} ${act.count === 1 ? 'is' : 'are'} without the tag again.` : `Taken back: ${contactsIn(act.count)} ${act.count === 1 ? 'has' : 'have'} the tag again.`
    return null
  }

  return { prepare, fits, lookUp, shownName, confirm, undo }
}
