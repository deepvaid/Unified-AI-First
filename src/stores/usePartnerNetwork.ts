import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { SandboxAccount } from '@/partners/accounts'
import { activityOf } from '@/partners/activity'
import type { ApplicationForm, PartnerApplication } from '@/partners/applications'
import { applicantCompany, applicantRecord, applicationChecks, joinsAtOnce, newApplication } from '@/partners/applications'
import type { Approval } from '@/partners/approvals'
import { canFreeze } from '@/partners/approvals'
import { ownTermsIn } from '@/partners/office'
import type { PartnerApp } from '@/partners/apps'
import type { Terms } from '@/partners/rates'
import { termsOf, tierInMonth } from '@/partners/rates'
import { appLater } from '@/partners/apps'
import { monthsAfter, soldBy } from '@/partners/earnings'
import type { AgencyEntry } from '@/partners/directory'
import type { MadeApp } from '@/partners/maropost'
import type { PartnerCompany } from '@/partners/model'
import { siteHost } from '@/partners/model'
import { pictureOf, withLogo, withPicture } from '@/partners/pictures'
import type { AgencyProfile } from '@/partners/profile'
import type { Referral } from '@/partners/referrals'
import type { CompanyRecord } from '@/partners/seedKit'
import { ALL_PARTNERS, PARTNER_COMPANIES, seedRecord } from '@/partners/seeds'
import { seedApplications, seedApprovals } from '@/partners/seedsOffice'
import type { PortalBook } from '@/partners/storage'
import { PORTAL_KEY, newBook, usableBook } from '@/partners/storage'
import type { PartnerTheme } from '@/partners/themes'
import type { DemoSlot } from '@/storefront/demoStorage'
import { slotAt } from '@/storefront/demoStorage'
import { localDateKey } from '@/utils/localDate'
import { browserStorage, keepInBrowser } from './demoKeep'

/**
 * Every partner with its apps, profile and referrals, in one place for all sides of the partner portal: the
 * partner's own (`usePartnerPortal`), the app store and directory (`usePartnerMarket`) and Maropost's
 * (`usePartnerAdmin`). What one side changes the others show. Kept in this browser (src/partners/storage.ts).
 */
export const usePartnerNetwork = defineStore('partnerNetwork', () => {
  const kept = slotAt(PORTAL_KEY, browserStorage(), (_value): _value is unknown => true)
  const slot: DemoSlot<PortalBook> = { ...kept, load: () => usableBook(kept.load()) }
  const book = ref(slot.load() ?? newBook())
  const keeper = keepInBrowser(slot, () => book.value, (saved) => { book.value = saved ?? newBook() }, 'This browser is full, or keeps nothing. What you change here will be gone after a reload.')

  const now = new Date()
  const today = () => localDateKey(new Date())

  // The sample records are the same for as long as the page is open.
  const seeds = new Map(ALL_PARTNERS.map((company) => [company.id, seedRecord(company.id, now)]))
  const firstApplications = seedApplications(now)
  /** Who asked to become a partner, newest first. */
  const applications = computed(() => book.value.applications ?? firstApplications)
  const firstApprovals = seedApprovals(now)
  /** What one person at Maropost asked for and a second one decides, newest first. An open sample goes where its app was changed in this browser before, and does not fit it. */
  const approvals = computed(() => book.value.approvals ?? firstApprovals.filter((one) => {
    if (one.what === 'suspend') return (one.answer?.as === 'Approved') === !!companyById(one.companyId)?.suspended
    if (one.answer || one.what === 'terms') return true
    const app = apps.value.find((made) => made.app.id === one.appId)?.app
    return !!app && (one.urgent ? app.status === 'Frozen' : canFreeze(app))
  }))
  const joined = computed(() => applications.value.filter((one) => one.status === 'Approved'))
  /** The records somebody changed, as they are this month. The customers from before the portal are the sample's: no page changes them. */
  const changed = computed(() => new Map(Object.entries(book.value.changed).map(([id, record]): [string, CompanyRecord] => {
    const months = monthsAfter(book.value.changedIn?.[id] ?? today(), today())
    // One kept from before the sample apps had pictures: a drawing that has none in its place is no longer there.
    const apps = record.apps.map((app) => appLater({ ...app, look: withLogo(app.id, app.look), pictures: app.pictures.filter((picture) => pictureOf(app, picture)) }, months))
    // What its apps sold in the months they no longer know is still sold.
    const soldEarlier = (record.soldEarlier ?? seeds.get(id)?.soldEarlier ?? 0) + soldBy({ apps: record.apps }, Math.max(0, 12 - months))
    return [id, { ...record, apps, themes: record.themes.map(withPicture), earlier: seeds.get(id)?.earlier, soldEarlier }]
  })))
  const recordOf = (id: string): CompanyRecord => changed.value.get(id) ?? seeds.get(id) ?? applicantRecord(joined.value.find((one) => one.id === id)!)

  /** Each with the logo Maropost approved last, where it uploaded one. */
  const companies = computed<PartnerCompany[]>(() => [...ALL_PARTNERS, ...joined.value.map(applicantCompany)].map((company) => {
    const { suspended, profile } = recordOf(company.id)
    return { ...company, ...(profile?.listed?.logo && { look: { ...company.look, logo: profile.listed.logo } }), tier: book.value.tiers[company.id] ?? company.tier, suspended: !!suspended }
  }))
  const companyById = (id: string) => companies.value.find((company) => company.id === id)
  const tierIn = (id: string, month: string) => tierInMonth(companyById(id)!.tier, book.value.tierChanges?.[id], month)
  /** A partner's own terms in a month (yyyy-mm): from the one it accepted them in. */
  const ownIn = (id: string, month = today().slice(0, 7)) => ownTermsIn(recordOf(id).agreement, month)
  /** What it earns in a month: a new tier counts from the month it was set. */
  const termsIn = (id: string) => (month: string): Terms => termsOf({ types: companyById(id)!.types, tier: tierIn(id, month) }, ownIn(id, month))
  const apps = computed<MadeApp[]>(() => companies.value.flatMap((company) => recordOf(company.id).apps.map((app) => ({ app, company }))))
  const themes = computed<{ theme: PartnerTheme; company: PartnerCompany }[]>(() => companies.value.flatMap((company) => recordOf(company.id).themes.map((theme) => ({ theme, company }))))
  const agencies = computed<AgencyEntry[]>(() => companies.value.flatMap((company) => {
    const { profile } = recordOf(company.id)
    return profile ? [{ company, profile }] : []
  }))
  const referrals = computed<{ referral: Referral; company: PartnerCompany }[]>(() =>
    companies.value.flatMap((company) => recordOf(company.id).referrals.map((referral) => ({ referral, company }))))
  const accounts = computed<{ account: SandboxAccount; company: PartnerCompany }[]>(() => companies.value.flatMap((company) => recordOf(company.id).accounts.map((account) => ({ account, company }))))

  /** What happened at a company, newest first. */
  const activityAt = (id: string) => activityOf(recordOf(id), book.value.order?.[id], companyById(id)?.name)
  function change(companyId: string, patch: Partial<CompanyRecord>) {
    if (!book.value.approvals && approvals.value.some((one) => one.companyId === companyId)) setApprovals(approvals.value)
    const before = recordOf(companyId)
    const after = { ...before, ...patch }
    const known = new Set(activityOf(before).map((one) => one.id))
    // Oldest first: one change can be two steps, such as sent and approved at once.
    const happened = activityOf(after).filter((one) => !known.has(one.id)).map((one) => one.id).reverse()
    book.value = {
      ...book.value,
      changed: { ...book.value.changed, [companyId]: after },
      changedIn: { ...book.value.changedIn, [companyId]: today().slice(0, 7) },
      ...(happened.length && { order: { ...book.value.order, [companyId]: [...(book.value.order?.[companyId] ?? []), ...happened] } }),
    }
  }
  /** Changes one app, whoever makes it. */
  function changeApp(id: string, to: (app: PartnerApp) => PartnerApp) {
    const made = apps.value.find(({ app }) => app.id === id)
    if (made) change(made.company.id, { apps: recordOf(made.company.id).apps.map((app) => (app.id === id ? to(app) : app)) })
  }
  function changeProfile(companyId: string, to: (profile: AgencyProfile) => AgencyProfile) {
    const { profile } = recordOf(companyId)
    if (profile) change(companyId, { profile: to(profile) })
  }
  const setApplications = (next: PartnerApplication[]) => { book.value = { ...book.value, applications: next } }
  /** What the review agent found about a company that applied. */
  function checksOf(one: Pick<ApplicationForm, 'email' | 'website' | 'business'>, own = '') {
    const sites = companies.value.filter((company) => company.id !== own).flatMap(({ id }) => [recordOf(id).details.website, recordOf(id).profile?.fields.website ?? ''].map(siteHost).filter(Boolean))
    // Newest first: only who applied before this one.
    const before = applications.value.slice(applications.value.findIndex(({ id }) => id === own) + 1).filter(({ status }) => status !== 'Approved')
    return applicationChecks(one, sites, before.map(({ website }) => siteHost(website)))
  }
  /** A company applies. What fits, and takes the standard terms, is in at once. */
  function apply(form: ApplicationForm): PartnerApplication {
    const sent = newApplication(form, today(), [...companies.value, ...applications.value].map((one) => one.id))
    const one: PartnerApplication = joinsAtOnce(sent, checksOf(sent)) ? { ...sent, status: 'Approved', answered: today(), answeredBy: 'agent' } : sent
    setApplications([one, ...applications.value])
    return one
  }
  /** A request and what it is about name the same days, however much later somebody looks: once requests are kept, so are the partners and the applications they are about. */
  function setApprovals(next: Approval[]) {
    const about = [...new Set(next.map((one) => one.companyId))].filter((id) => seeds.has(id) && !book.value.changed[id])
    book.value = {
      ...book.value,
      approvals: next,
      applications: applications.value,
      changed: { ...book.value.changed, ...Object.fromEntries(about.map((id) => [id, recordOf(id)])) },
      changedIn: { ...book.value.changedIn, ...Object.fromEntries(about.map((id) => [id, today().slice(0, 7)])) },
    }
  }
  /** Every partner as it was at first, with the same one open when it was there then. */
  function restore() {
    const first = newBook()
    book.value = { ...first, companyId: PARTNER_COMPANIES.some((one) => one.id === book.value.companyId) ? book.value.companyId : first.companyId }
    slot.clear()
    keeper.adopt()
  }

  /** Changes one theme, whoever makes it. */
  function changeTheme(id: string, to: (theme: PartnerTheme) => PartnerTheme) {
    const made = themes.value.find(({ theme }) => theme.id === id)
    if (made) change(made.company.id, { themes: recordOf(made.company.id).themes.map((theme) => (theme.id === id ? to(theme) : theme)) })
  }

  return { book, now, today, companies, companyById, tierIn, ownIn, termsIn, applications, setApplications, checksOf, apply, approvals, setApprovals, apps, themes, agencies, referrals, accounts, recordOf, activityAt, change, changeApp, changeTheme, changeProfile, restore }
})
