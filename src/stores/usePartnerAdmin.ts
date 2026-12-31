import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { PartnerApp } from '@/partners/apps'
import { statementsFor } from '@/partners/earnings'
import {
  approveApp, approveProfile, approvedByAgent, askForChanges, askProfileChanges, daysText, moveReferral, pipeline, profileQueue, rejectProfile, reviewFigures, reviewStart, sentOn, setHidden,
  setSeen, startTesting, waitsOf,
} from '@/partners/maropost'
import type { PartnerTier } from '@/partners/model'
import type { Referral, ReferralStage } from '@/partners/referrals'
import type { PortalPlace } from '@/partners/activity'
import type { PartnerTheme } from '@/partners/themes'
import { approveTheme, newest, sendThemeBack, startThemeReview } from '@/partners/themes'
import { readyFor, reviewDays } from '@/partners/tiers'
import { usePartnerNetwork } from './usePartnerNetwork'

/** Maropost's side of the partner portal: app reviews, agency profiles, customer submissions, tiers and what is owed (rules: src/partners/maropost.ts). */
export const usePartnerAdmin = defineStore('partnerAdmin', () => {
  const network = usePartnerNetwork()
  const { today } = network

  const stages = computed(() => pipeline(network.apps, today()))
  const figures = computed(() => reviewFigures(network.apps, today()))
  const profiles = computed(() => profileQueue(network.agencies))
  /** Themes with Maropost first, the longest there on top, then the newest. */
  const themeQueue = computed(() => {
    const ours = (theme: PartnerTheme) => theme.status === 'Submitted' || theme.status === 'In review'
    return [...network.themes].sort((a, b) => Number(ours(b.theme)) - Number(ours(a.theme)) || (ours(a.theme) ? 1 : -1) * newest(a.theme).sent.localeCompare(newest(b.theme).sent))
  })
  /** Applications waiting for an answer first, the oldest on top. */
  const applications = computed(() => [...network.applications].sort((a, b) => Number(b.status === 'Waiting') - Number(a.status === 'Waiting') || a.applied.localeCompare(b.applied)))

  /** What waits for someone at Maropost, by page, the longest overdue first. */
  const queues = computed(() => {
    const queue = (key: string, title: string, icon: string, to: PortalPlace, all: Parameters<typeof waitsOf>[0]) => {
      const waits = waitsOf(all, today())
      return { key, title, icon, to, waits, count: waits.length }
    }
    const withUs = ({ status }: { status: string }) => status === 'Submitted' || status === 'In review'
    return [
      queue('partners', 'Companies that applied', 'user-plus', { name: 'PartnerAdminPartners', query: { tab: 'applied' } }, network.applications.filter((one) => one.status === 'Waiting').map((one) => ({ id: one.id, name: one.business, since: one.applied }))),
      queue('apps', 'Apps to review', 'blocks', { name: 'PartnerAdminApps' }, network.apps.filter(({ app }) => withUs(app)).map(({ app, company }) => ({ id: app.id, name: app.name, since: reviewStart(app, today()), most: reviewDays(company.tier) }))),
      queue('themes', 'Themes to try', 'palette', { name: 'PartnerAdminThemes' }, network.themes.filter(({ theme }) => withUs(theme)).map(({ theme, company }) => ({ id: theme.id, name: theme.name, since: newest(theme).sent, most: reviewDays(company.tier) }))),
      queue('profiles', 'Agency profiles to read', 'store', { name: 'PartnerAdminProfiles' }, network.agencies.filter(({ profile }) => profile.status === 'Pending approval').map(({ company, profile }) => ({ id: company.id, name: company.name, since: sentOn(profile) ?? today() }))),
      queue('submissions', 'Customers to call', 'handshake', { name: 'PartnerAdminSubmissions', query: { tab: 'new' } }, network.referrals.filter(({ referral }) => referral.stage === 'Submitted').map(({ referral }) => ({ id: referral.id, name: referral.company, since: referral.dates.Submitted ?? today() }))),
    ]
  })
  const waitsAt = (page: string) => queues.value.find((queue) => queue.key === page)!.waits
  /** `Late, 9 days`, or nothing when one is on time. */
  function lateText(page: string, id: string): string {
    const wait = waitsAt(page).find((one) => one.id === id)
    return wait?.late ? `Late, ${daysText(wait.days)}` : ''
  }
  /** The next to work on, after this one. */
  const nextAfter = (page: string, id: string) => waitsAt(page).find((one) => one.id !== id)
  /** Partners that have what the next tier takes: a person decides. */
  const toRaise = computed(() => network.companies.flatMap((company) => {
    const tier = readyFor(company, network.recordOf(company.id))
    return tier ? [{ company, tier }] : []
  }))
  /** The same counts by page, for the menu. */
  const waiting = computed<Record<string, number>>(() => Object.fromEntries(queues.value.map((queue) => [queue.key, queue.count])))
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
    before.forEach((app) => network.changeApp(app.id, () => app))
  }

  const madeApp = (id: string) => network.apps.find(({ app }) => app.id === id)
  const beginTesting = (id: string) => network.changeApp(id, (app) => startTesting(app, today()))
  const markSeen = (id: string, checkId: string, seen: boolean) => network.changeApp(id, (app) => setSeen(app, checkId, seen))
  const approve = (id: string) => network.changeApp(id, (app) => approveApp(app, today()))
  const requestChanges = (id: string, texts: string[]) => network.changeApp(id, (app) => askForChanges(app, texts, today()))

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
  const decideApplication = (id: string, status: 'Approved' | 'Not accepted', note = '') =>
    network.setApplications(network.applications.map((one) => (one.id === id ? { ...one, status, note: note.trim(), answered: today() } : one)))

  /** A tier decides what the partner earns, from this month on. */
  function setTier(companyId: string, tier: PartnerTier) {
    const month = today().slice(0, 7)
    const changes = network.book.tierChanges?.[companyId] ?? []
    network.book = {
      ...network.book,
      tiers: { ...network.book.tiers, [companyId]: tier },
      tierChanges: { ...network.book.tierChanges, [companyId]: changes.some((one) => one.month === month) ? changes : [...changes, { month, before: network.companyById(companyId)!.tier }] },
    }
  }

  return {
    stages, figures, profiles, themeQueue, applications, queues, waiting, lateText, nextAfter, toRaise, accounts, agentApproves, letAgentApprove, undoAgent,
    beginThemeReview, acceptTheme, returnTheme, decideApplication,
    madeApp, beginTesting, markSeen, approve, requestChanges, acceptProfile, sendProfileBack, refuseProfile, showProfile, moveSubmission, putBackSubmission, setTier,
  }
})
