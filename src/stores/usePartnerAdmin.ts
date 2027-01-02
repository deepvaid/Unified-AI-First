import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { PartnerApp } from '@/partners/apps'
import { applicantCompany } from '@/partners/applications'
import type { Acting, Approval, ApprovalForm, ApprovalKind, Staff } from '@/partners/approvals'
import {
  COLLEAGUES, appTopic, blankFreeze, canFreeze, declinedBack, freezeApp, mayAnswer, mayWithdraw, notFixed, openFor, partnerTopic, takenBefore, takenBy, takesAway, termsTopic, topicOf, unfreezeApp,
} from '@/partners/approvals'
import type { Statement } from '@/partners/earnings'
import { dueOf, monthsAfter, monthsTo, statementFor, statementsFor } from '@/partners/earnings'
import {
  approveApp, approveProfile, approvedByAgent, askForChanges, askProfileChanges, cameOn, daysText, moveReferral, pipeline, profileQueue, rejectProfile, reviewFigures, sentOn, setHidden,
  setSeen, startTesting, waitsOf, withMaropost,
} from '@/partners/maropost'
import type { PartnerCompany, PartnerTier } from '@/partners/model'
import { PARTNER_TIERS } from '@/partners/model'
import { agreementToSign, newTerms, nextVersion, offerAfter, offerTerms, payoutGaps, takeOfferBack } from '@/partners/office'
import type { OwnTerms } from '@/partners/rates'
import { small, termsOf } from '@/partners/rates'
import type { Referral, ReferralStage } from '@/partners/referrals'
import type { PortalPlace } from '@/partners/activity'
import type { CompanyRecord } from '@/partners/seedKit'
import { TERMS_BACK, noted, partnerNotFixed, reactivate, suspend } from '@/partners/suspension'
import type { PartnerTheme } from '@/partners/themes'
import { approveTheme, newest, sendThemeBack, startThemeReview } from '@/partners/themes'
import { readyFor, reviewDays } from '@/partners/tiers'
import type { Job, Turn, Work } from '@/partners/work'
import { answerJob, appJob, appTurn, applicationJob, customerJob, dueText, inOrder, ourTurn, partnerTurn, profileJob, raiseJob, requestJob, secondPerson, themeJob } from '@/partners/work'
import { readStored, writeStored } from '@/utils/browserStorage'
import { formatCurrency } from '@/utils/formatCurrency'
import { usePartnerNetwork } from './usePartnerNetwork'
import { useUserProfile } from './useUserProfile'

const ACTING_KEY = 'mp.partner-portal.acting'

/** Maropost's side of the partner portal: app reviews, agency profiles, customer submissions, tiers and what is owed (rules: src/partners/maropost.ts). */
export const usePartnerAdmin = defineStore('partnerAdmin', () => {
  const network = usePartnerNetwork()
  const profile = useUserProfile()
  const { today } = network

  const stages = computed(() => pipeline(network.apps, today()))
  /** The apps somebody has to look at: not the ones a second person decides about. */
  const toReview = computed(() => network.apps.filter(({ app }) => withMaropost(app) && !openRequest(appTopic(app.id))))
  const figures = computed(() => reviewFigures(network.apps, toReview.value, today()))
  const profiles = computed(() => profileQueue(network.agencies))
  /** Themes with Maropost first, the longest there on top, then the newest. */
  const themeQueue = computed(() => {
    const ours = (theme: PartnerTheme) => theme.status === 'Submitted' || theme.status === 'In review'
    return [...network.themes].sort((a, b) => Number(ours(b.theme)) - Number(ours(a.theme)) || (ours(a.theme) ? 1 : -1) * newest(a.theme).sent.localeCompare(newest(b.theme).sent))
  })
  /** Applications waiting for an answer first, the oldest on top. */
  const applications = computed(() => [...network.applications].sort((a, b) => Number(b.status === 'Waiting') - Number(a.status === 'Waiting') || a.applied.localeCompare(b.applied)))

  /** Partners that say what they were suspended for is fixed, and partners that ask for other terms, until somebody answers or a second person decides. */
  const toAnswer = computed(() => network.companies.flatMap(({ id, name }) => {
    const { suspended, wish } = network.recordOf(id)
    // One thing at a time, with its own day: a fix before a wish, as its words say (answerJob).
    const since = (!openRequest(partnerTopic(id)) && suspended?.told?.on) || (!openRequest(termsTopic(id)) && wish && !wish.answer && wish.on)
    return since ? [{ id, name, since }] : []
  }))

  /** What waits for someone at Maropost, by page, the longest overdue first: `every` one, and the ones who is at work can do something about (`waits`). */
  const queues = computed(() => {
    const queue = (key: string, title: string, icon: string, to: PortalPlace, all: Parameters<typeof waitsOf>[0], mine = (_id: string) => true) => {
      const every = waitsOf(all, today())
      const waits = every.filter(({ id }) => mine(id))
      return { key, title, icon, to, every, waits, count: waits.length }
    }
    const withUs = ({ status }: { status: string }) => status === 'Submitted' || status === 'In review'
    return [
      queue('applied', 'Companies that applied', 'user-plus', { name: 'PartnerAdminPartners', query: { tab: 'applied' } }, network.applications.filter((one) => one.status === 'Waiting' && !openRequest(termsTopic(one.id))).map((one) => ({ id: one.id, name: one.business, since: one.applied }))),
      queue('answer', 'Partners to answer', 'building-2', { name: 'PartnerAdminPartners' }, toAnswer.value),
      queue('apps', 'Apps to review', 'blocks', { name: 'PartnerAdminApps' }, toReview.value.map(({ app, company }) => ({ id: app.id, name: app.name, since: cameOn(app, today()), most: reviewDays(company.tier) }))),
      queue('themes', 'Themes to try', 'palette', { name: 'PartnerAdminThemes' }, network.themes.filter(({ theme }) => withUs(theme)).map(({ theme, company }) => ({ id: theme.id, name: theme.name, since: newest(theme).sent, most: reviewDays(company.tier) }))),
      queue('profiles', 'Profiles to read', 'store', { name: 'PartnerAdminProfiles' }, network.agencies.filter(({ profile }) => profile.status === 'Pending approval').map(({ company, profile }) => ({ id: company.id, name: company.name, since: sentOn(profile) ?? today() }))),
      queue('submissions', 'Customers to contact', 'handshake', { name: 'PartnerAdminSubmissions', query: { tab: 'new' } }, network.referrals.filter(({ referral }) => referral.stage === 'Submitted').map(({ referral }) => ({ id: referral.id, name: referral.company, since: referral.dates.Submitted ?? today() }))),
      // What could not wait is late from the second day on. Nobody approves what they asked for.
      queue('approvals', 'Requests to approve', 'check-check', { name: 'PartnerAdminApprovals' }, requests.value.filter(({ one }) => !one.answer).map(({ one, app, company }) => ({ id: one.id, name: (app ?? company).name, since: one.on, ...(one.urgent && { most: 2 }) })),
        (id) => mayAnswer(requests.value.find(({ one }) => one.id === id)!.one, acting.value)),
    ]
  })
  const queueOf = (page: string) => queues.value.find((queue) => queue.key === page)!
  /** `Late, waiting 9 days`, or nothing when one is on time. The days are since it came, not since it was due. */
  function lateText(page: string, id: string): string {
    const wait = queueOf(page).every.find((one) => one.id === id)
    return wait?.late ? `Late, waiting ${daysText(wait.days)}` : ''
  }
  /** By when one is to be answered, in words; nothing for what does not wait. */
  function clockOf(page: string, id: string): { when: string; late: boolean } {
    const wait = queueOf(page).every.find((one) => one.id === id)
    return wait ? { when: dueText(wait, today()), late: wait.late } : { when: '', late: false }
  }
  /** The next to work on, after this one. */
  const nextAfter = (page: string, id: string) => queueOf(page).waits.find((one) => one.id !== id)
  /** Partners that have what the next tier takes: a person decides, once a wish for other terms is answered. */
  const toRaise = computed(() => network.companies.filter((company) => !company.suspended && !wishOf(company.id)).flatMap((company) => {
    const tier = readyFor(company, network.recordOf(company.id))
    return tier ? [{ company, tier }] : []
  }))
  /** Everything the one at work can do something about, the first thing first: what it is, why, and by when. */
  const work = computed<Work[]>(() => {
    /** The partner each is about or from. */
    const from: Record<string, (id: string) => string | undefined> = {
      answer: (id) => id,
      profiles: (id) => id,
      apps: (id) => madeApp(id)?.company.id,
      themes: (id) => network.themes.find(({ theme }) => theme.id === id)?.company.id,
      submissions: (id) => network.referrals.find(({ referral }) => referral.id === id)?.company.id,
      approvals: (id) => network.companyById(requests.value.find(({ one }) => one.id === id)?.company.id ?? '')?.id,
    }
    const jobs: Record<string, (id: string) => Job | undefined> = {
      applied: (id) => { const one = network.applications.find((applied) => applied.id === id); return one && applicationJob(one, network.checksOf(one, id)) },
      answer: (id) => answerJob(network.companyById(id)!, { fixed: openRequest(partnerTopic(id)) ? undefined : network.recordOf(id).suspended?.told?.note, wish: wishOf(id)?.text }),
      apps: (id) => appJob(madeApp(id)!),
      themes: (id) => { const made = network.themes.find(({ theme }) => theme.id === id); return made && themeJob(made.theme, made.company) },
      profiles: (id) => { const agency = network.agencies.find(({ company }) => company.id === id); return agency && profileJob(agency.company, agency.profile) },
      submissions: (id) => { const sent = network.referrals.find(({ referral }) => referral.id === id); return sent && customerJob(sent.referral, sent.company.name) },
      approvals: (id) => { const asked = requests.value.find(({ one }) => one.id === id); return asked && requestJob(asked, nameOf(asked.one.by, true), stoppedAt(asked.company.id)) },
    }
    const waits = queues.value.flatMap((queue) => queue.waits.flatMap((wait) => {
      const job = jobs[queue.key]!(wait.id)
      return job ? [{ ...job, id: `${queue.key}-${wait.id}`, partner: from[queue.key]?.(wait.id) ?? '', when: dueText(wait, today()), late: wait.late, due: wait.due, request: queue.key === 'approvals' }] : []
    }))
    const raises = toRaise.value.map(({ company, tier }) => ({ ...raiseJob(company, tier), id: `raise-${company.id}`, partner: company.id, when: '', late: false, due: '', request: false }))
    return [...waits, ...raises].sort(inOrder).map(({ due: _due, request: _request, ...one }) => one)
  })
  const stoppedAt = (companyId: string) => !!network.companyById(companyId) && !!network.recordOf(companyId).suspended?.stops
  const workOn = (id: string) => work.value.find((one) => one.id === id)
  /** All of it that is about a partner, or from it. */
  const workFor = (partner: string) => work.value.filter((one) => one.partner === partner)
  /** Somebody else decides about it, or the one at work does. */
  const turnOn = (one: Approval): Turn => { const mine = workOn(`approvals-${one.id}`); return mine ? ourTurn(mine) : secondPerson(one) }
  /** Who has an app now, and what is next. */
  function turnOfApp({ app }: { app: PartnerApp }): Turn {
    const request = openRequest(appTopic(app.id))
    const mine = workOn(`apps-${app.id}`)
    return request ? turnOn(request) : mine ? ourTurn(mine) : appTurn(app, !!madeApp(app.id)?.company.suspended)
  }
  /** The same of a partner: the first thing that waits for who is at work, then what it waits for itself. */
  function turnOfPartner(company: PartnerCompany, statements: readonly Statement[]): Turn {
    const { id } = company
    const record = network.recordOf(id)
    const open = [openRequest(partnerTopic(id)), openRequest(termsTopic(id))].filter((one) => !!one)
    // In the order of the Overview. What it makes or sent goes by its name: on a partner's row "Test it" would say nothing.
    const [mine, ...others] = workFor(id)
    const itself = [`answer-${id}`, `raise-${id}`, ...open.map((request) => `approvals-${request.id}`)]
    if (mine) return { ...ourTurn(mine), ...(!itself.includes(mine.id) && { text: mine.title }), more: others.length }
    if (open[0]) return secondPerson(open[0])
    const held = dueOf(statements, true)
    const its = partnerTurn({ suspended: !!record.suspended, signs: !!agreementToSign(record.agreement), missing: payoutGaps(record.details), held: held ? formatCurrency(held) : '' })
    // What its apps wait for, when it has nothing of its own; what a second person decides goes first.
    const ofApps = record.apps.map((app) => ({ name: app.name, turn: turnOfApp({ app }) })).sort((a, b) => a.turn.rank - b.turn.rank)[0]
    return ofApps && ofApps.turn.rank < its.rank ? { ...ofApps.turn, text: `${ofApps.name}: ${small(ofApps.turn.text)}` } : its
  }
  /** The same counts by page, for the menu. */
  const waiting = computed<Record<string, number>>(() => {
    const counts = Object.fromEntries(queues.value.map((queue) => [queue.key, queue.count]))
    return { ...counts, partners: counts.applied! + counts.answer! + toRaise.value.length }
  })
  /** Every partner's last 12 months, oldest first. */
  const accounts = computed(() => network.companies.map((company) => {
    return { company, statements: statementsFor(network.recordOf(company.id), network.now, network.termsIn(company.id)) }
  }))

  const agentApproves = computed(() => network.book.agentApproves)
  /** Lets the agent approve what leaves nothing to a person, from now on and among the apps already waiting. Gives back the ones it approved, as they were before. */
  function letAgentApprove(on: boolean): PartnerApp[] {
    network.book = { ...network.book, agentApproves: on }
    if (!on) return []
    const before = network.apps.filter(({ app }) => app.status === 'Submitted')
    before.forEach(({ app }) => network.changeApp(app.id, (one) => approvedByAgent(one, today())))
    return before.map(({ app }) => app).filter((app) => madeApp(app.id)?.app.status === 'Approved')
  }
  function undoAgent(before: readonly PartnerApp[]) {
    letAgentApprove(false)
    before.forEach((app) => network.changeApp(app.id, (now) => (now.status === 'Approved' ? app : now)))
  }

  const madeApp = (id: string) => network.apps.find(({ app }) => app.id === id)
  const beginTesting = (id: string) => network.changeApp(id, (app) => startTesting(app, today()))
  const markSeen = (id: string, checkId: string, seen: boolean) => network.changeApp(id, (app) => setSeen(app, checkId, seen))
  const approve = (id: string) => network.changeApp(id, (app) => approveApp(app, today()))
  const requestChanges = (id: string, texts: string[]) => network.changeApp(id, (app) => askForChanges(app, texts, today()))

  /* What takes two people. */

  /** Who is at work: the visitor, or a made-up colleague, so that one person can show both halves. For this tab. */
  const acting = ref<Acting>(readStored(ACTING_KEY, 'sessionStorage') === 'odile' ? 'odile' : 'you')
  function actAs(who: Acting) {
    acting.value = who
    writeStored(ACTING_KEY, who === 'you' ? null : who, 'sessionStorage')
  }
  /** A person as whoever is at work reads them: "you", or by name. `starts`: at the start of a sentence. */
  function nameOf(who: Staff | 'partner', starts = false): string {
    if (who === 'partner') return starts ? 'The partner' : 'the partner'
    if (who === acting.value) return starts ? 'You' : 'you'
    if (who !== 'you') return COLLEAGUES[who]
    return profile.isGuest ? `${starts ? 'A' : 'a'} colleague` : profile.displayName
  }
  /** A partner, or who wants to become one. */
  const partnerOf = (id: string) => network.companyById(id) ?? network.applications.filter((one) => one.id === id).map(applicantCompany)[0]
  /** Every request with the partner and the app it is about, newest first. */
  const requests = computed(() => network.approvals.flatMap((one) => {
    const company = partnerOf(one.companyId)
    const app = madeApp(one.appId)?.app
    return company && (app || !one.appId) ? [{ one, company, app }] : []
  }))
  const openRequest = (topic: string) => openFor(network.approvals, topic)
  /** What an app was frozen by, or a partner suspended. */
  const takenAway = (topic: string) => takenBy(network.approvals, topic)
  const undoneBy = (one: Approval) => takenBefore(network.approvals, one)
  const declinedAgain = (topic: string) => declinedBack(network.approvals, topic)

  /** What a request does, and what undoes it. `undone`: what could not wait is taken back, as if it had never happened. */
  function carryOut({ what, appId, companyId, terms, wish, version, ...form }: Approval, undone = false) {
    const months = undone ? monthsAfter(form.on, today()) : 0
    const record = (to: (record: CompanyRecord) => CompanyRecord) => network.change(companyId, to(network.recordOf(companyId)))
    if (what === 'freeze') network.changeApp(appId, (app) => freezeApp(app, form, today()))
    else if (what === 'unfreeze') network.changeApp(appId, (app) => unfreezeApp(app, today(), network.recordOf(companyId).suspended, months))
    else if (what === 'suspend') record((one) => suspend(one, form, today()))
    else if (what === 'reactivate') record((one) => reactivate(one, today(), months))
    // Who wants to become a partner is one now, and finds its terms to accept.
    else if (!network.companyById(companyId)) network.setApplications(network.applications.map((one) => (one.id === companyId ? { ...one, status: 'Approved', answered: today(), answeredBy: acting.value, ownTerms: terms ?? null } : one)))
    // What it has asked for since stays, until somebody answers that.
    else record((one) => ({ ...one, agreement: offerTerms(one.agreement, terms ?? null, today(), version), wish: one.wish && !one.wish.answer && one.wish.text !== wish ? one.wish : undefined }))
  }
  const UNDO = { freeze: 'unfreeze', suspend: 'reactivate' } as const

  /** There is still something to do: a form can be open while somebody else was quicker, and taking back a second urgent request would undo the first. */
  function applies({ what, companyId, appId }: Approval): boolean {
    const app = madeApp(appId)?.app
    const suspended = !!network.companyById(companyId)?.suspended
    const applied = network.applications.find((one) => one.id === companyId)
    return { freeze: !!app && canFreeze(app), unfreeze: !!app?.frozen, suspend: !suspended, reactivate: suspended, terms: !!network.companyById(companyId) || applied?.status === 'Waiting' }[what]
  }
  /** The ID of the new request; none while something else is asked about the same, or when it is done already. */
  function ask(what: ApprovalKind, companyId: string, { appId = '', terms, wish, ...form }: Partial<ApprovalForm> & Pick<Partial<Approval>, 'appId' | 'terms' | 'wish'>): string | undefined {
    const { why, fix, ...rest } = { ...blankFreeze(), ...form }
    const one: Approval = { id: `a${Date.now()}`, what, companyId, appId, ...(what === 'terms' && { terms: terms ?? null }), ...(wish && { wish }), why: why.trim(), fix: fix.trim(), ...rest, by: acting.value, on: today() }
    if (!partnerOf(companyId) || openRequest(topicOf(one)) || !applies(one)) return
    network.setApprovals([one, ...network.approvals])
    if (one.urgent) carryOut(one)
    return one.id
  }
  const askToFreeze = (appId: string, form: ApprovalForm) => { const made = madeApp(appId); return made && ask('freeze', made.company.id, { appId, ...form }) }
  const askToUnfreeze = (appId: string, why: string) => { const made = madeApp(appId); return made && ask('unfreeze', made.company.id, { appId, why }) }
  const askToSuspend = (companyId: string, form: ApprovalForm) => ask('suspend', companyId, form)
  const askToReactivate = (companyId: string, why: string) => ask('reactivate', companyId, { why })
  /** What a partner, or a company that applied, asked its terms to be and nobody answered yet. */
  const wishOf = (companyId: string) => {
    const applied = network.companyById(companyId) ? undefined : network.applications.find((one) => one.id === companyId)
    const wish = applied ? applied.wish && { on: applied.applied, text: applied.wish } : network.recordOf(companyId).wish
    return wish && !('answer' in wish && wish.answer) ? { on: wish.on, text: wish.text } : undefined
  }
  /** A second person's no to the terms written for what it asks now. */
  const refusedTerms = (companyId: string) => {
    const last = network.approvals.find((one) => one.what === 'terms' && one.companyId === companyId)
    return last?.answer?.as === 'Declined' && last.wish === wishOf(companyId)?.text ? last.answer : undefined
  }
  const askForTerms = (companyId: string, terms: OwnTerms | null, why: string) => ask('terms', companyId, { terms, why, wish: wishOf(companyId)?.text })
  /** Its terms stay as they are, and it reads why. A company that applied is in with the standard ones, to sign. One person is enough: nothing changes. False when somebody else was quicker, as below. */
  function keepTerms(companyId: string, note: string): boolean {
    if (openRequest(termsTopic(companyId)) || !wishOf(companyId) || !note.trim()) return false
    if (network.companyById(companyId)) network.change(companyId, { wish: { ...network.recordOf(companyId).wish!, answer: { on: today(), note: note.trim() } } })
    else network.setApplications(network.applications.map((one) => (one.id === companyId ? { ...one, status: 'Approved', note: note.trim(), answered: today(), answeredBy: acting.value, ownTerms: null } : one)))
    return true
  }
  /** Terms it has not signed yet are taken back, and it reads that. One person is enough here, too: nothing has changed so far. False when it signed them meanwhile. */
  function takeTermsBack(companyId: string): boolean {
    const record = network.recordOf(companyId)
    if (!newTerms(record.agreement)) return false
    network.change(companyId, { ...noted(record, TERMS_BACK, today()), agreement: takeOfferBack(record.agreement, today()) })
    return true
  }
  /** The terms of a partner now: what it earns, which part of it is its own, and at which tier. A company that applied starts at the first. */
  function termsNow(companyId: string) {
    const company = partnerOf(companyId)!
    const own = network.companyById(companyId) ? network.ownIn(companyId) : null
    return { company, own, terms: termsOf(company, own), tier: company.tier }
  }
  /** What last month would have come to with other terms, and what it came to; null when it earned nothing, or the same. */
  function lastMonthWith(companyId: string, own: OwnTerms | null): { month: string; would: number; now: number } | null {
    if (!network.companyById(companyId)) return null
    const now = termsNow(companyId)
    const month = monthsTo(network.now, 2)[0]!
    const earned = (terms: OwnTerms | null) => statementFor(month, network.recordOf(companyId), network.now, termsOf(now.company, terms)).total
    const [would, was] = [earned(own), earned(now.own)]
    // Our share starts above the first million: below it, another one changes nothing yet.
    return was && would !== was ? { month: month.label.split(' ')[0]!, would, now: was } : null
  }
  /** What became of the terms two people gave a partner: the day it signed them, or why it never will. */
  const signingOf = ({ companyId, version }: Approval) => (network.companyById(companyId) ? offerAfter(network.recordOf(companyId).agreement, version) : {})
  /** The partner said it was fixed, and it is not: back to the partner, still out of the store or suspended. Not while a second person decides. */
  function sayNotFixed(appId: string, fix: string): boolean {
    if (openRequest(appTopic(appId)) || !madeApp(appId)?.app.frozen?.told) return false
    network.changeApp(appId, (app) => notFixed(app, fix, today()))
    return true
  }
  function sayPartnerNotFixed(companyId: string, fix: string): boolean {
    if (openRequest(partnerTopic(companyId)) || !network.recordOf(companyId).suspended?.told) return false
    network.change(companyId, partnerNotFixed(network.recordOf(companyId), fix, today()))
    return true
  }

  /** A second person's yes or no, or the first one taking it back. What could not wait is done already: a yes leaves it so, anything else undoes it. */
  function answer(id: string, as: NonNullable<Approval['answer']>['as'], note = ''): boolean {
    const one = network.approvals.find((request) => request.id === id)
    if (!one || !(as === 'Withdrawn' ? mayWithdraw : mayAnswer)(one, acting.value)) return false
    const { tier, own } = one.what === 'terms' ? termsNow(one.companyId) : { tier: undefined, own: null }
    const record = network.companyById(one.companyId) && network.recordOf(one.companyId)
    const used = network.approvals.flatMap((request) => (request.companyId === one.companyId && request.version) || [])
    const decided = { ...(tier && { was: { tier, own } }), ...(tier && as === 'Approved' && { version: record ? nextVersion(record.agreement, used) : 1 }), answer: { as, by: acting.value, on: today(), note: note.trim() } }
    network.setApprovals(network.approvals.map((request) => (request.id === id ? { ...request, ...decided } : request)))
    if (as === 'Approved' && !one.urgent) carryOut({ ...one, ...decided })
    else if (as !== 'Approved' && one.urgent && takesAway(one)) carryOut({ ...one, what: UNDO[one.what as keyof typeof UNDO] }, true)
    return true
  }

  const acceptProfile = (companyId: string) => network.changeProfile(companyId, (profile) => approveProfile(profile, today()))
  const sendProfileBack = (companyId: string, note: string) => network.changeProfile(companyId, (profile) => askProfileChanges(profile, note, today()))
  const refuseProfile = (companyId: string, note: string) => network.changeProfile(companyId, (profile) => rejectProfile(profile, note, today()))
  const showProfile = (companyId: string, shown: boolean) => network.changeProfile(companyId, (profile) => setHidden(profile, !shown, today()))

  function moveSubmission(companyId: string, referralId: string, stage: ReferralStage, monthly?: number) {
    network.change(companyId, {
      referrals: network.recordOf(companyId).referrals.map((referral) => (referral.id === referralId ? moveReferral(referral, stage, today(), monthly) : referral)),
    })
  }
  /** Puts a submission back as it was before it was moved. */
  const putBackSubmission = (companyId: string, before: Referral) =>
    network.change(companyId, { referrals: network.recordOf(companyId).referrals.map((referral) => (referral.id === before.id ? before : referral)) })
  const beginThemeReview = (id: string) => network.changeTheme(id, (theme) => startThemeReview(theme, today()))
  const acceptTheme = (id: string) => network.changeTheme(id, (theme) => approveTheme(theme, today()))
  const returnTheme = (id: string, to: 'Changes requested' | 'Rejected', note: string) => network.changeTheme(id, (theme) => sendThemeBack(theme, to, note, today()))
  function decideApplication(id: string, status: 'Approved' | 'Not accepted', note = ''): boolean {
    if (openRequest(termsTopic(id)) || network.applications.find((one) => one.id === id)?.status !== 'Waiting') return false
    network.setApplications(network.applications.map((one) => (one.id === id ? { ...one, status, note: note.trim(), answered: today(), answeredBy: acting.value } : one)))
    return true
  }

  /** A tier decides what the partner earns, from this month on, and its history says so. Gives back how to undo that, for as long as it has this tier. */
  function setTier(companyId: string, tier: PartnerTier): () => void {
    const month = today().slice(0, 7)
    const before = network.companyById(companyId)!.tier
    const changes = network.book.tierChanges?.[companyId] ?? []
    network.book = {
      ...network.book,
      tiers: { ...network.book.tiers, [companyId]: tier },
      tierChanges: { ...network.book.tierChanges, [companyId]: changes.some((one) => one.month === month) ? changes : [...changes, { month, before }] },
    }
    const record = network.recordOf(companyId)
    const line = { date: today(), note: `${PARTNER_TIERS.indexOf(tier) > PARTNER_TIERS.indexOf(before) ? 'Raised' : 'Moved'} from ${before} to ${tier}` }
    network.change(companyId, noted(record, line.note, line.date))
    return () => {
      if (network.companyById(companyId)?.tier !== tier) return
      network.book = { ...network.book, tiers: { ...network.book.tiers, [companyId]: before }, tierChanges: { ...network.book.tierChanges, [companyId]: changes } }
      const log = network.recordOf(companyId).log ?? []
      const own = log.findIndex(({ date, note }) => date === line.date && note === line.note)
      network.change(companyId, { log: log.filter((_, index) => index !== own) })
    }
  }
  /** One line about a partner's terms or tier, the first that is true. */
  function termsLine({ id }: PartnerCompany): string {
    const { agreement } = network.recordOf(id)
    const next = toRaise.value.find(({ company }) => company.id === id)?.tier
    if (openRequest(termsTopic(id))) return 'New terms to approve'
    if (wishOf(id)) return 'Asks for other terms'
    if (newTerms(agreement)) return 'New terms not signed yet'
    return next ? `Ready for ${next}` : network.ownIn(id) ? 'Own terms' : ''
  }

  return {
    stages, figures, profiles, themeQueue, applications, queues, work, turnOfApp, turnOfPartner, workFor, waiting, lateText, clockOf, nextAfter, toRaise, accounts, agentApproves, letAgentApprove, undoAgent,
    beginThemeReview, acceptTheme, returnTheme, decideApplication,
    acting, actAs, nameOf, requests, openRequest, takenAway, undoneBy, declinedAgain, refusedTerms, askToFreeze, askToUnfreeze, askToSuspend, askToReactivate, askForTerms, takeTermsBack, sayNotFixed, sayPartnerNotFixed, answer, toAnswer, partnerOf, wishOf, keepTerms, termsNow, lastMonthWith, signingOf, termsLine,
    madeApp, beginTesting, markSeen, approve, requestChanges, acceptProfile, sendProfileBack, refuseProfile, showProfile, moveSubmission, putBackSubmission, setTier,
  }
})
