import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { PartnerApplication } from '@/partners/applications'
import { applicantCompany, applicantRecord } from '@/partners/applications'
import type { PartnerApp } from '@/partners/apps'
import type { AgencyEntry } from '@/partners/directory'
import type { MadeApp } from '@/partners/maropost'
import type { PartnerCompany } from '@/partners/model'
import type { AgencyProfile } from '@/partners/profile'
import type { Referral } from '@/partners/referrals'
import type { CompanyRecord } from '@/partners/seedKit'
import { ALL_PARTNERS, PARTNER_COMPANIES, seedRecord } from '@/partners/seeds'
import { seedApplications } from '@/partners/seedsOffice'
import { PORTAL_KEY, isPortalBook, newBook } from '@/partners/storage'
import type { PartnerTheme } from '@/partners/themes'
import { slotAt } from '@/storefront/demoStorage'
import { localDateKey } from '@/utils/localDate'
import { browserStorage, keepInBrowser } from './demoKeep'

/**
 * Every partner with its apps, profile and referrals, in one place for all sides of the partner portal: the
 * partner's own (`usePartnerPortal`), the app store and directory (`usePartnerMarket`) and Maropost's
 * (`usePartnerAdmin`). What one side changes the others show. Kept in this browser (src/partners/storage.ts).
 */
export const usePartnerNetwork = defineStore('partnerNetwork', () => {
  const slot = slotAt(PORTAL_KEY, browserStorage(), isPortalBook)
  const book = ref(slot.load() ?? newBook())
  const keeper = keepInBrowser(slot, () => book.value, (saved) => { book.value = saved ?? newBook() })

  const now = new Date()
  const today = () => localDateKey(new Date())

  // The sample records are the same for as long as the page is open.
  const seeds = new Map(ALL_PARTNERS.map((company) => [company.id, seedRecord(company.id, now)]))
  const firstApplications = seedApplications(now)
  /** Who asked to become a partner, newest first. */
  const applications = computed(() => book.value.applications ?? firstApplications)
  const joined = computed(() => applications.value.filter((one) => one.status === 'Approved'))
  const recordOf = (id: string): CompanyRecord => book.value.changed[id] ?? seeds.get(id) ?? applicantRecord(joined.value.find((one) => one.id === id)!)

  const companies = computed<PartnerCompany[]>(() => [...ALL_PARTNERS, ...joined.value.map(applicantCompany)].map((company) => ({ ...company, tier: book.value.tiers[company.id] ?? company.tier })))
  const companyById = (id: string) => companies.value.find((company) => company.id === id)
  const apps = computed<MadeApp[]>(() => companies.value.flatMap((company) => recordOf(company.id).apps.map((app) => ({ app, company }))))
  const themes = computed<{ theme: PartnerTheme; company: PartnerCompany }[]>(() => companies.value.flatMap((company) => recordOf(company.id).themes.map((theme) => ({ theme, company }))))
  const agencies = computed<AgencyEntry[]>(() => companies.value.flatMap((company) => {
    const { profile } = recordOf(company.id)
    return profile ? [{ company, profile }] : []
  }))
  const referrals = computed<{ referral: Referral; company: PartnerCompany }[]>(() =>
    companies.value.flatMap((company) => recordOf(company.id).referrals.map((referral) => ({ referral, company }))))

  const change = (companyId: string, patch: Partial<CompanyRecord>) => {
    book.value = { ...book.value, changed: { ...book.value.changed, [companyId]: { ...recordOf(companyId), ...patch } } }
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
  /** Every partner as it was at first, with the same one open when it was there then. */
  function restore() {
    const first = newBook()
    book.value = { ...first, companyId: PARTNER_COMPANIES.some((one) => one.id === book.value.companyId) ? book.value.companyId : first.companyId, todayOnly: book.value.todayOnly }
    slot.clear()
    keeper.adopt()
  }

  /** Changes one theme, whoever makes it. */
  function changeTheme(id: string, to: (theme: PartnerTheme) => PartnerTheme) {
    const made = themes.value.find(({ theme }) => theme.id === id)
    if (made) change(made.company.id, { themes: recordOf(made.company.id).themes.map((theme) => (theme.id === id ? to(theme) : theme)) })
  }

  return { book, now, today, companies, companyById, applications, setApplications, apps, themes, agencies, referrals, recordOf, change, changeApp, changeTheme, changeProfile, restore }
})
