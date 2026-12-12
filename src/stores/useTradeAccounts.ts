import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { keepPerChannel } from '@/stores/demoKeep'
import { useContactsStore } from '@/stores/useContacts'
import { useNotifications } from '@/stores/useNotifications'
import { SEEDED_DEMO_CHANNELS, demoChannelRecord, demoSnapshotOf, replaceStoreRows } from '@/stores/useSalesChannels'
import { useUserProfile } from '@/stores/useUserProfile'
import { localDateKey } from '@/maropay/model'
import { canApplyTheme } from '@/storefront/demoStores'
import { historyFor } from '@/storefront/demoStores/install'
import type { InstallChannel } from '@/storefront/demoStores/install'
import * as rules from '@/b2b/applications'
import type { ApplicationDocument, ApplicationField, ApplicationInput, TradeApplication } from '@/b2b/applications'
import { companiesOf, companyIdOf, matchCompany } from '@/b2b/companies'
import type { Company } from '@/b2b/companies'
import { DEFAULT_TRADE_SETTINGS, TRADE_CONTACT_TAG, copySettings, isTradeSettings, savedSettings } from '@/b2b/settings'
import type { TradeDocumentKind, TradeSettings } from '@/b2b/settings'

// Trade accounts: each store's settings, and the applications businesses sent it.
// Only a store that can take a theme has any (src/storefront/demoStores/): both are
// kept in this browser in slots of the store's own (`trade-settings.v1`,
// `trade-applications.v2`), so an application sent in the storefront tab reaches the
// admin tab, and an approval reaches the storefront. Applications saved under
// `trade-applications.v1`, from before they carried documents and a company, are
// not read again.
// - Companies are not kept: they are read from the approved applications
//   (src/b2b/companies.ts).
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

/** A store's settings as the theme it runs now seeds them; off for a theme without trade accounts. */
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
  const applications = ref<TradeApplication[]>([])

  /** A store's trade settings; off for a store that has none. */
  function settingsFor(channelId: string): TradeSettings {
    return settings.value[channelId] ?? DEFAULT_TRADE_SETTINGS
  }

  const setStoreApplications = (channelId: string, list: TradeApplication[]): void => {
    applications.value = replaceStoreRows(applications.value, (app) => app.channelId === channelId, list.filter((app) => app.channelId === channelId))
  }

  // `null` from another tab: it restored the store or applied a theme, so seed it again.
  // ── Companies ────────────────────────────────────────────────────────────

  /** Every store's companies, newest first: the businesses with an approved buyer. */
  const companies = computed<Company[]>(() => companiesOf(applications.value))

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

  const keptSettings = keepPerChannel('trade-settings', 1, isTradeSettings, {
    read: settingsFor,
    take: (channelId, saved) => {
      const seeded = seededSettings(demoChannelRecord(channelId))
      settings.value[channelId] = saved ? savedSettings(saved, seeded) : seeded
    },
  })
  const keptApplications = keepPerChannel('trade-applications', 2, rules.isApplicationList, {
    read: (channelId) => applications.value.filter((app) => app.channelId === channelId),
    take: (channelId, saved) => setStoreApplications(channelId, saved ?? seededApplications(channelId)),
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
    keptSettings.attach(channel.id)
    keptApplications.attach(channel.id)
  }
  for (const channel of SEEDED_DEMO_CHANNELS) attachStore(channel)

  // A new application reaches the bell in whichever tab learns of it: this tab's
  // own, one this browser saved earlier, or one another tab just saved (the
  // storefront runs in its own tab), which the keeper above takes in. Pushing an
  // id the bell already has does nothing, so one path covers all three.
  const newlyPending = (): TradeApplication[] => applications.value.filter((app) => app.status === 'Pending' && !seededIds.has(app.id))
  watch(() => newlyPending().map((app) => app.id).join(), () => {
    for (const app of newlyPending()) {
      const channel = settingsFor(app.channelId).notify ? demoChannelRecord(app.channelId) : undefined
      if (!channel) continue
      useNotifications().push({
        id: `trade-app-${app.id}`,
        title: `New trade account application from ${rules.businessName(app)} on ${channel.name}`,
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
  const emailKey = (email: string): string => email.trim().toLowerCase()
  /** The emails whose contact carries the tag because of an approval here. */
  const tagged = new Set<string>()
  function syncContacts(): void {
    const contacts = useContactsStore()
    const contactOf = (email: string) => contacts.contacts.find((contact) => emailKey(contact.email) === email)
    const buyers = new Map(applications.value.filter((app) => app.status === 'Approved' && !app.revoked).map((app) => [emailKey(app.applicant.email), app]))
    for (const [email, app] of buyers) {
      const contact = contactOf(email)
      const company = companyOf(app)?.name ?? rules.businessName(app)
      if (!contact) {
        const { firstName, lastName, phone } = app.applicant
        contacts.addContact({ firstName, lastName, email: app.applicant.email, phone, company, tags: [TRADE_CONTACT_TAG] }, { onboarding: false })
      } else {
        contacts.addContactTags(contact.id, [TRADE_CONTACT_TAG])
        if (contact.company !== company) contacts.updateContact(contact.id, { company })
      }
      tagged.add(email)
    }
    for (const email of [...tagged].filter((email) => !buyers.has(email))) {
      tagged.delete(email)
      const contact = contactOf(email)
      if (contact) contacts.updateContact(contact.id, { tags: contact.tags.filter((tag) => tag !== TRADE_CONTACT_TAG) })
    }
  }
  watch(() => applications.value.map((app) => `${app.id} ${app.applicant.email} ${app.status} ${app.revoked ? 'revoked' : ''} ${app.companyId ?? ''}`).join(), syncContacts, { immediate: true, flush: 'sync' })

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

  /** The approved application that makes this email a trade buyer on the store, while its access stands. */
  function buyerFor(channelId: string, email: string | null | undefined): TradeApplication | undefined {
    return rules.tradeBuyer(applications.value, channelId, email)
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
    const problem = rules.applyProblem(applications.value, store, channelId, input.applicant.email, today())
    if (problem) return { ok: false, message: problem, errors: {} }
    const application = rules.submit(input, {
      id: newApplicationId(), number: rules.nextApplicationNumber(applications.value, channelId), channelId, termsVersion: store.terms.version, now: now(),
    })
    applications.value = [application, ...applications.value]
    return { ok: true, application }
  }

  const reply = (id: string, text: string, documents: ApplicationDocument[] = []) => change(id, (app) => rules.reply(app, text, now(), documents))
  const withdraw = (id: string) => change(id, (app) => rules.withdraw(app, now()))

  /**
   * Approves an application. With `joinCompanyId` the applicant becomes another buyer
   * of that company, in the company's own customer group; without it the approval
   * starts a company.
   */
  function approve(id: string, decision: { group: string; note?: string; message?: string; joinCompanyId?: string }): boolean {
    const { joinCompanyId, ...rest } = decision
    const company = joinCompanyId ? companyById(joinCompanyId) : undefined
    if (joinCompanyId && !company) return false
    return change(id, (app) => rules.approve(app, company
      ? { ...rest, group: company.customerGroup || rest.group, company: { id: company.id, name: company.name } }
      : rest, merchant(), now()))
  }
  const revoke = (id: string, reason = '') => change(id, (app) => rules.revoke(app, reason, merchant(), now()))
  const reject = (id: string, decision: { reason: string; message?: string; shareReason: boolean }) => change(id, (app) => rules.reject(app, decision, merchant(), now()))
  const requestInfo = (id: string, question: string) => change(id, (app) => rules.requestInfo(app, question, merchant(), now()))
  // Not while the same email has another application in review or a trade account on the store.
  const reopen = (id: string) => change(id, (app) => (rules.standingApplication(app, applications.value) ? app : rules.reopen(app, merchant(), now())))
  const assign = (id: string, reviewer: string) => change(id, (app) => rules.assign(app, reviewer, merchant(), now()))
  const addNote = (id: string, text: string) => change(id, (app) => rules.addNote(app, text, merchant(), now()))

  // ── Documents ────────────────────────────────────────────────────────────
  // Only what a file was is kept. The file a tab chose stays readable in that tab.

  const chosenFiles = ref<Record<string, string>>({})
  let documentIdCounter = 0

  /** The document a chosen file makes, ready to send with an application or a reply. */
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
    applications, applicationsFor, applicationById, applicationsOf, buyerFor, pendingCount,
    companies, companyById, companyOf, companyMatching, documentFromFile, documentUrl,
    submit, reply, withdraw, approve, reject, requestInfo, reopen, revoke, assign, addNote,
    attachDemo, reseedDemo, restoreDemoHistory,
  }
})
