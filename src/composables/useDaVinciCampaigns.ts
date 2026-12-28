import { toRaw } from 'vue'
import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import type { Found } from '@/composables/useDaVinciContacts'
import { listed, type JobTools } from '@/composables/useDaVinciGoods'
import { activationBlocker } from '@/composables/useFlowTree'
import { useTextAudiences } from '@/composables/useTextAudiences'
import { campaignSaid, compareSaid, nameParts, type CampaignAsk, type CampaignKind, type CampaignNamed, type CompareAsk, type KindSaid, type OneCampaignAsk } from '@/davinci/jobs/campaigns'
import type { Audience, JobAct, JobCardProps, JobComparison, JobItem, JobRow, TextDraftInput } from '@/davinci/jobs/card'
import { ONE_PERSON, textCopy, textSaid, type TextAsk } from '@/davinci/jobs/textMessage'
import { dayToCome } from '@/davinci/jobs/when'
import { audienceMeant } from '@/davinci/campaignTurn'
import { clickRate, deliveryRate, delivered, formatRate, openRate, smsRates } from '@/marketing/campaignRates'
import { isEditable, isWaiting } from '@/marketing/campaignRules'
import { smsSize, smsText } from '@/marketing/smsLength'
import { isoDate } from '@/segments/describedDates'
import { shortDate } from '@/stores/dashboards/period'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCampaignsStore, type CampaignMetrics } from '@/stores/useCampaigns'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContactsStore } from '@/stores/useContacts'
import { useCopilotStore, type IntentCardsProps } from '@/stores/useCopilot'
import { usePlgStore } from '@/stores/usePlg'
import { useSmsStore } from '@/stores/useSms'
import { formatCurrencyCents } from '@/utils/formatCurrency'
import { parseLocalDateKey } from '@/utils/localDate'

// Journeys, email campaigns and text campaigns: pausing one, how it is doing, two side by side, and a text message drafted
// for a real audience. Which one is meant is looked up here, by its name or the day it goes out, and never guessed: several
// that fit are listed. Nothing here sends anything, or switches anything on: that is done on the page itself.

const SHOWN = 4
/** Most that are paused from one card, which names every one of them. */
const PAUSED_AT_ONCE = 10

interface Thing {
  kind: CampaignKind
  id: number
  name: string
  status: string
  /** The day it goes, or went, out. */
  day: string | null
  time?: string | null
  /** The list or segment it goes to. */
  to?: string
}

const NOUN: Record<CampaignKind, string> = { journey: 'journey', email: 'email campaign', text: 'text campaign' }
const chip = (label: string, value: string, icon: string) => ({ label, value, icon })
const count = (n: number) => n.toLocaleString('en-US')
const dollars = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const plural = (n: number, one: string, more = `${one}s`) => `${count(n)} ${n === 1 ? one : more}`
const day = (iso: string) => {
  const date = parseLocalDateKey(iso)
  return `${shortDate(date)}${date.getFullYear() === new Date().getFullYear() ? '' : `, ${date.getFullYear()}`}`
}
const weekday = (iso: string) => `${parseLocalDateKey(iso).toLocaleDateString('en-US', { weekday: 'long' })}, ${day(iso)}`
const quoted = (name: string) => `“${name}”`

// ── Names ────────────────────────────────────────────────────────────────────

const plainly = (text: string): string => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’'“”"]/g, '')
const wordsOf = (text: string): string[] => plainly(text).split(/[^\p{L}\p{N}%]+/u).filter(Boolean).map((word) => (word.length > 3 ? word.replace(/s$/, '') : word))
/** Said beside a name, and no part of it. */
const BESIDE = new Set(['the', 'my', 'our', 'a', 'an', 'one', 'for', 'to', 'of', 'and', 'with', 'about', 'on', 'in', 'email', 'campaign', 'journey'])
/** Word for word: "welcome" is in "Welcome Series — 5-Step Onboarding", and "winback" in "Win-Back — 90-Day Lapsed Customers". */
function isCalled(said: string, name: string): boolean {
  const own = wordsOf(name)
  const wanted = wordsOf(said).filter((word) => !BESIDE.has(word))
  if (!wanted.length) return false
  const joined = wanted.join('')
  return wanted.every((word) => own.includes(word)) || (joined.length > 4 && own.join('').includes(joined))
}

export function useDaVinciCampaigns({ accountId, may, say, show, waitFor, closeOlder }: JobTools, lookUp: (said: string, kind?: 'list' | 'segment', toSend?: boolean) => Found) {
  const store = useCampaignsStore()
  const sms = useSmsStore()
  const accounts = useAccountsStore()

  /** All there are of a kind. "Campaign" is an email or a text. */
  function things(kind: KindSaid): Thing[] {
    const journeys = () => store.journeys.map(({ id, name, status }): Thing => ({ kind: 'journey', id, name, status, day: null }))
    const emails = () => store.campaigns.map(({ id, name, status, sentDate, listName, config }): Thing => ({ kind: 'email', id, name, status, day: sentDate ?? (isWaiting(status) ? config?.scheduleDate ?? null : null), time: isWaiting(status) ? config?.scheduleTime : null, to: listName }))
    const texts = () => sms.smsCampaigns.map(({ id, name, status, sentDate, audience, scheduleDate, scheduleTime }): Thing => ({ kind: 'text', id, name, status, day: sentDate ?? (isWaiting(status) ? scheduleDate ?? null : null), time: isWaiting(status) ? scheduleTime : null, to: audience }))
    return kind === 'journey' ? journeys() : kind === 'email' ? emails() : kind === 'text' ? texts() : kind === 'campaign' ? [...emails(), ...texts()] : [...journeys(), ...emails(), ...texts()]
  }
  const runs = ({ kind, status }: Thing): boolean => (kind === 'journey' ? status === 'Active' : isWaiting(status))
  const byDay = (a: Thing, b: Thing) => (a.day ?? '9999').localeCompare(b.day ?? '9999')

  /** The ones a name, a day or "the next one" fits, best first. */
  function meant(named: CampaignNamed, pool: Thing[]): Thing[] {
    switch (named.by) {
      case 'name': {
        const exact = pool.filter(({ name }) => plainly(name) === plainly(named.name))
        return exact.length || named.exact ? exact : pool.filter(({ name }) => isCalled(named.name, name))
      }
      case 'day': return pool.filter((thing) => runs(thing) && thing.day === named.day)
      case 'next': return pool.filter(runs).sort(byDay).slice(0, 1)
      case 'last': {
        // The last one that was sent, as the campaign reports and the workspace facts count it: not one still going out.
        const gone = pool.filter((thing) => thing.status === 'Sent' && hasFigures(thing)).sort((a, b) => byDay(b, a))
        return gone.slice(named.back ?? 0, (named.back ?? 0) + 1)
      }
      case 'before': case 'shown': return []
    }
  }
  /** Every one a name fits. Of "welcome and win-back", those of each, and none when one of the two is not there. */
  function everyOne(named: CampaignNamed, pool: Thing[]): Thing[] {
    const found = meant(named, pool)
    if (found.length || named.by !== 'name') return found
    const parts = nameParts(named.name).map((name) => meant({ by: 'name', name }, pool))
    return parts.length > 1 && parts.every((part) => part.length) ? parts.flat() : []
  }
  const viewing = (kind: CampaignKind): boolean => may(kind === 'journey' ? 'marketing.journeys.view' : 'marketing.campaigns.view')
  /** Text campaigns where texts are in the plan, as their page has it. */
  const seen = (kind: KindSaid): Thing[] => things(kind).filter((thing) => viewing(thing.kind) && (thing.kind !== 'text' || usePlgStore().entitlements.sms))

  /** Whether there is one a request read as "maybe" can be about. */
  function fits(ask: CampaignAsk): boolean {
    const pool = seen(ask.job === 'compare-campaigns' ? ask.kind : ask.kind)
    return ask.which.length > 0 && ask.which.every((named) => named.by === 'name' ? meant(named, pool).length > 0 || (nameParts(named.name).length > 1 && nameParts(named.name).every((name) => meant({ by: 'name', name }, pool).length > 0)) : named.by === 'last' && ask.job === 'compare-campaigns')
  }

  /** Whether there is one called that which has not gone out: a draft, a scheduled campaign, a journey that is off. */
  const isWaitingToGo = ({ kind, status }: Thing): boolean => (kind === 'journey' ? status !== 'Active' : status === 'Draft' || isWaiting(status))
  const waits = (ask: OneCampaignAsk): boolean => ask.which.length === 1 && meant(ask.which[0]!, seen(ask.kind)).some(isWaitingToGo)

  // ── What a card says of one ────────────────────────────────────────────────

  const audienceSize = (name: string | undefined): number | null => {
    if (!name) return null
    return useCdpEntitiesStore().lists.find((list) => list.name === name)?.count ?? useContactsStore().segments.find((segment) => segment.name === name)?.count
      ?? useContactsStore().lists.find((list) => list.name === name)?.subscribers ?? null
  }
  const goesTo = ({ to }: Thing): JobRow[] => {
    const size = audienceSize(to)
    return to ? [{ label: 'To', value: size === null ? to : `${to}, ${plural(size, 'contact')}` }] : []
  }
  const when = ({ day: at, time }: Thing): string => (at ? `${day(at)}${time ? `, ${clock(time)}` : ''}` : '')
  const clock = (time: string): string => {
    const [hours = 0, minutes = 0] = time.split(':').map(Number)
    return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`
  }
  const pageOf = ({ kind, id, status }: Thing): JobAct => {
    if (kind === 'journey') return { kind: 'open-page', routeName: 'JourneyBuilder', params: { id: String(id) } }
    if (kind === 'text') return isEditable(status) && status === 'Draft' ? { kind: 'open-page', routeName: 'CreateSmsCampaign', query: { id: String(id) } } : { kind: 'open-page', routeName: 'SmsCampaigns' }
    if (!isEditable(status)) return { kind: 'open-page', routeName: 'CampaignReport', params: { id: String(id) } }
    return { kind: 'open-page', routeName: store.getCampaign(id)?.config?.kind === 'ab_email' ? 'CreateAbCampaign' : 'CreateEmailCampaign', query: { id: String(id) } }
  }
  const pageButton = (thing: Thing): NonNullable<JobCardProps['button']> => ({
    label: thing.kind === 'journey' ? 'Open journey' : thing.kind === 'text' ? (thing.status === 'Draft' ? 'Open draft' : 'Open SMS campaigns') : isEditable(thing.status) ? 'Open campaign' : 'Open report',
    does: 'open', act: pageOf(thing),
  })
  /** The people of a journey who have not finished it. */
  const inside = ({ kind, id }: Thing): number => {
    const journey = kind === 'journey' ? store.journeys.find((entry) => entry.id === id) : undefined
    return journey ? Math.max(0, journey.enrolled - journey.completed) : 0
  }
  const kindLine = ({ kind }: Thing): string => ({ journey: 'Journey', email: 'Email campaign', text: 'Text campaign' })[kind]

  function rowsOf(thing: Thing): JobRow[] {
    if (thing.kind === 'journey') {
      const journey = store.journeys.find(({ id }) => id === thing.id)!
      return [
        { label: 'Starts with', value: journey.trigger },
        { label: 'Entered', value: count(journey.enrolled) },
        { label: 'Finished', value: count(journey.completed) },
        ...(journey.revenue ? [{ label: 'Revenue', value: dollars(journey.revenue) }] : []),
      ]
    }
    if (!hasFigures(thing)) return [...(thing.day ? [{ label: thing.status === 'Scheduled' ? 'Goes out' : 'Started', value: when(thing) }] : []), ...goesTo(thing)]
    const gone = [{ label: 'Went out', value: when(thing) }, ...goesTo(thing).map((row) => ({ ...row, value: thing.to! }))]
    if (thing.kind === 'text') {
      const campaign = sms.getSmsCampaign(thing.id)!
      const { delivery, click } = smsRates(campaign)
      return [...gone, { label: 'Sent', value: count(campaign.sent) }, { label: 'Delivered', value: formatRate(delivery) }, { label: 'Clicked', value: formatRate(click) }]
    }
    const { metrics } = store.getCampaign(thing.id)!
    return [...gone, { label: 'Sent', value: count(metrics.sent) }, { label: 'Opened', value: formatRate(openRate(metrics)) }, { label: 'Clicked', value: formatRate(clickRate(metrics)) }, { label: 'Unsubscribed', value: count(metrics.unsubscribes) }, { label: 'Revenue', value: dollars(metrics.revenue) }]
  }
  /** Sent, or on its way, with figures to show. */
  function hasFigures({ kind, id, status }: Thing): boolean {
    if (kind === 'journey') return true
    if (status !== 'Sent' && status !== 'Sending') return false
    return kind === 'text' ? (sms.getSmsCampaign(id)?.sent ?? 0) > 0 : (store.getCampaign(id)?.metrics.sent ?? 0) > 0
  }

  const lookCard = (thing: Thing): JobCardProps => ({
    title: thing.name, subtitle: kindLine(thing), statuses: [{ status: thing.status, type: 'campaign' }], rows: rowsOf(thing), button: pageButton(thing), state: 'open',
  })
  /** What a short message after it is about. */
  const aboutOf = (thing: Thing): string => campaignSaid('find-campaign', thing.kind, thing.name)

  /** Several to choose from: pressing a row is the answer. */
  function whichOf(list: Thing[], reply: string, job: 'pause-campaign' | 'resume-campaign' | 'find-campaign', kind: KindSaid, title: string): DvIntentResult {
    const some = list.slice(0, SHOWN)
    const items: JobItem[] = some.map((thing) => ({
      id: `${thing.kind}:${thing.id}`, title: thing.name, subtitle: [new Set(some.map((entry) => entry.kind)).size > 1 ? kindLine(thing) : '', thing.day ? when(thing) : '', inside(thing) ? `${count(inside(thing))} still in it` : ''].filter(Boolean).join(' · '),
      statuses: [{ status: thing.status, type: 'campaign' }], act: { kind: 'answer', request: campaignSaid(job, thing.kind, thing.name) },
    }))
    const more = list.length > SHOWN ? ` Here are the first ${SHOWN}.` : ''
    return waitFor('which', campaignSaid(job, kind, null), show(`${reply}${more}`, { title, items, state: 'open' }, { speech: `${reply} ${listed(some.map(({ name }) => name), 'or')}.` }), some.map(({ name }) => name))
  }

  const kindsSaid = (kind: KindSaid): string => (kind === null ? 'journeys or campaigns' : `${kind === 'campaign' ? 'campaign' : NOUN[kind]}s`)
  const NONE = (kind: KindSaid): string => `There are no ${kindsSaid(kind)} in this account yet.`

  // ── Pausing ────────────────────────────────────────────────────────────────

  const mayPause = (kind: CampaignKind): boolean => may(kind === 'journey' ? 'marketing.journeys.manage' : 'marketing.campaigns.edit')
  const refused = (kinds: Set<CampaignKind>): string => (kinds.has('journey')
    ? 'Your role can’t pause journeys. Someone who manages journeys can do it in Journeys.'
    : 'Your role can’t pause campaigns. Someone who edits campaigns can do it in Email Campaigns.')

  /** Why one can't be paused, as a sentence. */
  function whyNot(thing: Thing): string {
    const name = quoted(thing.name)
    if (thing.kind === 'journey') return thing.status === 'Paused' ? `${name} is paused already.` : `${name} is a draft, so nobody is in it and there is nothing to pause.`
    if (thing.status === 'Sending') return `${name} is already going out, so it can’t be stopped any more.`
    if (thing.status === 'Sent') return `${name} went out${thing.day ? ` on ${day(thing.day)}` : ''}, so there is nothing left to pause.`
    return `${name} is a draft. It goes out only once somebody schedules it.`
  }

  function pause(ask: OneCampaignAsk): DvIntentResult {
    const { kind } = ask
    const pool = seen(kind)
    const kinds = new Set(pool.map((thing) => thing.kind))
    if (![...kinds].some(mayPause) && pool.length) return say(refused(kinds))
    if (!pool.length) return say(NONE(kind))
    const running = pool.filter(runs).sort(byDay)
    if (ask.all && kind === null && !ask.whole) {
      const [journeys, campaigns] = [running.filter((thing) => thing.kind === 'journey'), running.filter((thing) => thing.kind !== 'journey')]
      if (journeys.length && campaigns.length) {
        return waitFor('which', 'Pause everything', say(`That is ${plural(journeys.length, 'journey')} that ${journeys.length === 1 ? 'is' : 'are'} running and ${plural(campaigns.length, 'campaign')} still to go out. Which should I pause: the journeys, the campaigns or both?`, {
          quickReplies: [chip('All journeys', 'Pause all journeys', 'git-branch'), chip('All campaigns', 'Pause all campaigns', 'megaphone')],
        }))
      }
    }
    const nothing = kind === 'journey' ? 'No journey is running, so there is nothing to pause.' : kind === null ? 'Nothing is running or scheduled, so there is nothing to pause.' : `No ${kind === 'campaign' ? 'campaign' : NOUN[kind]} is scheduled, so there is nothing to pause.`
    if (ask.all && !ask.which.length) {
      if (!running.length) return say(nothing)
      // "All but the welcome journey": what stays on is found first, and named.
      const kept = (ask.except ?? []).map((named) => ({ named, found: everyOne(named, pool) }))
      const unknown = kept.find(({ found }) => !found.length)?.named
      if (unknown) return say(`I can’t find ${unknown.by === 'name' ? quoted(unknown.name) : 'the one that stays on'}, so I have not picked any. Say the name of the one to keep, or of those to pause.`)
      const stays = kept.flatMap(({ found }) => found)
      const list = running.filter((thing) => !stays.includes(thing) && thing.kind !== ask.exceptKind)
      if (!list.length) return say(`Nothing else is ${kind === 'journey' ? 'running' : 'scheduled'} beside ${listed(stays.map(({ name }) => quoted(name)))}.`)
      return pauseCard(list, { ...ask, stays: [...stays.filter(runs), ...running.filter((thing) => thing.kind === ask.exceptKind)] })
    }
    // "Both spring campaigns", "all the campaigns on March 20": each one that fits.
    if (ask.all) {
      const fitting = [...new Set(ask.which.flatMap((named) => everyOne(named, pool)))]
      const live = fitting.filter(runs)
      if (live.length) return pauseCard(live, ask)
      if (fitting.length) return show(fitting.slice(0, SHOWN).map(whyNot).join(' '), lookCard(fitting[0]!), { about: aboutOf(fitting[0]!) })
    }
    // Said beside it, and no name: "my newsletter to new subscribers".
    const beside = ask.unclear ? `I can’t work out ${quoted(ask.unclear)}: I pause a whole campaign or journey, for everybody in it. ` : ''
    if (!ask.which.length) return running.length ? whichOf(running, `${beside}Which ${kind === null || kind === 'campaign' ? 'campaign' : NOUN[kind]} should I pause?`, 'pause-campaign', kind, kind === 'journey' ? 'Running journeys' : 'Scheduled') : say(nothing)

    if (ask.which.some((named) => named.by === 'shown')) return running.length ? whichOf(running, `I’m not sure which ${ask.which.some((named) => named.by === 'shown' && named.several) ? 'ones' : 'one'} you mean. Which should I pause?`, 'pause-campaign', kind, kind === 'journey' ? 'Running journeys' : 'Running or scheduled') : say(nothing)

    const chosen: Thing[] = []
    for (const named of ask.which) {
      const found = found1(named, pool)
      if ('answer' in found) return found.answer
      chosen.push(...found.things)
    }
    const able = [...new Set(chosen)].filter(runs)
    if (!able.length) {
      const [first] = chosen
      // The campaign has gone out, and there is a running journey of that name: it may be the one.
      const [named] = ask.which
      const other = named?.by === 'name' ? meant(named, seen(null)).filter((thing) => runs(thing) && !chosen.includes(thing))[0] : undefined
      return show(chosen.map(whyNot).join(' '), lookCard(first!), { about: aboutOf(first!), ...(other ? { quickReplies: [chip(`Pause the ${NOUN[other.kind]} “${other.name}”`, campaignSaid('pause-campaign', other.kind, other.name), 'circle-pause')] } : {}) })
    }
    return pauseCard(able, ask, chosen.filter((thing) => !runs(thing)))

    /** The one a name means: one that is running before one that is not. */
    function found1(named: CampaignNamed, among: Thing[]): { things: Thing[] } | { answer: DvIntentResult } {
      const all = meant(named, among)
      const live = all.filter(runs)
      if (live.length === 1) return { things: live }
      if (live.length > 1 && named.by === 'day') return { things: live }
      if (live.length > 1) return { answer: whichOf(live, `${live.length} ${kindsSaid(kind)} have ${named.by === 'name' ? quoted(named.name) : 'that'} in their name. Which one should I pause?`, 'pause-campaign', kind, 'Which one?') }
      if (all.length) return { things: [all.sort((a, b) => byDay(b, a))[0]!] }
      if (named.by === 'name' && !named.exact) {
        const parts = nameParts(named.name).map((name) => meant({ by: 'name', name }, among))
        if (parts.length > 1 && parts.every((part) => part.length)) return { things: parts.flatMap((part) => part.filter(runs).slice(0, 1).concat(part.some(runs) ? [] : part.slice(0, 1))) }
      }
      const none = named.by === 'day' ? `Nothing goes out on ${weekday(named.day)}.` : named.by === 'next' ? nothing : `I can’t find ${kind === 'journey' ? 'a journey' : kind === null ? 'a journey or a campaign' : `${kind === 'email' ? 'an' : 'a'} ${kind === 'campaign' ? 'campaign' : NOUN[kind]}`}${named.by === 'name' ? ` called ${quoted(named.name)}` : ''}.`
      if (!running.length) return { answer: say(named.by === 'next' ? none : `${none} ${nothing}`) }
      return { answer: whichOf(running, `${none} ${running.length === 1 ? 'This is' : 'These are'} ${kind === 'journey' ? 'running' : 'scheduled'}. Which one should I pause?`, 'pause-campaign', kind, kind === 'journey' ? 'Running journeys' : 'Scheduled') }
    }
  }

  function pauseCard(list: Thing[], ask: { later?: string; unclear?: string; stays?: Thing[] }, left: Thing[] = []): DvIntentResult {
    const allowed = list.filter((thing) => mayPause(thing.kind))
    if (!allowed.length) return say(refused(new Set(list.map(({ kind }) => kind))))
    if (allowed.length > PAUSED_AT_ONCE) return say(`That is ${allowed.length}. I pause up to ${PAUSED_AT_ONCE} at a time, so that you can check each one. Tell me which.`)
    const [first] = allowed
    const several = allowed.length > 1
    const noun = several ? (allowed.every(({ kind }) => kind === 'journey') ? 'journeys' : allowed.every(({ kind }) => kind !== 'journey') ? 'campaigns' : 'of them') : first!.kind === 'journey' ? 'journey' : 'campaign'
    // Said beside it and not understood: a pause is of the whole thing, for everybody.
    if (ask.unclear) return say(`I can’t work out ${quoted(ask.unclear)}. I can pause ${several ? `all ${allowed.length} ${noun}` : `the whole ${noun}`}, for everybody in ${several ? 'them' : 'it'}.`, { quickReplies: [chip(`Pause ${several ? `${allowed.length} ${noun}` : first!.name}`, several ? `Pause all ${noun}` : campaignSaid('pause-campaign', first!.kind, first!.name), 'circle-pause')] })
    closeOlder((act) => act.kind === 'pause-campaigns' && act.of.some(({ kind, id }) => allowed.some((thing) => thing.kind === kind && thing.id === id)))
    const button: JobCardProps['button'] = {
      label: several ? (noun === 'of them' ? `Pause all ${allowed.length}` : `Pause ${allowed.length} ${noun}`) : `Pause ${noun}`, does: 'confirm',
      act: { kind: 'pause-campaigns', of: allowed.map(({ kind, id, name, status }) => ({ kind, id, name, was: { status, sentDate: kind === 'journey' ? null : (kind === 'text' ? sms.getSmsCampaign(id)?.sentDate : store.getCampaign(id)?.sentDate) ?? null } })) },
    }
    const notes = [
      ...(ask.stays?.length ? [`${listed(ask.stays.map(({ name }) => quoted(name)))} ${ask.stays.length === 1 ? 'stays' : 'stay'} on.`] : []),
      ...left.map(whyNot),
      ...(ask.later ? [`I can’t wait ${/^(?:until|till|til|for|from)\b/i.test(ask.later) ? 'or switch it on again by myself' : 'with it'} (${quoted(ask.later)}): it is paused when you press the button, and stays so until you switch it on again.`] : []),
      ...(list.length > allowed.length ? [refused(new Set(list.filter((thing) => !allowed.includes(thing)).map(({ kind }) => kind)))] : []),
    ]
    const check = `Check ${several ? 'them' : 'it'}, then press ${button.label}.`
    if (several) {
      const items: JobItem[] = allowed.map((thing) => ({ id: `${thing.kind}:${thing.id}`, title: thing.name, subtitle: [kindLine(thing), thing.day ? when(thing) : '', inside(thing) ? `${count(inside(thing))} still in it` : ''].filter(Boolean).join(' · '), statuses: [{ status: thing.status, type: 'campaign' }], act: pageOf(thing) }))
      const what = allowed.every(({ kind }) => kind === 'journey') ? 'Once paused, nobody new starts them, and everyone in them waits where they are.' : allowed.every(({ kind }) => kind !== 'journey') ? 'They become drafts, and don’t go out until somebody schedules them again.' : 'Journeys stop where they are, and campaigns become drafts.'
      return show([`I can pause ${several ? `these ${allowed.length}` : 'it'}.`, what, ...notes, check].join(' '), { title: `${allowed.length} to pause`, items, button, state: 'open' }, {
        speech: [`I can pause ${allowed.length <= SHOWN ? listed(allowed.map(({ name }) => name)) : `these ${allowed.length}`}.`, what, ...notes, check].join(' '),
        about: `Pause ${allowed.length} ${noun}`,
      })
    }
    const thing = first!
    const stay = inside(thing)
    const what = thing.kind === 'journey'
      ? `Once it is paused, nobody new starts ${quoted(thing.name)}${stay ? `, and the ${plural(stay, 'person', 'people')} who ${stay === 1 ? 'has' : 'have'} not finished it ${stay === 1 ? 'waits' : 'wait'} where they are` : ''}.`
      : `${quoted(thing.name)} won’t go out${thing.day ? ` on ${day(thing.day)}` : ''}. It becomes a draft and keeps what is in it.`
    const card: JobCardProps = { title: thing.name, subtitle: kindLine(thing), statuses: [{ status: thing.status, type: 'campaign' }], rows: pauseRows(thing), button, state: 'open' }
    return show([what, ...notes, check].join(' '), card, { about: campaignSaid('pause-campaign', thing.kind, thing.name) })
  }

  /** What a card says of one that is paused: how it goes on, and who is in it. */
  const pauseRows = (thing: Thing): JobRow[] => [...rowsOf(thing).filter(({ label }) => label !== 'Revenue'), ...(inside(thing) ? [{ label: 'Still in it', value: count(inside(thing)) }] : [])]
  const thingNow = ({ kind, id }: Pick<Thing, 'kind' | 'id'>): Thing | undefined => things(kind).find((thing) => thing.id === id)
  const stampOf = ({ kind, id }: Pick<Thing, 'kind' | 'id'>): string | null => (kind === 'journey' ? store.journeyStamp(id) : kind === 'text' ? sms.smsStamp(id) : store.campaignStamp(id))

  function confirmPause(card: JobCardProps, of: Extract<JobAct, { kind: 'pause-campaigns' }>['of']): DaVinciToastInput | null {
    // The card can be older than the role.
    if (!of.every(({ kind }) => mayPause(kind))) return { tone: 'warning', title: 'Your role can’t pause this', sub: 'Nothing was changed.' }
    // Where each stands by now: one that has gone out meanwhile is not stopped.
    store.catchUp()
    sms.catchUp()
    const done: typeof of = []
    const why: string[] = []
    for (const entry of of) {
      const thing = thingNow(entry)
      const { kind, id, name } = entry
      if (!thing) why.push(`${quoted(name)} is not there any more.`)
      else if (thing.name !== name) why.push(`${quoted(name)} is called ${quoted(thing.name)} now. Ask again, and the card is up to date.`)
      else if (!runs(thing)) why.push(whyNot(thing))
      else {
        // As it stands on the press, not when the card was made: another day may have been set since.
        done.push({ kind, id, name, was: { status: thing.status, sentDate: (kind === 'journey' ? null : kind === 'text' ? sms.getSmsCampaign(id)?.sentDate : store.getCampaign(id)?.sentDate) ?? null } })
        if (kind === 'journey') store.setJourneyStatus(id, 'Paused')
        else if (kind === 'text') sms.pauseSmsCampaign(id)
        else store.pauseCampaign(id)
      }
    }
    if (!done.length) {
      card.state = 'closed'
      return { tone: 'warning', title: 'Nothing was paused', sub: why.join(' ') }
    }
    showStatus(card)
    card.state = 'done'
    // Only what was paused is taken back, and only while nobody has worked on it.
    if (card.button) card.button = { ...card.button, act: { kind: 'pause-campaigns', of: done } }
    const [one] = done
    card.result = [done.length > 1 ? `${done.length} are paused.` : one!.kind === 'journey' ? 'The journey is paused.' : 'It is a draft again and won’t go out.', ...why].join(' ')
    card.undo = { kind: 'pause-campaigns', day: isoDate(new Date()), stamps: done.map((entry) => stampOf(entry) ?? '') }
    // Of several kinds there is no one page: each row opens its own.
    if (done.length > 1 && new Set(done.map(({ kind }) => kind)).size > 1) return null
    card.link = done.length > 1 ? { label: one!.kind === 'journey' ? 'Open journeys' : 'Open campaigns', act: { kind: 'open-page', routeName: one!.kind === 'journey' ? 'Journeys' : one!.kind === 'text' ? 'SmsCampaigns' : 'EmailCampaigns' } }
      : { label: one!.kind === 'journey' ? 'Open journey' : 'Open draft', act: pageOf(thingNow(one!)!) }
    return null
  }

  /** How each on the card stands now. */
  function showStatus(card: JobCardProps): void {
    const now = new Map(things(null).map((thing) => [`${thing.kind}:${thing.id}`, thing]))
    card.items?.forEach((item) => { item.statuses = now.has(item.id) ? [{ status: now.get(item.id)!.status, type: 'campaign' }] : [] })
    const act = card.button?.act
    const one = act?.kind === 'pause-campaigns' && !card.items ? now.get(`${act.of[0]!.kind}:${act.of[0]!.id}`) : undefined
    if (one) Object.assign(card, { statuses: [{ status: one.status, type: 'campaign' }], rows: pauseRows(one) })
  }

  /** Why one stays as it is when a pause is taken back, as a sentence. */
  function staysAs({ kind, id, name }: Pick<Thing, 'kind' | 'id' | 'name'>, isTouched: boolean): string {
    const thing = thingNow({ kind, id })
    if (!thing) return `${quoted(name)} is not there any more.`
    if (runs(thing)) return `${quoted(thing.name)} is ${kind === 'journey' ? 'running' : 'scheduled'} already.`
    if (thing.status === 'Sent' || thing.status === 'Sending') return `${quoted(thing.name)} has gone out.`
    return `${quoted(thing.name)} stays ${kind === 'journey' ? 'paused' : 'a draft'}: ${isTouched ? 'somebody has worked on it since' : 'its time to go out has passed'}.`
  }
  function undoPause(card: JobCardProps, of: Extract<JobAct, { kind: 'pause-campaigns' }>['of']): DaVinciToastInput | null {
    if (!of.every(({ kind }) => mayPause(kind))) return { tone: 'warning', title: 'Your role can’t switch this on again', sub: 'It stays paused.' }
    const stamps = card.undo?.kind === 'pause-campaigns' ? card.undo.stamps : []
    delete card.undo
    const back: typeof of = []
    const stay: string[] = []
    of.forEach((entry, i) => {
      const { kind, id, was } = entry
      const isTouched = stampOf(entry) !== stamps[i]
      const isBack = !isTouched && (kind === 'journey' ? thingNow(entry)?.status === 'Paused' && !store.setJourneyStatus(id, 'Active')
        : kind === 'text' ? sms.resumeSmsCampaign(id, { status: was.status as 'Scheduled', sentDate: was.sentDate }) : store.resumeCampaign(id, was))
      if (isBack) back.push(entry)
      else stay.push(staysAs(entry, isTouched))
    })
    showStatus(card)
    if (!back.length) {
      card.result = stay.join(' ')
      return { tone: 'warning', title: 'Nothing was taken back', sub: stay.join(' ') }
    }
    card.state = 'undone'
    delete card.link
    card.result = [back.length > 1 ? `Taken back: ${back.length} are on again.` : back[0]!.kind === 'journey' ? 'Taken back: the journey is running again.' : 'Taken back: it is scheduled again.', ...stay].join(' ')
    return null
  }

  // ── Putting one on again: on its page, because it writes to people ─────────

  function resume(ask: OneCampaignAsk): DvIntentResult {
    const pool = seen(ask.kind)
    if (!pool.length) return say(NONE(ask.kind))
    const [named] = ask.which
    const isOff = (thing: Thing) => (thing.kind === 'journey' ? thing.status !== 'Active' : thing.status === 'Draft')
    if (!named || named.by === 'shown') {
      const list = pool.filter(isOff).sort((a, b) => Number(b.status === 'Paused') - Number(a.status === 'Paused'))
      return list.length ? whichOf(list, `Which ${ask.kind === 'journey' ? 'journey' : ask.kind ? 'campaign' : 'one'} do you mean?`, 'resume-campaign', ask.kind, 'Not running') : say(`Every ${ask.kind === 'journey' ? 'journey is running' : 'campaign is scheduled or has gone out'}, so there is nothing to put on again.`)
    }
    const all = meant(named, pool)
    const off = all.filter(ask.sends ? isWaitingToGo : isOff)
    if (!all.length) {
      const paused = pool.filter((thing) => (thing.kind === 'journey' ? thing.status === 'Paused' : thing.status === 'Draft'))
      const none = `I can’t find ${ask.kind === 'journey' ? 'a journey' : 'one'} called ${quoted(named?.by === 'name' ? named.name : 'that')}.`
      return paused.length ? whichOf(paused, `${none} ${paused.length === 1 ? 'This one is' : 'These are'} not running. Which one do you mean?`, 'resume-campaign', ask.kind, 'Not running') : say(none)
    }
    if (off.length > 1) return whichOf(off, `${off.length} fit that name. Which one do you mean?`, 'resume-campaign', ask.kind, 'Which one?')
    const thing = off[0] ?? all[0]!
    const card = lookCard(thing)
    if (thing.kind !== 'journey' && isWaiting(thing.status)) return show(`${quoted(thing.name)} is scheduled${ask.sends ? '' : ' already'}${thing.day ? ` for ${day(thing.day)}` : ''}.${ask.sends ? ' I don’t send campaigns myself: open it to send it sooner.' : ''}`, card, { about: aboutOf(thing) })
    if (!off.length) return show(thing.kind === 'journey' ? `${quoted(thing.name)} is running already.` : `${quoted(thing.name)} ${thing.status === 'Sending' ? 'is already going out' : `went out${thing.day ? ` on ${day(thing.day)}` : ''}`}. To send it again, duplicate it in ${thing.kind === 'text' ? 'SMS Campaigns' : 'Email Campaigns'}.`, card, { about: aboutOf(thing) })
    if (thing.kind === 'journey') {
      const blocker = activationBlocker(store.getFlow(thing.id) ?? [])
      return show(`A journey writes to people as soon as it is on, so you switch ${quoted(thing.name)} on yourself, on its own page.${blocker ? ` First it needs this: ${blocker}` : ''}`, card, { about: aboutOf(thing) })
    }
    card.button = { ...card.button!, label: 'Open draft' }
    return show(`${quoted(thing.name)} is a draft. You send or schedule it yourself, on its own page: what is filled in is still there.`, card, { about: aboutOf(thing) })
  }

  // ── How one is doing ───────────────────────────────────────────────────────

  function look(ask: OneCampaignAsk): DvIntentResult {
    const pool = seen(ask.kind)
    if (!pool.length) return say(NONE(ask.kind))
    const [named] = ask.which
    if (!named || named.by === 'shown') return whichOf([...pool].sort((a, b) => Number(runs(b)) - Number(runs(a)) || byDay(b, a)), `Which ${ask.kind === 'journey' ? 'journey' : ask.kind === 'text' ? 'text campaign' : 'campaign'} do you mean?`, 'find-campaign', ask.kind, 'Which one?')
    const all = meant(named, pool)
    if (!all.length) return say(named.by === 'name' ? `I can’t find ${ask.kind === 'journey' ? 'a journey' : 'a campaign'} called ${quoted(named.name)} in this account.` : named.by === 'day' ? `Nothing goes out on ${weekday(named.day)}.` : `No ${ask.kind === 'campaign' || !ask.kind ? 'campaign' : NOUN[ask.kind]} is scheduled.`)
    if (all.length > 1) return whichOf([...all].sort((a, b) => byDay(b, a)), `${all.length} ${kindsSaid(ask.kind)} have ${named.by === 'name' ? quoted(named.name) : 'that'} in their name. Which one do you mean?`, 'find-campaign', ask.kind, 'Which one?')
    const thing = all[0]!
    const pauses = runs(thing) && mayPause(thing.kind)
    return show(howItIs(thing), lookCard(thing), { about: aboutOf(thing), ...(pauses ? { quickReplies: [chip('Pause it', campaignSaid('pause-campaign', thing.kind, thing.name), 'circle-pause')] } : {}) })
  }
  function howItIs(thing: Thing): string {
    const name = quoted(thing.name)
    if (thing.kind === 'journey') {
      const { enrolled, completed, revenue } = store.journeys.find(({ id }) => id === thing.id)!
      const on = thing.status === 'Active' ? 'is running' : thing.status === 'Paused' ? 'is paused' : 'is a draft and has not started yet'
      return enrolled ? `${name} ${on}. ${plural(enrolled, 'person has', 'people have')} entered it, ${count(completed)} have finished${revenue ? `, and it has brought in ${dollars(revenue)}` : ''}.` : `${name} ${on}. Nobody has entered it yet.`
    }
    if (hasFigures(thing)) {
      if (thing.kind === 'text') {
        const campaign = sms.getSmsCampaign(thing.id)!
        return `${name} ${thing.status === 'Sending' ? 'is going out now' : `went out on ${day(thing.day!)}`} to ${plural(campaign.sent, 'contact')}: ${formatRate(smsRates(campaign).click)} clicked.`
      }
      const { metrics } = store.getCampaign(thing.id)!
      return `${name} ${thing.status === 'Sending' ? 'is going out now' : `went out on ${day(thing.day!)}`} to ${plural(metrics.sent, 'contact')}. ${formatRate(openRate(metrics))} opened it, ${formatRate(clickRate(metrics))} clicked, ${count(metrics.unsubscribes)} unsubscribed, and it brought in ${dollars(metrics.revenue)}.`
    }
    return thing.status === 'Scheduled' || thing.status === 'Recurring' ? `${name} is ${thing.status.toLowerCase()}${thing.day ? ` for ${when(thing)}` : ''}.` : thing.status === 'Draft' ? `${name} is a draft and has not gone out.` : `${name} has gone out. Its figures show once they come in.`
  }

  // ── Two side by side ───────────────────────────────────────────────────────

  function compare(ask: CompareAsk): DvIntentResult {
    const { kind } = ask
    if (ask.mixed) return say('I can set an email beside an email, a text beside a text and a journey beside a journey: a text has no opens and a journey no single send, so their figures don’t compare.')
    if (ask.which.some((named) => named.by === 'shown')) return say('I’m not sure which ones you mean. Give me two names, or say “my last two campaigns”.')
    // Those that are sent first: the figures of one still going out change by the hour.
    const pool = seen(kind).filter(hasFigures).sort((a, b) => Number(b.status === 'Sent') - Number(a.status === 'Sent') || byDay(b, a))
    const all: NonNullable<JobCardProps['button']> = { label: kind === 'journey' ? 'Open journey reports' : kind === 'text' ? 'Open SMS campaigns' : 'Open campaign reports', does: 'open', act: { kind: 'open-page', routeName: kind === 'journey' ? 'JourneyReports' : kind === 'text' ? 'SmsCampaigns' : 'CampaignReports' } }
    const nouns = kind === 'journey' ? 'journeys' : kind === 'text' ? 'text campaigns' : 'campaigns'
    if (pool.length < 2) return say(pool.length ? `Only one of your ${nouns} has figures so far, ${quoted(pool[0]!.name)}, so there is nothing to put beside it yet.` : `None of your ${nouns} has figures to compare yet.`)
    const notes: string[] = []
    const picked: Thing[] = []
    for (const named of ask.which) {
      // "The Halloween campaign with the one before": the one that went out before it.
      const sent = pool.filter((thing) => thing.day).sort((x, y) => byDay(y, x))
      const found = named.by === 'before' ? sent.slice(sent.indexOf(picked[0]!) + 1, sent.indexOf(picked[0]!) + 2) : meant(named, pool)
      if (named.by === 'before' && !found.length) return otherOf(picked[0]!, pool, `Nothing went out before ${quoted(picked[0]!.name)}.`)
      if (!found.length) {
        const waiting = named.by === 'name' ? meant(named, seen(kind)) : []
        const why = waiting[0] ? `${quoted(waiting[0].name)} has not gone out yet, so it has no figures.` : `I can’t find a ${kind === 'journey' ? 'journey' : kind === 'text' ? 'text campaign' : 'campaign'}${named.by === 'name' ? ` called ${quoted(named.name)}` : ' that far back'}.`
        const beside = picked[0]
        return beside ? otherOf(beside, pool, why) : say(`${why} The last ones are ${listed(pool.slice(0, 3).map(({ name }) => quoted(name)))}.`)
      }
      if (found.length > 1 && named.by === 'name') notes.push(`${found.length} have ${quoted(named.name)} in their name: this is the latest.`)
      picked.push(found.find((thing) => !picked.includes(thing)) ?? found[0]!)
    }
    let [a, b] = picked
    if (a && !b) return otherOf(a, pool)
    // "Compare Halloween with my last campaign", when Halloween was the last: the one before stands beside it.
    if (a === b) {
      b = pool.find((thing) => thing !== a)!
      notes.push(`Those are the same one, so the ${kind === 'journey' ? 'next journey' : 'one before'} stands beside it.`)
    }
    if (ask.more) notes.push(ask.more === 'all' ? 'These are the last two.' : `I compare two at a time: these are the ${ask.which[0]?.by === 'last' ? 'last' : 'first'} two.`)
    const { rows, words } = kind === 'journey' ? journeyFigures(a!, b!) : kind === 'text' ? textFigures(a!, b!) : emailFigures(a!, b!)
    const columns = [a!, b!].map((thing) => ({ title: thing.name, subtitle: thing.kind === 'journey' ? thing.status : when(thing), act: pageOf(thing) }))
    return show([...notes, words].join(' '), { title: 'Side by side', compare: { columns, rows }, button: all, state: 'open' }, { about: compareSaid(kind, [a!.name, b!.name]) })
  }

  function otherOf(thing: Thing, pool: Thing[], why = ''): DvIntentResult {
    const others = pool.filter((entry) => entry !== thing).slice(0, 3)
    return waitFor('other', `Compare the ${thing.kind === 'journey' ? 'journey' : thing.kind === 'text' ? 'text campaign' : 'campaign'} ${quoted(thing.name)}`, say(`${why ? `${why} ` : ''}Which one should I put beside ${quoted(thing.name)}?`, {
      speech: `${why ? `${why} ` : ''}Which one should I put beside ${quoted(thing.name)}? ${listed(others.map(({ name }) => name), 'or')}?`,
      quickReplies: others.map((other) => chip(other.name, compareSaid(thing.kind, [thing.name, other.name]), 'columns-2')),
    }), others.map(({ name }) => name))
  }

  type Figures = { rows: JobComparison['rows']; words: string }
  /** The column with more, or with less where less is better. None when they are the same. */
  const best = (a: number, b: number, less = false) => (a === b ? {} : { best: (less ? a < b : a > b) ? 0 : 1 })

  function emailFigures(a: Thing, b: Thing): Figures {
    const [x, y] = [a, b].map(({ id }) => store.getCampaign(id)!.metrics) as [CampaignMetrics, CampaignMetrics]
    const reach = (m: typeof x) => delivered(m.sent)
    const left = (m: typeof x) => (reach(m) ? Math.round((m.unsubscribes / reach(m)) * 1000) / 10 : 0)
    const each = (m: typeof x) => (reach(m) ? m.revenue / reach(m) : 0)
    const both = (read: (m: typeof x) => number, text: (value: number) => string) => [text(read(x)), text(read(y))]
    return {
      rows: [
        { label: 'Sent', values: both((m) => m.sent, count) },
        { label: 'Delivered', values: both((m) => deliveryRate(m.sent), formatRate) },
        { label: 'Opened', values: both(openRate, formatRate), ...best(openRate(x), openRate(y)) },
        { label: 'Clicked', values: both(clickRate, formatRate), ...best(clickRate(x), clickRate(y)) },
        { label: 'Unsubscribed', values: both(left, formatRate), ...best(left(x), left(y), true) },
        { label: 'Revenue', values: both((m) => m.revenue, dollars), ...best(x.revenue, y.revenue) },
        { label: 'Per email', values: both(each, formatCurrencyCents), ...best(each(x), each(y)) },
      ],
      words: verdict([a, b], [openRate(x), openRate(y)], [x.revenue, y.revenue], [x.sent, y.sent], both(each, formatCurrencyCents)),
    }
  }

  /** Which one did better, in opens and in money, and whether they can be set against each other at all. */
  function verdict([a, b]: Thing[], opens: number[], money: number[], sent: number[], each: string[]): string {
    const name = (i: number) => quoted((i ? b! : a!).name)
    const [o, m] = [opens[0]! >= opens[1]! ? 0 : 1, money[0]! >= money[1]! ? 0 : 1]
    const more = (i: number, values: string[]) => `${values[i]} against ${values[1 - i]}`
    const [rates, sums] = [opens.map(formatRate), money.map(dollars)]
    const uneven = Math.max(...sent) > 5 * Math.min(...sent) ? ` They went to very different numbers of contacts, ${count(sent[0]!)} and ${count(sent[1]!)}: the rates and the revenue per email, ${each[0]} and ${each[1]}, say more than the totals.` : ''
    if (rates[0] === rates[1] && sums[0] === sums[1]) return `They did the same: ${rates[0]} opened each, and each brought in ${sums[0]}.`
    if (rates[0] === rates[1]) return `Both were opened by ${rates[0]}. ${name(m)} brought in more, ${more(m, sums)}.${uneven}`
    if (sums[0] === sums[1]) return `${name(o)} was opened more, ${more(o, rates)}. Each brought in ${sums[0]}.${uneven}`
    return o === m
      ? `${name(o)} did better: ${more(o, rates)} opened it, and it brought in ${more(m, sums)}.${uneven}`
      : `${name(o)} was opened more, ${more(o, rates)}. ${name(m)} brought in more, ${more(m, sums)}.${uneven}`
  }

  function textFigures(a: Thing, b: Thing): Figures {
    const [x, y] = [a, b].map(({ id }) => sms.getSmsCampaign(id)!)
    const [r, s] = [smsRates(x!), smsRates(y!)]
    const i = r.click >= s.click ? 0 : 1
    return {
      rows: [
        { label: 'Sent', values: [count(x!.sent), count(y!.sent)] },
        { label: 'Delivered', values: [formatRate(r.delivery), formatRate(s.delivery)], ...best(r.delivery, s.delivery) },
        { label: 'Clicked', values: [formatRate(r.click), formatRate(s.click)], ...best(r.click, s.click) },
        { label: 'Clicks', values: [count(x!.clicks), count(y!.clicks)], ...best(x!.clicks, y!.clicks) },
      ],
      words: r.click === s.click ? `They did the same: ${formatRate(r.click)} clicked each.` : `${quoted((i ? b : a).name)} got more clicks: ${formatRate([r, s][i]!.click)} of the contacts it reached, against ${formatRate([r, s][1 - i]!.click)}.`,
    }
  }

  function journeyFigures(a: Thing, b: Thing): Figures {
    const [x, y] = [a, b].map((thing) => store.journeys.find(({ id }) => id === thing.id)!)
    const share = ({ enrolled, completed }: { enrolled: number; completed: number }) => (enrolled ? Math.round((completed / enrolled) * 1000) / 10 : 0)
    const each = ({ enrolled, revenue }: { enrolled: number; revenue: number }) => (enrolled ? revenue / enrolled : 0)
    const i = x!.revenue >= y!.revenue ? 0 : 1
    return {
      rows: [
        { label: 'Entered', values: [count(x!.enrolled), count(y!.enrolled)] },
        { label: 'Finished', values: [formatRate(share(x!)), formatRate(share(y!))], ...best(share(x!), share(y!)) },
        { label: 'Revenue', values: [dollars(x!.revenue), dollars(y!.revenue)], ...best(x!.revenue, y!.revenue) },
        { label: 'Per person', values: [formatCurrencyCents(each(x!)), formatCurrencyCents(each(y!))], ...best(each(x!), each(y!)) },
      ],
      words: x!.revenue === y!.revenue ? (x!.revenue ? `They have brought in the same, ${dollars(x!.revenue)} each.` : 'Neither has brought in any revenue so far.')
        : `${quoted((i ? b : a).name)} has brought in more: ${dollars([x!, y!][i]!.revenue)} against ${dollars([x!, y!][1 - i]!.revenue)}.`,
    }
  }

  // ── A text message ─────────────────────────────────────────────────────────

  const audiences = useTextAudiences(accountId)
  /** Those who agreed to texts: whoever "everyone" is, a text goes to them. */
  const AGREED = /\bopt(?:ed)?[- ]?in\b|\bagreed\b|\b(?:sms|texts?|mobile|phone)(?: messages?)? (?:list|subscribers?|customers?|contacts?)\b|\bsubscribed to (?:sms|texts?)\b/i
  const EVERYONE = /^(?:everyone|everybody|(?:all|every)(?: of)?(?: my| our| the)? ?(?:contacts?|customers?|subscribers?|people|buyers?|shoppers?)?|(?:my|our|the) (?:customers|contacts|subscribers|people|shoppers))$/i

  /** Whether there is an audience a request read as "maybe" can be for. */
  const isAudience = (said: string): boolean => !!audienceMeant(said, audiences.value)

  function draftText(ask: TextAsk, shown: Audience | null): DvIntentResult {
    if (!usePlgStore().entitlements.sms) return show('Text messages are not part of this account’s plan, so I can’t draft one here.', { title: 'Text messages', subtitle: 'Reach customers by text', button: { label: 'See plans', does: 'open', act: { kind: 'open-page', routeName: 'Billing' } }, state: 'open' })
    if (!may('marketing.campaigns.create')) return say('Your role can’t create campaigns. Someone who does can write it in SMS Campaigns.')
    const all = audiences.value
    const offered = all.filter(({ count: size }) => size > 0).slice(0, SHOWN)
    const askWho = (lead: string, some = offered) => waitFor('audience', textSaid({ ...ask, audience: null }), say(`${lead} Who should get it?`.trim(), {
      speech: `${lead} Who should get it? ${listed(some.map(({ name }) => name), 'or')}?`.trim(),
      quickReplies: some.map(({ name, count: size }) => chip(`${name} · ${count(size)}`, textSaid(ask, name), 'users')),
    }), some.map(({ name }) => name))
    if (!all.some(({ count: size }) => size > 0)) return say('There is nobody in this account who can get a text yet: a contact needs a phone number, and has to agree to texts.')
    const said = ask.audience
    if (!said) return askWho(ask.sends ? 'I write it as a draft, and you send it from its own page.' : '')
    const isThem = /^(?:them|these|those|(?:these|those|this|that) .+)$/i.test(said)
    if (isThem && !shown) return askWho('I’m not sure who you mean.')
    const wanted = isThem ? shown!.name : said
    const agreed = all.find(({ name }) => name === (accounts.signedUp ? 'All contacts' : 'SMS Opted-In'))
    const everyone = !isThem && (EVERYONE.test(wanted.trim()) || AGREED.test(wanted))
    const exact = all.find(({ name }) => plainly(name) === plainly(wanted))
    let audience = exact ?? (everyone ? agreed : undefined)
    if (!audience) {
      // Looked up as for a tag or a file: "my VIPs in Texas" are not all of the VIPs.
      const found: Found = isThem ? { who: shown! } : ONE_PERSON.test(wanted) ? { several: [] } : lookUp(wanted, undefined, true)
      if ('none' in found) return askWho(found.none)
      const several = 'several' in found ? found.several : found.who.of === 'any' ? found.who.all : []
      const some = all.filter(({ name }) => several.some((who) => who.name === name))
      if (some.length > 1) return askWho('who' in found ? 'A text goes to one list or segment at a time.' : `${some.length} fit that name.`, some)
      if ('several' in found || found.who.of === 'person') return askWho('I can draft a text for a list or a segment, and not for one person.')
      const { who } = found
      if (who.of === 'tag') return askWho(`A text goes to a list or a segment, and not to a tag such as ${quoted(who.tag)}.`)
      if (who.of === 'both' || who.of === 'but' || who.of === 'any') return askWho(`A text goes to a list or a segment, and there is none for ${quoted(who.name)} yet.`)
      if (who.of === 'rules') return say(`A text goes to a list or a segment, and there is none for ${quoted(wanted)} yet. Create the segment and save it first, then ask me again.`, { quickReplies: [chip('Create the segment', `Create a segment of ${wanted}`, 'users')] })
      audience = who.of === 'segment' || who.of === 'list' ? all.find(({ name }) => name === who.name) : who.of === 'all' || who.of === 'buyers' || who.of === 'Subscribed' ? agreed : undefined
    }
    if (!audience) return askWho(`I can’t find a list or a segment for ${quoted(wanted)}.`)
    if (!audience.count) return askWho(`Nobody in ${quoted(audience.name)} can get a text yet.`)

    // "Change the words": of the text on the card.
    if (ask.other) return waitFor('message', textSaid({ audience: audience.name, message: null, about: null, at: ask.at }), say('What should it say? Give me the words, or tell me what it is about.'))

    const copy = textCopy(ask, audience.name)
    // "Make it funnier", and nobody had other words for it.
    const isSame = newestText()?.input.audience === audience.name && newestText()?.input.message === copy.message
    // "Send it", said of one that is saved: it is there, and is sent from its own page.
    const saved = ask.sends ? savedText(audience.name, copy.message) : undefined
    if (saved) return show('It is saved as a draft. Open it to send or schedule it: I don’t send messages myself.', { title: saved.name, subtitle: 'Text campaign', statuses: [{ status: 'Draft', type: 'campaign' }], rows: rowsOf(saved), button: pageButton(saved), state: 'open' }, { about: textSaid(ask, audience.name) })
    const sends = ask.at ? sendsAt(ask.at) : null
    const input: TextDraftInput = {
      name: `${copy.name} — ${audience.name}`, messagePreview: copy.message, message: copy.message, audience: audience.name, sentDate: null, fromNumber: '+61481074914',
      optOutConfirmed: false, scheduleType: sends ? 'scheduled' : 'now', scheduleDate: sends?.date ?? null, scheduleTime: sends?.time ?? null,
    }
    closeOlder((act) => act.kind === 'new-text')
    const whole = smsText(copy.message, accounts.signedUp ? accounts.activeAccount.name : undefined)
    const size = smsSize(whole)
    const kept = isSame ? undefined : savedText(audience.name)
    const notes = [
      ...(kept ? [`${quoted(kept.name)} stays in SMS Campaigns as you saved it: this is another one.`] : []),
      ...(!ask.unclear ? [] : /^(?:an? )?(?:e-?mail|newsletter)$/i.test(ask.unclear) ? ['I do one at a time: ask me for the email next.'] : /^(?:two|three|four|five|\d+|a few|several|some|a couple(?: of)?|multiple)$/i.test(ask.unclear) ? ['I draft one text at a time.'] : [`Not in it: ${quoted(ask.unclear)}.`]),
      ...(ask.style && !ask.message ? [`Not in it: ${quoted(ask.style)}. Give me the words, and I put them in.`] : []),
      ...(everyone && !exact ? [`A text goes only to people who agreed to get texts, so it is for ${quoted(audience.name)}.`] : []),
      ...(!accounts.signedUp && !everyone && !AGREED.test(audience.name) && !/^SMS /.test(audience.name) ? ['Of these, only the ones who agreed to texts get it.'] : []),
      ...(ask.at && !sends ? [`I can’t tell when ${quoted(ask.at)} is: you set the time on its page.`] : []),
      ...(size.parts > 1 ? [`It is long: each contact gets ${size.parts} texts.`] : []),
    ]
    const close = `${ask.sends || sends ? 'I only save it as a draft: you send or schedule it on its own page.' : 'Nothing is sent: you do that on its own page.'}`
    const check = 'Check it, then press Save as draft.'
    const lead = isSame ? `This is the same text as before, for ${audience.name}. Give me the words you want, or tell me what it is about.` : `Here is a text for ${audience.name}, ${plural(audience.count, 'contact')}.`
    return show([lead, ...notes, check, close].join(' '), {
      title: input.name,
      message: whole,
      rows: [
        { label: 'To', value: `${audience.name}, ${plural(audience.count, 'contact')}` },
        { label: 'Length', value: `${size.parts} SMS, ${size.length} of ${size.capacity} characters` },
        ...(sends ? [{ label: 'Planned for', value: `${day(sends.date)}, ${clock(sends.time)}` }] : []),
      ],
      button: { label: 'Save as draft', does: 'confirm', act: { kind: 'new-text', input } },
      state: 'open',
    }, {
      speech: [lead, `It says: ${copy.message.replace(/:?\s*\{\{link\}\}/, ', with a link').replace(/(?<![.!?])$/, '.')}`, ...notes, check, close].join(' '),
      about: textSaid(ask, audience.name),
      quickReplies: ask.message ? undefined : [chip('Say something else', 'Change the words of the text', 'pencil')],
    })
  }

  /** The text on the last card, before it is saved. */
  function newestText(): Extract<JobAct, { kind: 'new-text' }> | undefined {
    const last = [...useCopilotStore().messages].reverse().find(({ role }) => role === 'assistant')
    const cards = (last?.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : []))
    return cards.flatMap((card) => (card.type === 'job' && card.props.state === 'open' && card.props.button?.act.kind === 'new-text' ? [card.props.button.act] : []))[0]
  }

  /** The draft a card of this conversation has saved, while it is still one. */
  function savedText(to: string, message?: string): Thing | undefined {
    const cards = useCopilotStore().messages.flatMap(({ componentData }) => (componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : [])))
    const ids = cards.flatMap((card) => (card.type === 'job' && card.props.state === 'done' && card.props.undo?.kind === 'new-text' ? [card.props.undo.id] : []))
    const campaign = ids.map((id) => sms.getSmsCampaign(id)).find((entry) => entry?.status === 'Draft' && entry.audience === to && (message === undefined || entry.message === message))
    return campaign && things('text').find(({ id }) => id === campaign.id)
  }

  /** "Friday at 9am": the day to come, and nine in the morning when no hour is said. */
  function sendsAt(said: string): { date: string; time: string } | null {
    const date = dayToCome(said, new Date()) ?? dayToCome(said.replace(/^.*?\b(?:at )?\d{1,2}(?::\d{2})? ?(?:am|pm)\b,? (?:on )?/i, ''), new Date())
    if (!date) return null
    const [, hours, minutes, half] = /\b(\d{1,2})(?::(\d{2}))? ?(am|pm)\b/i.exec(said) ?? /\b(\d{1,2}):(\d{2})\b/.exec(said) ?? []
    const hour = hours ? (Number(hours) % 12) + (half?.toLowerCase() === 'pm' ? 12 : half ? 0 : Number(hours) >= 12 ? 12 : 0) : 9
    const time = `${String(hour).padStart(2, '0')}:${minutes ?? '00'}`
    return Date.parse(`${date}T${time}`) > Date.now() ? { date, time } : null
  }

  function confirmText(card: JobCardProps, { input }: Extract<JobAct, { kind: 'new-text' }>): DaVinciToastInput | null {
    if (!may('marketing.campaigns.create')) return { tone: 'warning', title: 'Your role can’t create campaigns', sub: 'Nothing was saved.' }
    if (!usePlgStore().entitlements.sms) return { tone: 'warning', title: 'Text messages are not in this plan', sub: 'Nothing was saved.' }
    const id = sms.createSmsCampaign(input)
    card.state = 'done'
    card.statuses = [{ status: 'Draft', type: 'campaign' }]
    card.result = 'Saved as a draft. Nothing was sent.'
    card.link = { label: 'Open draft', act: { kind: 'open-page', routeName: 'CreateSmsCampaign', query: { id: String(id) } } }
    card.undo = { kind: 'new-text', day: isoDate(new Date()), id }
    // "Say something else" was for the words before they were saved.
    const props = partOf(card)
    if (props) delete props.quickReplies
    return null
  }
  /** The part of the conversation a card is in. */
  const partOf = (card: JobCardProps): IntentCardsProps | undefined => useCopilotStore().messages.flatMap(({ componentData }) => componentData ?? [])
    .map((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps) : undefined)).find((props) => props?.cards?.some((entry) => entry.type === 'job' && toRaw(entry.props) === toRaw(card)))
  function undoText(card: JobCardProps, { input }: Extract<JobAct, { kind: 'new-text' }>): DaVinciToastInput | null {
    if (!may('marketing.campaigns.create')) return { tone: 'warning', title: 'Your role can’t remove campaigns', sub: 'It stays as it is.' }
    const made = card.undo?.kind === 'new-text' ? sms.getSmsCampaign(card.undo.id) : undefined
    delete card.undo
    if (!made) {
      delete card.link
      card.state = 'undone'
      card.result = 'The draft is gone already.'
      return null
    }
    const own = made.status === 'Draft' && (Object.keys(input) as (keyof TextDraftInput)[]).every((key) => (made[key] ?? null) === (input[key] ?? null))
    if (!own) return { tone: 'warning', title: 'The draft has changed since', sub: 'It stays. You can delete it in SMS Campaigns.' }
    sms.deleteSmsCampaigns([made.id])
    // A later card that opens it ("send it") has nothing to open any more.
    for (const entry of useCopilotStore().messages.flatMap(({ componentData }) => componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : []))) {
      const opens = entry.type === 'job' ? entry.props.button?.act : undefined
      if (entry.type === 'job' && opens?.kind === 'open-page' && opens.routeName === 'CreateSmsCampaign' && opens.query?.id === String(made.id)) {
        delete entry.props.button
        delete entry.props.statuses
        Object.assign(entry.props, { state: 'undone', result: 'The draft was removed.' })
      }
    }
    delete card.link
    delete card.statuses
    card.state = 'undone'
    card.result = 'The draft was removed.'
    return null
  }

  // ── Together ───────────────────────────────────────────────────────────────

  function prepare(ask: CampaignAsk): DvIntentResult {
    if (![...new Set(things(ask.kind).map(({ kind }) => kind))].some(viewing) && things(ask.kind).length) return say(ask.kind === 'journey' ? 'Your role can’t see journeys.' : 'Your role can’t see campaigns.')
    if (ask.job === 'compare-campaigns') return compare(ask)
    return ask.job === 'pause-campaign' ? pause(ask) : ask.job === 'resume-campaign' ? resume(ask) : look(ask)
  }

  return { prepare, fits, waits, isAudience, draftText, confirmPause, undoPause, confirmText, undoText }
}
