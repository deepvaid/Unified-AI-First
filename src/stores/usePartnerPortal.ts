import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AccountForm, SandboxAccount } from '@/partners/accounts'
import { accountReady, cancelTransfer, newAccount, retryAccount, sendAgain, startTransfer } from '@/partners/accounts'
import type { PortalPlace } from '@/partners/activity'
import { newsOf } from '@/partners/activity'
import type { Approval } from '@/partners/approvals'
import { openFor, tellFixed as toldFixed, termsTopic } from '@/partners/approvals'
import type { AppListing, PartnerApp } from '@/partners/apps'
import { accessLocked, appNameProblem, listingLocked, newApp, nextAppId, publishApp, submitApp, withdrawApp } from '@/partners/apps'
import { earnedThisYear, nextPayout, statementFor, statementsFor } from '@/partners/earnings'
import { approvedByAgent } from '@/partners/maropost'
import { NEW_ROUTES } from '@/partners/menu'
import { slugOf, withReply } from '@/partners/model'
import { agreementSigned, newTerms } from '@/partners/office'
import type { AgencyProfile, ProfileFields } from '@/partners/profile'
import { newProfile, saveProfile, submitProfile, withdrawProfile } from '@/partners/profile'
import { termsOf } from '@/partners/rates'
import type { ReferralForm } from '@/partners/referrals'
import { activeCustomers, newReferral, nextReferralId } from '@/partners/referrals'
import type { CompanyRecord } from '@/partners/seedKit'
import { PARTNER_COMPANIES } from '@/partners/seeds'
import { tellPartnerFixed } from '@/partners/suspension'
import { firstSteps, partnerTasks } from '@/partners/tasks'
import type { PartnerTheme, ThemeForm } from '@/partners/themes'
import { newTheme, publishTheme, sendVersion, unpublishTheme, withdrawVersion } from '@/partners/themes'
import { pathsTo, standing, tierAbove } from '@/partners/tiers'
import { readStored, writeStored } from '@/utils/browserStorage'
import { useAccountAccess } from './useAccountAccess'
import { usePartnerNetwork } from './usePartnerNetwork'

const COMPANY_KEY = 'mp.partner-portal.company'

/** The partner's own side (/partners): the open company, and its apps, profile, referrals and earnings (rules: src/partners/). */
export const usePartnerPortal = defineStore('partnerPortal', () => {
  const network = usePartnerNetwork()
  const access = useAccountAccess()
  const { now, today } = network
  /** The sample data again, on every side. */
  const restore = () => { network.restore(); access.restore() }

  /** The ones to sign in as: the sample partners, and whoever Maropost approved since. */
  const companies = computed(() => [...PARTNER_COMPANIES, ...network.applications.filter((one) => one.status === 'Approved')].map((one) => network.companyById(one.id)!))
  /** The open one is this tab's own: another tab that switches must not throw away what is being typed here. A new tab starts with the last one opened. */
  const companyId = ref(readStored(COMPANY_KEY, 'sessionStorage') ?? network.book.companyId)
  const company = computed(() => companies.value.find((one) => one.id === companyId.value) ?? companies.value[0]!)
  const record = computed(() => network.recordOf(company.value.id))
  const apps = computed(() => record.value.apps)
  const profile = computed(() => record.value.profile)
  const referrals = computed(() => record.value.referrals)
  /** What it earns now, by its tier or by terms of its own. */
  const terms = computed(() => network.termsIn(company.value.id)(today().slice(0, 7)))
  const ownTerms = computed(() => network.ownIn(company.value.id))
  /** Terms of its own in its first agreement: nothing counts before it signs, and then these do. */
  const firstOffer = computed(() => (agreementSigned(record.value.agreement) ? null : newTerms(record.value.agreement)?.terms ?? null))
  const customers = computed(() => activeCustomers(record.value))
  const statements = computed(() => statementsFor(record.value, now, network.termsIn(company.value.id)))
  const payout = computed(() => nextPayout(statements.value))
  const thisYear = computed(() => earnedThisYear(statements.value, now))
  /** Only what today's portal has: the new pages, and what they ask for, are left out. The address says which portal it is (PartnerLayout). */
  const todayOnly = ref(false)
  /** Why Maropost suspended it, while it is. */
  const suspended = computed(() => record.value.suspended)
  /** Nothing is sent to Maropost before a first agreement is signed, nor while it is suspended. */
  const locked = computed(() => !!suspended.value || !agreementSigned(record.value.agreement))
  /** The same where a form says what is left; '' while it can be sent. */
  const sendNote = computed(() => (suspended.value ? 'You can send it once you are active again.' : locked.value ? 'Sign the partner agreement, then you can send it.' : ''))
  /** What it would like its terms to be, until Maropost's answer is read. */
  const wish = computed(() => record.value.wish)
  /** How far the next tier is, for each kind of partner this one is; none at the top. */
  const tierPaths = computed(() => { const next = tierAbove(company.value.tier); return next ? pathsTo(next, company.value, record.value) : [] })
  const tierStanding = computed(() => standing(company.value, record.value))
  /** What this month would bring more at the next tier, with the same customers and sales. */
  const tierGain = computed(() => {
    const tier = tierAbove(company.value.tier)
    if (!tier) return 0
    const month = statements.value[statements.value.length - 1]!
    return statementFor(month.month, record.value, now, termsOf({ ...company.value, tier }, ownTerms.value)).total - month.total
  })
  const inView = ({ to }: { to: PortalPlace }) => !todayOnly.value || !NEW_ROUTES.includes(to.name)
  const tasks = computed(() => partnerTasks(record.value).filter(inView))
  /** What has to be added before Maropost can pay. */
  const payoutHeld = computed(() => tasks.value.find((task) => task.id === 'payouts'))
  const steps = computed(() => firstSteps(company.value, record.value).filter(inView))
  /** Today's portal has no terms of a partner's own, so it does not speak of them. */
  const activity = computed(() => [...network.activityAt(company.value.id), ...access.newsFor(company.value.id)].sort((a, b) => b.date.localeCompare(a.date)).filter((one) => inView(one) && !(todayOnly.value && /^(wish|offer)-/.test(one.id))))
  /** The bell: what somebody else did. */
  const news = computed(() => newsOf(activity.value, network.book.read?.[company.value.id] ?? [], today()))
  /** One of them was read, or all. */
  function readNews(id?: string) {
    const read = [...new Set([...(network.book.read?.[company.value.id] ?? []), ...(id ? [id] : news.value.map((one) => one.id))])]
    network.book = { ...network.book, read: { ...network.book.read, [company.value.id]: read } }
  }

  /** Only one that is in: an ID kept for nobody would make the whole book unfit. */
  function openCompany(id: string) {
    if (!companies.value.some((one) => one.id === id)) return
    companyId.value = id
    writeStored(COMPANY_KEY, id, 'sessionStorage')
    network.book = { ...network.book, companyId: id }
  }
  const change = (patch: Partial<CompanyRecord>) => network.change(company.value.id, patch)

  const appById = (id: string) => apps.value.find((app) => app.id === id)
  const changeApp = (id: string, to: (app: PartnerApp) => PartnerApp) => change({ apps: apps.value.map((app) => (app.id === id ? to(app) : app)) })
  /** A step an app may no longer take, because Maropost or a colleague did something while the question was open: false, and nothing has changed. */
  function stepApp(id: string, to: (app: PartnerApp) => PartnerApp): boolean {
    const app = appById(id)
    const next = app && to(app)
    if (!next || next === app) return false
    changeApp(id, () => next)
    return true
  }
  /** What keeps a name from being used, for a new app or the one with this ID. */
  const nameProblem = (name: string, id?: string) => appNameProblem(
    name,
    apps.value.filter((app) => app.id !== id),
    network.apps.filter((made) => made.company.id !== company.value.id).map(({ app }) => app),
  )

  function addApp(name: string, category: string, summary: string): PartnerApp {
    const app = newApp(nextAppId(network.apps.map((made) => made.app.id)), name, category, summary, today())
    change({ apps: [...apps.value, app] })
    return app
  }
  const deleteDraft = (id: string) => change({ apps: apps.value.filter((app) => app.id !== id || app.status !== 'Draft') })
  /** An app that is with Maropost keeps its listing; one that was reviewed keeps the store data it was reviewed for. */
  const saveListing = (id: string, listing: AppListing) =>
    changeApp(id, (app) => (listingLocked(app) ? app : { ...app, ...listing, access: accessLocked(app) ? app.access : listing.access }))
  /** Where Maropost lets it, the review agent approves an app that leaves nothing to a person. */
  const sendApp = (id: string, word?: string) => stepApp(id, (app) => {
    const sent = submitApp(app, today(), word)
    return network.book.agentApproves ? approvedByAgent(sent, today()) : sent
  })
  const takeBackApp = (id: string) => stepApp(id, (app) => withdrawApp(app, today()))
  const goLive = (id: string) => stepApp(id, (app) => publishApp(app, today()))
  const setRequestDone = (id: string, requestId: string, done: boolean) =>
    changeApp(id, (app) => ({ ...app, requests: app.requests.map((request) => (request.id === requestId ? { ...request, done } : request)) }))
  const replaceSandboxKey = (id: string) => changeApp(id, (app) => ({ ...app, keyVersion: app.keyVersion + 1 }))
  /** The partner fixed what its app was frozen for. */
  const tellFixed = (id: string, note: string) => stepApp(id, (app) => toldFixed(app, note, today()))
  /** The partner fixed what it was suspended for. */
  function sayFixed(note: string): boolean {
    const next = tellPartnerFixed(record.value, note, today())
    if (next === record.value) return false
    change(next)
    return true
  }
  const askForTerms = (text: string) => { if (text.trim()) change({ wish: { on: today(), text: text.trim() } }) }
  /** Maropost's no was read. */
  const closeAnswer = () => change({ wish: undefined })
  /** It no longer asks for other terms, and a request that came of it goes too. Gives back how to undo that. */
  function takeWishBack(): () => void {
    // Somebody may have switched partner by the time it is undone.
    const { id } = company.value
    const { wish } = record.value
    const request = network.approvals.find((one) => one.what === 'terms' && one.companyId === id && !one.answer && one.wish)
    const put = (to: Approval) => network.setApprovals(network.approvals.map((one) => (one.id === to.id ? to : one)))
    change({ wish: undefined })
    if (request) put({ ...request, answer: { as: 'Withdrawn', by: 'partner', on: today(), note: '' } })
    // Not where it asked for something else since.
    return () => {
      if (network.recordOf(id).wish) return
      network.change(id, { wish })
      if (request && !openFor(network.approvals, termsTopic(id))) put(request)
    }
  }
  const replyOnApp = (id: string, reviewId: string, text: string) => changeApp(id, (app) => ({ ...app, reviews: withReply(app.reviews, reviewId, text, today()) }))

  const changeProfile = (to: (profile: AgencyProfile) => AgencyProfile) => change({ profile: to(profile.value ?? newProfile()) })
  const saveFields = (fields: ProfileFields) => changeProfile((one) => saveProfile(one, fields))
  const sendProfile = () => changeProfile((one) => submitProfile(one, today()))
  const takeBackProfile = () => changeProfile((one) => withdrawProfile(one, today()))
  const replyOnProfile = (reviewId: string, text: string) => changeProfile((one) => ({ ...one, reviews: withReply(one.reviews, reviewId, text, today()) }))

  function refer(form: ReferralForm) {
    const referral = newReferral(nextReferralId(network.referrals.map((one) => one.referral)), form, today())
    change({ referrals: [referral, ...referrals.value] })
    return referral
  }

  const themes = computed(() => record.value.themes)
  const themeById = (id: string) => themes.value.find((theme) => theme.id === id)
  const changeTheme = (id: string, to: (theme: PartnerTheme) => PartnerTheme | null) =>
    change({ themes: themes.value.flatMap((theme) => (theme.id === id ? to(theme) ?? [] : theme)) })
  function addTheme(form: ThemeForm) {
    const id = String(Math.max(500, ...network.themes.map(({ theme }) => Number(theme.id))) + 1)
    change({ themes: [newTheme(id, form, today()), ...themes.value] })
    return id
  }
  const addThemeVersion = (id: string, form: ThemeForm) => changeTheme(id, (theme) => sendVersion(theme, form, today()))
  const takeBackTheme = (id: string) => changeTheme(id, withdrawVersion)
  const putThemeUp = (id: string) => changeTheme(id, (theme) => publishTheme(theme, today()))
  const takeThemeDown = (id: string) => changeTheme(id, (theme) => unpublishTheme(theme, today()))

  const accounts = computed(() => record.value.accounts)
  const changeAccount = (id: string, to: (account: SandboxAccount) => SandboxAccount) => change({ accounts: accounts.value.map((account) => (account.id === id ? to(account) : account)) })
  const accountNames = computed(() => network.companies.flatMap((one) => network.recordOf(one.id).accounts.map((account) => account.name)))
  function addAccount(form: AccountForm) {
    const id = `a${Date.now()}`
    change({ accounts: [newAccount(id, form, today()), ...accounts.value] })
    return id
  }
  const finishAccount = (id: string) => changeAccount(id, accountReady)
  const tryAccountAgain = (id: string) => changeAccount(id, retryAccount)
  const handOver = (id: string, email: string) => changeAccount(id, (account) => startTransfer(account, email, today()))
  const inviteMerchantAgain = (id: string) => changeAccount(id, (account) => sendAgain(account, today()))
  const stopHandOver = (id: string) => changeAccount(id, (account) => cancelTransfer(account, today()))

  /** What the partner's own link carries. */
  const code = computed(() => slugOf(company.value.name))
  const campaigns = computed(() => record.value.campaigns.map((one) => ({ ...one, referrals: referrals.value.filter((referral) => referral.via === one.name).length })))
  /** `created` comes with a link that was deleted a moment ago: it goes back to its place. */
  const addCampaign = (name: string, created = today()) =>
    change({ campaigns: [{ name: name.trim(), created }, ...record.value.campaigns].sort((a, b) => b.created.localeCompare(a.created)) })
  const removeCampaign = (name: string) => change({ campaigns: record.value.campaigns.filter((one) => one.name !== name) })

  return {
    companies, company, apps, profile, referrals, customers, terms, statements, payout, payoutHeld, thisYear, tierPaths, tierStanding, tierGain, tasks, steps, activity, news, readNews, todayOnly, suspended, locked, sendNote, sayFixed, ownTerms, firstOffer, wish, askForTerms, takeWishBack, closeAnswer,
    themes, themeById, addTheme, addThemeVersion, takeBackTheme, putThemeUp, takeThemeDown,
    accounts, accountNames, addAccount, finishAccount, tryAccountAgain, handOver, inviteMerchantAgain, stopHandOver, code, campaigns, addCampaign, removeCampaign,
    openCompany, restore, appById, nameProblem, addApp, deleteDraft, saveListing, sendApp, takeBackApp, goLive, setRequestDone, tellFixed, replaceSandboxKey, replyOnApp,
    saveFields, sendProfile, takeBackProfile, replyOnProfile, refer,
  }
})
