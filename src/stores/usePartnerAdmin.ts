import { defineStore } from 'pinia'
import { computed } from 'vue'
import { statementsFor } from '@/partners/earnings'
import {
  approveApp, approveProfile, approvedByAgent, askForChanges, askProfileChanges, daysBetween, moveReferral, pipeline, profileQueue, rejectProfile, reviewFigures, reviewStart, setHidden,
  setSeen, startTesting,
} from '@/partners/maropost'
import type { PartnerTier } from '@/partners/model'
import type { ReferralStage } from '@/partners/referrals'
import type { PortalPlace } from '@/partners/activity'
import type { PartnerTheme } from '@/partners/themes'
import { approveTheme, newest, sendThemeBack, startThemeReview } from '@/partners/themes'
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

  /** What waits for someone at Maropost, and for how long the oldest of it. */
  const queues = computed(() => {
    const queue = (key: string, title: string, icon: string, to: PortalPlace, dates: string[]) =>
      ({ key, title, icon, to, count: dates.length, oldest: Math.max(0, ...dates.map((date) => daysBetween(date, today()))) })
    return [
      queue('partners', 'Companies that applied', 'user-plus', { name: 'PartnerAdminPartners', query: { tab: 'applied' } }, applications.value.filter((one) => one.status === 'Waiting').map((one) => one.applied)),
      queue('apps', 'Apps to review', 'blocks', { name: 'PartnerAdminApps' }, network.apps.filter(({ app }) => app.status === 'Submitted' || app.status === 'In review').map(({ app }) => reviewStart(app, today()))),
      queue('themes', 'Themes to try', 'palette', { name: 'PartnerAdminThemes' }, network.themes.filter(({ theme }) => theme.status === 'Submitted' || theme.status === 'In review').map(({ theme }) => newest(theme).sent)),
      queue('profiles', 'Agency profiles to read', 'store', { name: 'PartnerAdminProfiles' }, network.agencies.filter(({ profile }) => profile.status === 'Pending approval').map(({ profile }) => profile.events[0]?.date ?? today())),
      queue('submissions', 'Customers to call', 'handshake', { name: 'PartnerAdminSubmissions' }, network.referrals.filter(({ referral }) => referral.stage === 'Submitted').map(({ referral }) => referral.dates.Submitted ?? today())),
    ]
  })
  /** The same counts by page, for the menu. */
  const waiting = computed<Record<string, number>>(() => Object.fromEntries(queues.value.map((queue) => [queue.key, queue.count])))
  /** Every partner's last 12 months, oldest first. */
  const accounts = computed(() => network.companies.map((company) => {
    const { apps, referrals } = network.recordOf(company.id)
    return { company, statements: statementsFor(apps, referrals, network.now) }
  }))

  const agentApproves = computed(() => network.book.agentApproves)
  /** Lets the agent approve what leaves nothing to a person, from now on and among the apps already waiting: the ones it approved. */
  function letAgentApprove(on: boolean): string[] {
    network.book = { ...network.book, agentApproves: on }
    if (!on) return []
    const before = network.apps.filter(({ app }) => app.status === 'Submitted')
    before.forEach(({ app }) => network.changeApp(app.id, (one) => approvedByAgent(one, today())))
    return before.filter(({ app }) => madeApp(app.id)?.app.status === 'Approved').map(({ app }) => app.name)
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
  const beginThemeReview = (id: string) => network.changeTheme(id, (theme) => startThemeReview(theme, today()))
  const acceptTheme = (id: string) => network.changeTheme(id, (theme) => approveTheme(theme, today()))
  const returnTheme = (id: string, to: 'Changes requested' | 'Rejected', note: string) => network.changeTheme(id, (theme) => sendThemeBack(theme, to, note, today()))
  const decideApplication = (id: string, status: 'Approved' | 'Not accepted', note = '') =>
    network.setApplications(network.applications.map((one) => (one.id === id ? { ...one, status, note: note.trim() } : one)))

  function setTier(companyId: string, tier: PartnerTier) {
    network.book = { ...network.book, tiers: { ...network.book.tiers, [companyId]: tier } }
  }

  return {
    stages, figures, profiles, themeQueue, applications, queues, waiting, accounts, agentApproves, letAgentApprove,
    beginThemeReview, acceptTheme, returnTheme, decideApplication,
    madeApp, beginTesting, markSeen, approve, requestChanges, acceptProfile, sendProfileBack, refuseProfile, showProfile, moveSubmission, setTier,
  }
})
