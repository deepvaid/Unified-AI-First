import { useTradeReplay } from './useTradeReplay'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { keepPerChannel } from '@/stores/demoKeep'
import { useContactsStore } from '@/stores/useContacts'
import { useNotifications } from '@/stores/useNotifications'
import { usePlgStore } from '@/stores/usePlg'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { SEEDED_DEMO_CHANNELS, demoChannelRecord, demoSnapshotOf, replaceStoreRows, useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useUserProfile } from '@/stores/useUserProfile'
import { localDateKey } from '@/maropay/model'
import { canApplyTheme } from '@/storefront/demoStores'
import { historyFor } from '@/storefront/demoStores/install'
import type { InstallChannel } from '@/storefront/demoStores/install'
import { isSampleTradeBuyer } from '@/storefront/sampleAddressBooks'
import * as rules from '@/b2b/applications'
import type { ApplicationDocument, ApplicationField, ApplicationInput, TradeApplication } from '@/b2b/applications'
import { atSamplePrices, buyersOn, companiesOn, emailKey, emptyRecords, isCompanyRecords, manages, subCompany, userProblem } from '@/b2b/accounts'
import type { CompanyRecords, TradeBuyer } from '@/b2b/accounts'
import { companyCredit, defaultTerms, isUnpaid, paymentProblem, validReceipt, withPayment } from '@/b2b/invoices'
import type { TradeTerms, Invoice, InvoicePayment } from '@/b2b/invoices'
import { companyDocuments, companyIdOf, matchCompany } from '@/b2b/companies'
import type { Company } from '@/b2b/companies'
import type { ImportCompany } from '@/b2b/companyImport'
import type { AccessRule } from '@/b2b/productAccess'
import type { StoreTax, TaxDecision } from '@/b2b/tax'
import { DEFAULT_TRADE_SETTINGS, TRADE_CONTACT_TAG, copySettings, isTradeSettings, savedSettings } from '@/b2b/settings'
import type { TradeDocumentKind, TradeSettings } from '@/b2b/settings'

// Business accounts: each store's settings, and the applications businesses sent it.
// Only a store that can take a theme has any (src/storefront/demoStores/): both are
// kept in this browser in slots of the store's own (`trade-settings.v1`,
// `trade-applications.v2`), so an application sent in the storefront tab reaches the
// admin tab, and an approval reaches the storefront. Applications saved under
// `trade-applications.v1`, from before they carried documents and a company, are
// not read again.
// - Each store's added users, locations, appointments, terms and invoices
//   overlay its application records in trade-companies.v1.
// - A document is kept as its name, type and size. The file itself stays in the
//   tab that chose it (documentUrl), so another tab shows what was sent, not the file.
// - Settings come with the theme a store runs: applying a theme replaces them, and
//   "Restore original store" puts the seeded ones back.
// - Applications are history: applying a theme keeps them; only a restore puts them
//   back as seeded.
// The rules are in src/b2b/. A buyer's prices come from the store's price lists
// (src/stores/useProductExtras.ts), read with tradeDiscountFor.

const today = (): string => localDateKey(Date.now())
const now = (): string => new Date().toISOString()

/** A store's settings as the theme it runs now seeds them; off for a theme without business accounts. */
const seededSettings = (channel: InstallChannel | undefined): TradeSettings => copySettings(demoSnapshotOf(channel)?.trade?.settings ?? DEFAULT_TRADE_SETTINGS)

/** The applications a store had before the demo: a demo store's own, whatever theme it runs. */
const seededApplications = (channelId: string): TradeApplication[] => historyFor(channelId, today())?.tradeApplications ?? []

let applicationIdCounter = 0
function newApplicationId(): string {
  applicationIdCounter += 1
  return `ta-${Date.now().toString(36)}-${applicationIdCounter}`
}

/** What sending an application came to: the application, or why it was not taken (`errors` by field, else `message`). */
export type SubmitResult =
  | { ok: true; application: TradeApplication }
  | { ok: false; message: string; errors: Partial<Record<ApplicationField, string>> }

export const useTradeAccountsStore = defineStore('tradeAccounts', () => {
  /** By sales channel id. */
  const settings = ref<Record<string, TradeSettings>>({})
  const preview = useTradeReplay()
  const replay = computed(() => preview.apps)
  const liveApplications = ref<TradeApplication[]>([])
  const applications = computed(() => replay.value ?? liveApplications.value)

  /** A store's trade settings; off for a store that has none. */
  function settingsFor(channelId: string): TradeSettings {
    return settings.value[channelId] ?? DEFAULT_TRADE_SETTINGS
  }

  const setStoreApplications = (channelId: string, list: TradeApplication[]): void => {
    liveApplications.value = replaceStoreRows(liveApplications.value, (app) => app.channelId === channelId, list.filter((app) => app.channelId === channelId))
  }

  // ── Companies ────────────────────────────────────────────────────────────

  const liveRecords = ref<Record<string, CompanyRecords>>({})
  const records = computed(() => replay.value ? preview.records : liveRecords.value)
  const companies = computed(() => Object.entries(records.value).flatMap(([id, data]) => companiesOn(id, applications.value, data)))
  const buyers = computed(() => Object.entries(records.value).flatMap(([id, data]) =>
    buyersOn(companies.value.filter(c => c.channelId === id), applications.value, data)))
  const invoices = computed(() => Object.entries(records.value).flatMap(([id, data]) => data.invoices.filter(i => i.channelId === id)))

  function companyById(id: string): Company | undefined {
    return companies.value.find((company) => company.id === id)
  }

  /** The company an approved application made its applicant a buyer of. */
  function companyOf(app: TradeApplication): Company | undefined {
    const id = companyIdOf(app)
    return id ? companyById(id) : undefined
  }

  /** The company an application looks to be from, when the store already has it. */
  function companyMatching(app: TradeApplication): ReturnType<typeof matchCompany> {
    return matchCompany(app, companies.value)
  }

  function members(company: Company, includeShops = false): TradeBuyer[] {
    return buyers.value.filter(b => b.company.channelId === company.channelId &&
      (b.companyId === company.id || (includeShops && b.company.parentId === company.id)))
  }

  function adminFor(company: Company): TradeBuyer | undefined {
    return buyers.value.find(b => manages(b, company))
  }

  /** Whether this login is the admin of a company, whichever of its companies it is buying for now. */
  const managedBy = (company: Company, email: string): boolean => companiesOfBuyer(company.channelId, email).some(b => manages(b, company))

  function invoicesFor(company: Company): Invoice[] {
    return invoices.value.filter(i => i.channelId === company.channelId && i.companyId === company.id)
  }

  function invoiceFor(channelId: string | null, orderId: number): Invoice | undefined {
    return invoices.value.find(i => i.channelId === channelId && i.orderId === orderId)
  }

  function creditFor(company: Company) {
    const currency = demoChannelRecord(company.channelId)?.webStore?.currency ?? 'USD'
    return companyCredit(records.value[company.channelId]?.terms[company.id] ?? defaultTerms, invoicesFor(company), currency, records.value[company.channelId]?.credit, today())
  }

  function activity(company: Company, text: string, by = merchant()): void {
    records.value[company.channelId]!.history.unshift({ companyId: company.id, by, text, at: now() })
  }

  function addUser(company: Company, name: string, email: string, actor?: TradeBuyer): string | undefined {
    const data = records.value[company.channelId]
    if (!data || !companyById(company.id)) return 'Choose an existing company.'
    if (actor && !managedBy(company, actor.email)) return 'Only the company admin can add buyers.'
    const problem = userProblem(buyers.value, company, name, email)
    if (problem) return problem
    const addedBy = actor?.name ?? merchant()
    data.users.push({ id: crypto.randomUUID(), companyId: company.id, name: name.trim(), email: emailKey(email),
      addedBy, source: actor ? 'storefront' : 'merchant' })
    activity(company, 'Added ' + name.trim() + (actor ? ' on the storefront' : ' in the admin'), addedBy)
  }

  /** Puts the companies of a file in a store, each with its buyers (src/b2b/companyImport.ts). `invite` emails every buyer a link to sign in. */
  function importCompanies(channelId: string, companies: readonly ImportCompany[], invite: boolean): void {
    const data = records.value[channelId]
    if (!data) return
    const at = now()
    for (const one of companies) {
      const company: Company = one.existing ?? {
        id: 'co-' + crypto.randomUUID(), channelId, name: one.name, legalName: one.name, tradingName: '', taxId: one.taxId, type: 'company', industry: '', website: '',
        address: { ...one.address }, customerGroup: one.group, createdAt: at,
      }
      const added = one.buyers.map((buyer) => ({ id: crypto.randomUUID(), companyId: company.id, name: buyer.name, email: buyer.email, addedBy: merchant(), source: 'merchant' as const, ...(invite && { invitedAt: at }) }))
      if (!one.existing) {
        data.locations.push(company)
        data.terms[company.id] = { ...one.terms }
        const admin = one.buyers.findIndex((buyer) => buyer.admin)
        data.admins[company.id] = added[Math.max(0, admin)]!.id
      }
      data.users.push(...added)
      activity(company, `${one.existing ? 'Got' : 'Imported with'} ${added.length} ${added.length === 1 ? 'buyer' : 'buyers'} from a file`)
    }
  }
  /** Emails a buyer another link to sign in; the one before stops working. */
  function invite(user: TradeBuyer): void {
    const added = records.value[user.company.channelId]?.users.find((one) => one.id === user.id)
    if (added) added.invitedAt = now()
  }

  function addShop(parent: Company, name: string, address: Company['address'], taxId: string): Company | undefined {
    const shop = subCompany(parent, 'co-' + crypto.randomUUID(), name, address, taxId, now())
    const data = records.value[parent.channelId]
    if (!shop || !data || !companyById(parent.id)) return
    data.locations.push(shop)
    data.terms[shop.id] = { creditLimit: null, paymentTerms: creditFor(parent).paymentTerms }
    activity(parent, 'Added sub-company ' + shop.name)
    return shop
  }

  function setTerms(company: Company, terms: TradeTerms): void {
    if (terms.creditLimit !== null && (terms.creditLimit < 0 || !Number.isSafeInteger(terms.creditLimit)
      || !Number.isSafeInteger(terms.creditLimit * 100))) return
    records.value[company.channelId]!.terms[company.id] = { ...terms }
    activity(company, 'Updated credit and payment terms')
  }

  // ── Buying without tax (src/b2b/tax.ts) ──
  // A decision is the whole business's: a shop has its parent's.

  const rootOf = (company: Company): Company => companyById(company.parentId ?? company.id) ?? company
  const taxOf = (channelId: string): StoreTax | undefined => useSalesChannelsStore().channels.find((c) => c.id === channelId)?.webStore?.tax
  /** What was decided about the tax the store charges now; a decision about another tax does not count. */
  const taxDecisionFor = (company: Company): TaxDecision | undefined => {
    const made = records.value[company.channelId]?.tax?.[rootOf(company).id]
    const label = taxOf(company.channelId)?.label
    return made?.tax && label && made.tax !== label ? undefined : made
  }
  /** The certificates a business sent, with its buyers' applications. None to check where prices have the tax in them: a resale certificate is about a tax added at checkout. */
  const certificatesOf = (company: Company): ApplicationDocument[] =>
    taxOf(company.channelId)?.included ? [] : companyDocuments(rootOf(company), applications.value).map(({ document }) => document).filter(({ kind }) => kind === 'resale-certificate')

  function decideTax(company: Company, decision: Omit<TaxDecision, 'by' | 'at'>): void {
    const root = rootOf(company)
    const data = records.value[root.channelId]!
    const before = data.tax?.[root.id]
    data.tax = { ...data.tax, [root.id]: { ...decision, ...(taxOf(root.channelId) && { tax: taxOf(root.channelId)!.label }), by: merchant(), at: now() } }
    activity(root, decision.exempt ? `Buys without tax, by ${decision.certificate.name}` : before?.exempt ? 'Pays tax again' : `Pays tax: ${decision.certificate.name} was not accepted`)
  }

  // ── Which products a company sees (src/b2b/productAccess.ts) ──
  const accessFor = (channelId: string): AccessRule[] => records.value[channelId]?.access ?? []
  /** Keeps a rule in a store; a new one, without an id, gets the next. */
  function saveAccess(channelId: string, rule: Omit<AccessRule, 'id'> & { id?: number }): void {
    const data = records.value[channelId]
    if (!data) return
    const rules = accessFor(channelId)
    const id = rule.id ?? rules.reduce((most, one) => Math.max(most, one.id), 0) + 1
    data.access = rules.some((one) => one.id === id) ? rules.map((one) => (one.id === id ? { ...rule, id } : one)) : [{ ...rule, id }, ...rules]
  }
  function deleteAccess(channelId: string, id: number): void {
    const data = records.value[channelId]
    if (data) data.access = accessFor(channelId).filter((one) => one.id !== id)
  }

  // A vacancy is distinct from a company that has never changed its founding admin.
  function appoint(company: Company, buyerId: string | null): boolean {
    const parent = companyById(company.parentId ?? company.id)
    if (!parent) return false
    const replacement = members(parent, true).find(b => b.id === buyerId)
    if (buyerId !== null && !replacement) return false
    const data = records.value[parent.channelId]!
    data.admins[parent.id] = buyerId
    activity(parent, replacement ? 'Appointed ' + replacement.name + ' as company admin' : 'Company admin required')
    return true
  }

  function removeUser(user: TradeBuyer, replacement: string | null = null, actor?: TradeBuyer, reason = ''): boolean {
    const company = user.company
    const current = buyers.value.find(b => b.id === user.id && b.companyId === company.id)
    if (!current) return false
    if (actor && (current.isCompanyAdmin || !managedBy(company, actor.email))) return false
    const data = records.value[company.channelId]!
    if (current.isCompanyAdmin && (replacement === user.id || !appoint(company, replacement))) return false
    if (current.application) {
      if (!company.parentId && company.applicationId === current.id && !data.locations.some(c => c.id === company.id)) {
        data.locations.push({ ...company, address: { ...company.address } })
      }
      if (!change(current.id, app => rules.revoke(app, reason, actor?.name ?? merchant(), now()))) return false
    } else {
      data.users = data.users.filter(u => u.id !== user.id)
    }
    activity(company, 'Removed ' + user.name + (actor ? ' on the storefront' : ' in the admin'), actor?.name ?? merchant())
    return true
  }

  function recordPayment(invoice: Invoice, payment: InvoicePayment): boolean {
    const current = invoiceFor(invoice.channelId, invoice.orderId)
    if (!current || !isUnpaid(current) || !validReceipt(current, payment, today()) || paymentProblem(current, payment.amount)) return false
    const { payments, receipt } = current
    Object.assign(current, withPayment(current, payment))
    if (keptCompanies.save(invoice.channelId)) return true
    Object.assign(current, { payments, receipt })
    return false
  }

  const seededCompanies = (channelId: string) => historyFor(channelId, today())?.tradeCompanies ?? emptyRecords()
  const keptCompanies = keepPerChannel('trade-companies', 1, isCompanyRecords, {
    read: id => liveRecords.value[id]!,
    take: (id, saved) => { liveRecords.value[id] = saved ? atSamplePrices(saved, seededCompanies(id)) : seededCompanies(id) },
  })

  const keptSettings = keepPerChannel('trade-settings', 1, isTradeSettings, {
    read: settingsFor,
    take: (channelId, saved) => {
      const seeded = seededSettings(demoChannelRecord(channelId))
      settings.value[channelId] = saved ? savedSettings(saved, seeded) : seeded
    },
  })
  const keptApplications = keepPerChannel('trade-applications', 2, rules.isApplicationList, {
    read: (channelId) => liveApplications.value.filter((app) => app.channelId === channelId),
    take: (channelId, saved) => setStoreApplications(channelId, saved?.map(rules.savedApplication) ?? seededApplications(channelId)),
  })

  /** The stores whose settings and applications are seeded and kept (attachStore): each only once. */
  const attached = new Set<string>()
  /** The applications the stores were seeded with: old news, so they raise no notification. */
  const seededIds = new Set<string>()

  /**
   * Seeds a store's settings as the theme it runs now has them and its applications
   * as it had them before the demo, then keeps both: what this browser saved is
   * read, never cleared.
   */
  function attachStore(channel: InstallChannel): void {
    if (attached.has(channel.id)) return
    attached.add(channel.id)
    settings.value[channel.id] = seededSettings(channel)
    const seeded = seededApplications(channel.id)
    for (const app of seeded) seededIds.add(app.id)
    setStoreApplications(channel.id, seeded)
    liveRecords.value[channel.id] = seededCompanies(channel.id)
    keptCompanies.attach(channel.id)
    keptSettings.attach(channel.id)
    keptApplications.attach(channel.id)
  }
  for (const channel of SEEDED_DEMO_CHANNELS) attachStore(channel)

  // A new application reaches the bell in whichever tab learns of it: this tab's
  // own, one this browser saved earlier, or one another tab just saved (the
  // storefront runs in its own tab), which the keeper above takes in. Pushing an
  // id the bell already has does nothing, so one path covers all three.
  const newlyPending = (): TradeApplication[] => liveApplications.value.filter((app) => app.status === 'Pending' && !seededIds.has(app.id))
  watch(() => newlyPending().map((app) => app.id).join(), () => {
    for (const app of newlyPending()) {
      const channel = settingsFor(app.channelId).notify ? demoChannelRecord(app.channelId) : undefined
      if (!channel) continue
      useNotifications().push({
        id: `trade-app-${app.id}`,
        title: `New business account application from ${rules.businessName(app)} on ${channel.name}`,
        to: { name: 'WholesaleApplicationDetail', params: { accountId: channel.accountId, id: app.id } },
      })
    }
  }, { immediate: true })

  // Contacts live for the tab, while applications are kept in the browser. So the
  // buyers' contacts follow the applications, in step with every change to them: as
  // this store starts (the seeded buyer, and what this browser saved), after each
  // action here, and when another tab's change is taken in. A buyer with trade
  // access has a contact tagged Wholesale that carries the company's name. One is
  // made if there is none, which is not the merchant adding contacts, so the
  // onboarding step stays as it is. The tag comes off when the access ends.
  /** The emails whose contact carries the tag because of an approval here. */
  const tagged = new Set<string>()
  /** The account a store is in, when someone signed up for that account. */
  function signedUpOwnerOf(channelId: string): string | undefined {
    const accountId = useSalesChannelsStore().channels.find((channel) => channel.id === channelId)?.accountId
    return accountId && usePlgStore().signedUp(accountId) ? accountId : undefined
  }
  function syncContacts(): void {
    if (replay.value) return
    const contacts = useContactsStore()
    const contactOf = (email: string) => contacts.contacts.find((contact) => emailKey(contact.email) === email)
    // Somebody who buys for several companies is a contact of the first.
    const active = new Map([...buyers.value].reverse().map(b => [b.email, b]))
    for (const [email, app] of active) {
      const contact = contactOf(email)
      const company = app.company.name
      if (!contact) {
        const { firstName, lastName, phone } = app.applicant
        contacts.addContact({ firstName, lastName, email: app.applicant.email, phone, company, tags: [TRADE_CONTACT_TAG] }, { onboarding: false, accountId: signedUpOwnerOf(app.company.channelId) })
      } else {
        contacts.addContactTags(contact.id, [TRADE_CONTACT_TAG])
        if (contact.company !== company) contacts.updateContact(contact.id, { company })
      }
      tagged.add(email)
    }
    for (const email of [...tagged].filter((email) => !active.has(email))) {
      tagged.delete(email)
      const contact = contactOf(email)
      if (contact) contacts.updateContact(contact.id, { tags: contact.tags.filter((tag) => tag !== TRADE_CONTACT_TAG) })
    }
  }
  watch(() => buyers.value.map(b => [b.id, b.email, b.companyId].join(':')).join(), syncContacts, { immediate: true, flush: 'sync' })

  // ── Reading ──────────────────────────────────────────────────────────────

  /** A store's applications, in the order they are held (newest sent first). */
  function applicationsFor(channelId: string): TradeApplication[] {
    return applications.value.filter((app) => app.channelId === channelId)
  }

  function applicationById(id: string): TradeApplication | undefined {
    return applications.value.find((app) => app.id === id)
  }

  /** One email's applications on a store, newest first: what the storefront's account page shows. */
  function applicationsOf(channelId: string, email: string | null | undefined): TradeApplication[] {
    return rules.applicationsOf(applications.value, channelId, email)
  }

  /** One login on a store, once for each company it buys for. */
  function companiesOfBuyer(channelId: string, email: string | null | undefined): TradeBuyer[] {
    return email ? buyers.value.filter(b => b.company.channelId === channelId && b.email === emailKey(email)) : []
  }

  /** The approved buyer a login is: for the company asked for, else the one it chose to buy for on this tab, else its first. */
  function buyerFor(channelId: string, email: string | null | undefined, companyId?: string): TradeBuyer | undefined {
    const mine = companiesOfBuyer(channelId, email)
    const chosen = companyId ?? useStorefrontShopperStore().companyFor(channelId)
    return mine.find(b => b.companyId === chosen) ?? mine[0]
  }

  /** The application of the store's sample account: the approved trade buyer it is seeded with, else the one approved last. */
  function sampleBuyerFor(channelId: string): TradeApplication | undefined {
    const approved = applicationsFor(channelId).filter((app) => buyerFor(channelId, app.applicant.email))
    return approved.find((app) => isSampleTradeBuyer(app.applicant.email)) ?? approved[0]
  }

  /** Applications waiting on the merchant, across every store: the sidebar's badge. */
  const pendingCount = computed(() => applications.value.filter((app) => app.status === 'Pending').length)

  // ── Settings ─────────────────────────────────────────────────────────────

  function saveSettings(channelId: string, next: TradeSettings): void {
    settings.value[channelId] = copySettings(next)
  }

  // ── Applications ─────────────────────────────────────────────────────────
  // The storefront calls the applicant's actions, the admin the merchant's, which
  // carry the name of whoever is signed in.

  const merchant = (): string => useUserProfile().displayName

  /** Puts a changed copy in place. Returns whether the rule changed anything. */
  function change(id: string, rule: (app: TradeApplication) => TradeApplication): boolean {
    const index = applications.value.findIndex((app) => app.id === id)
    const current = applications.value[index]
    if (!current) return false
    const next = rule(current)
    if (next === current) return false
    applications.value[index] = next
    return true
  }

  /** Sends an application to a store, once the form is complete and the email may apply. */
  function submit(channelId: string, input: ApplicationInput): SubmitResult {
    const store = settingsFor(channelId)
    const errors = rules.applicationErrors(input, store)
    if (Object.keys(errors).length) return { ok: false, message: 'Some details are missing or need another look.', errors }
    if (buyerFor(channelId, input.applicant.email)) return { ok: false, message: 'You already have a business account.', errors: {} }
    const problem = rules.applyProblem(applications.value, store, channelId, input.applicant.email, today())
    if (problem) return { ok: false, message: problem, errors: {} }
    const application = rules.submit(input, {
      id: replay.value ? 'ta-4004' : newApplicationId(), number: replay.value ? 4004 : rules.nextApplicationNumber(applications.value, channelId), channelId, termsVersion: store.terms.version, now: now(),
    })
    if (replay.value) replay.value.unshift(application)
    else liveApplications.value = [application, ...liveApplications.value]
    return { ok: true, application }
  }

  const withdraw = (id: string) => change(id, (app) => rules.withdraw(app, now()))

  /**
   * Approves an application. With `joinCompanyId` the applicant becomes another buyer
   * of that company, in the company's own customer group; without it the approval
   * starts a company.
   */
  function approve(id: string, decision: { group: string; note?: string; joinCompanyId?: string }): boolean {
    const { joinCompanyId, ...rest } = decision
    const company = joinCompanyId ? companyById(joinCompanyId) : undefined
    const candidate = applicationById(id)
    if (!candidate || (joinCompanyId && company?.channelId !== candidate.channelId)) return false
    if (buyerFor(candidate.channelId, candidate.applicant.email)) return false
    const done = change(id, (app) => rules.approve(app, company
      ? { ...rest, group: company.customerGroup || rest.group, company: { id: company.id, name: company.name } }
      : rest, merchant(), now()))
    // What the applicant filled in of the store's own fields is the new company's.
    const approved = applicationById(id)
    const made = approved && companyIdOf(approved)
    const data = records.value[candidate.channelId]
    if (done && !company && made && data && approved.own) data.own = { ...data.own, [made]: { ...approved.own } }
    return done
  }
  function revoke(id: string, reason = '', replacement: string | null = null): boolean {
    const user = buyers.value.find(b => b.application?.id === id)
    return !!user && removeUser(user, replacement, undefined, reason)
  }
  const reject = (id: string, decision: { reason: string; note?: string; shareReason: boolean }) => change(id, (app) => rules.reject(app, decision, merchant(), now()))
  // Not while the same email has another application in review or a business account on the store.
  const reopen = (id: string) => change(id, (app) => (rules.standingApplication(app, applications.value) || buyerFor(app.channelId, app.applicant.email) ? app : rules.reopen(app, merchant(), now())))
  const assign = (id: string, reviewer: string) => change(id, (app) => rules.assign(app, reviewer, merchant(), now()))
  const addNote = (id: string, text: string) => change(id, (app) => rules.addNote(app, text, merchant(), now()))

  // ── Documents ────────────────────────────────────────────────────────────
  // Only what a file was is kept. The file a tab chose stays readable in that tab.

  const chosenFiles = ref<Record<string, string>>({})
  let documentIdCounter = 0

  /** The document a chosen file makes, ready to send with an application. */
  function documentFromFile(kind: TradeDocumentKind, file: File): ApplicationDocument {
    documentIdCounter += 1
    const id = `doc-${Date.now().toString(36)}-${documentIdCounter}`
    chosenFiles.value[id] = URL.createObjectURL(file)
    return { id, kind, name: file.name, size: file.size, type: file.type, addedAt: now() }
  }

  /** Where a document can be opened from: a seeded one's sample file, or the file this tab chose. Undefined in any other tab. */
  function documentUrl(document: ApplicationDocument): string | undefined {
    return document.sample ?? chosenFiles.value[document.id]
  }

  // ── Demo stores (contract: src/stores/useDemoStores.ts) ──────────────────

  /** The store's record when it can take a theme (inside an action: it reads the sales channels store). */
  const demoChannel = (channelId: string): InstallChannel | undefined => {
    const channel = demoChannelRecord(channelId)
    return canApplyTheme(channel) ? channel : undefined
  }

  /**
   * Brings a store that can take a theme in with what this browser saved for it,
   * as the app starts (a store made from a theme). Nothing saved is cleared. Does
   * nothing a second time, or for a store that cannot take a theme.
   */
  function attachDemo(channelId: string): void {
    const channel = demoChannel(channelId)
    if (channel) attachStore(channel)
  }

  /**
   * The store's trade settings follow the theme it runs now (contract: reseedDemo):
   * on restore and when a theme is applied. Its applications stay. A store that
   * cannot take a theme is left alone.
   */
  function reseedDemo(channelId: string): void {
    const channel = demoChannel(channelId)
    if (!channel) return
    attachStore(channel)
    keptSettings.clear(channelId)
    settings.value[channelId] = seededSettings(channel)
    keptSettings.adopt(channelId)
  }

  /** Puts the store's applications back as seeded (contract: restoreDemoHistory, a restore only). */
  function restoreDemoHistory(channelId: string): void {
    const channel = demoChannel(channelId)
    if (!channel) return
    attachStore(channel)
    keptApplications.clear(channelId)
    setStoreApplications(channelId, seededApplications(channelId))
    keptApplications.adopt(channelId)
  }

  return {
    settings, settingsFor, saveSettings,
    applications, applicationsFor, applicationById, applicationsOf, buyerFor, companiesOfBuyer, sampleBuyerFor, pendingCount,
    replayDraft: computed(() => preview.draft),
    records, buyers, members, adminFor, invoices, invoicesFor, invoiceFor, creditFor, taxDecisionFor, certificatesOf, decideTax, accessFor, saveAccess, deleteAccess,
    addUser, importCompanies, invite, removeUser, appoint, addShop, setTerms, recordPayment,
    refreshTrade(id: string) {
      keptApplications.refresh(id)
      keptCompanies.refresh(id)
    },
    reconcileInvoice(bill: Invoice) {
      const data = records.value[bill.channelId]
      if (!data) return
      const current = invoiceFor(bill.channelId, bill.orderId)
      if (!current) data.invoices.push({ ...bill })
      else if (isUnpaid(current) && (bill.receipt || (bill.payments?.length ?? 0) > (current.payments?.length ?? 0))) Object.assign(current, { payments: bill.payments, receipt: bill.receipt })
      else if (isUnpaid(current) && bill.voidedOn) current.voidedOn = bill.voidedOn
    },
    companies, companiesOn: (id: string) => companies.value.filter(c => c.channelId === id), companyById, companyOf, companyMatching, documentFromFile, documentUrl,
    submitVerified(channelId: string, input: ApplicationInput, code: string): SubmitResult {
      if (!/^\d{6}$/.test(code)) return { ok: false, message: 'Enter exactly six digits.', errors: {} }
      if (!replay.value) {
        keptApplications.refresh(channelId)
        keptCompanies.refresh(channelId)
      }
      const result = submit(channelId, input)
      if (result.ok && !replay.value) keptApplications.save(channelId)
      return result
    },
    submit, withdraw, approve, reject, reopen, revoke, assign, addNote,
    attachDemo, reseedDemo, restoreDemoHistory,
    restoreCompanyHistory(channelId: string) {
      keptCompanies.clear(channelId)
      liveRecords.value[channelId] = seededCompanies(channelId)
      keptCompanies.adopt(channelId)
    },
  }
})
