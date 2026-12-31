import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { AccountForm, SandboxAccount } from '@/partners/accounts'
import { accountReady, cancelTransfer, newAccount, retryAccount, sendAgain, startTransfer } from '@/partners/accounts'
import type { PortalPlace } from '@/partners/activity'
import { activityOf, newsOf } from '@/partners/activity'
import type { AppListing, PartnerApp } from '@/partners/apps'
import { accessLocked, appNameProblem, listingLocked, newApp, nextAppId, publishApp, submitApp, withdrawApp } from '@/partners/apps'
import { earnedThisYear, nextPayout, statementsFor } from '@/partners/earnings'
import { approvedByAgent } from '@/partners/maropost'
import { NEW_ROUTES } from '@/partners/menu'
import { slugOf, withReply } from '@/partners/model'
import { agreementSigned } from '@/partners/office'
import type { AgencyProfile, ProfileFields } from '@/partners/profile'
import { newProfile, saveProfile, submitProfile, withdrawProfile } from '@/partners/profile'
import type { ReferralForm } from '@/partners/referrals'
import { newReferral, nextReferralId } from '@/partners/referrals'
import type { CompanyRecord } from '@/partners/seedKit'
import { PARTNER_COMPANIES } from '@/partners/seeds'
import { firstSteps, partnerTasks } from '@/partners/tasks'
import type { PartnerTheme, ThemeForm } from '@/partners/themes'
import { newTheme, publishTheme, sendVersion, unpublishTheme, withdrawVersion } from '@/partners/themes'
import { usePartnerNetwork } from './usePartnerNetwork'

/** The partner's own side (/partners): the open company, and its apps, profile, referrals and earnings (rules: src/partners/). */
export const usePartnerPortal = defineStore('partnerPortal', () => {
  const network = usePartnerNetwork()
  const { now, today, restore } = network

  /** The ones to sign in as: the sample partners, and whoever Maropost approved since. */
  const companies = computed(() => [...PARTNER_COMPANIES, ...network.applications.filter((one) => one.status === 'Approved')].map((one) => network.companyById(one.id)!))
  const company = computed(() => companies.value.find((one) => one.id === network.book.companyId) ?? companies.value[0]!)
  const record = computed(() => network.recordOf(company.value.id))
  const apps = computed(() => record.value.apps)
  const profile = computed(() => record.value.profile)
  const referrals = computed(() => record.value.referrals)
  const statements = computed(() => statementsFor(apps.value, referrals.value, now))
  const payout = computed(() => nextPayout(statements.value))
  const thisYear = computed(() => earnedThisYear(statements.value, now))
  /** Only what today's portal has: the new pages, and what they ask for, are left out. */
  const todayOnly = computed(() => network.book.todayOnly)
  const setTodayOnly = (on: boolean) => { network.book = { ...network.book, todayOnly: on } }
  /** Nothing is sent to Maropost before a first agreement is signed. */
  const locked = computed(() => !agreementSigned(record.value.agreement))
  const inView = ({ to }: { to: PortalPlace }) => !todayOnly.value || !NEW_ROUTES.includes(to.name)
  const tasks = computed(() => partnerTasks(record.value).filter(inView))
  const steps = computed(() => firstSteps(company.value, record.value).filter(inView))
  const activity = computed(() => activityOf(record.value).filter(inView))
  /** The bell: what somebody else did. */
  const news = computed(() => newsOf(activity.value, network.book.read?.[company.value.id] ?? [], today()))
  /** One of them was read, or all. */
  function readNews(id?: string) {
    const read = [...new Set([...(network.book.read?.[company.value.id] ?? []), ...(id ? [id] : news.value.map((one) => one.id))])]
    network.book = { ...network.book, read: { ...network.book.read, [company.value.id]: read } }
  }

  function openCompany(id: string) {
    network.book = { ...network.book, companyId: id }
  }
  const change = (patch: Partial<CompanyRecord>) => network.change(company.value.id, patch)

  const appById = (id: string) => apps.value.find((app) => app.id === id)
  const changeApp = (id: string, to: (app: PartnerApp) => PartnerApp) => change({ apps: apps.value.map((app) => (app.id === id ? to(app) : app)) })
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
  const sendApp = (id: string) => changeApp(id, (app) => {
    const sent = submitApp(app, today())
    return network.book.agentApproves ? approvedByAgent(sent, today()) : sent
  })
  const takeBackApp = (id: string) => changeApp(id, (app) => withdrawApp(app, today()))
  const goLive = (id: string) => changeApp(id, (app) => publishApp(app, today()))
  const setRequestDone = (id: string, requestId: string, done: boolean) =>
    changeApp(id, (app) => ({ ...app, requests: app.requests.map((request) => (request.id === requestId ? { ...request, done } : request)) }))
  const replaceSandboxKey = (id: string) => changeApp(id, (app) => ({ ...app, keyVersion: app.keyVersion + 1 }))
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
  const takeBackTheme = (id: string) => changeTheme(id, (theme) => withdrawVersion(theme, today()))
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
  const addCampaign = (name: string) => change({ campaigns: [{ name: name.trim(), created: today() }, ...record.value.campaigns] })
  const removeCampaign = (name: string) => change({ campaigns: record.value.campaigns.filter((one) => one.name !== name) })

  return {
    companies, company, apps, profile, referrals, statements, payout, thisYear, tasks, steps, activity, news, readNews, todayOnly, setTodayOnly, locked,
    themes, themeById, addTheme, addThemeVersion, takeBackTheme, putThemeUp, takeThemeDown,
    accounts, accountNames, addAccount, finishAccount, tryAccountAgain, handOver, inviteMerchantAgain, stopHandOver, code, campaigns, addCampaign, removeCampaign,
    openCompany, restore, appById, nameProblem, addApp, deleteDraft, saveListing, sendApp, takeBackApp, goLive, setRequestDone, replaceSandboxKey, replyOnApp,
    saveFields, sendProfile, takeBackProfile, replyOnProfile, refer,
  }
})
