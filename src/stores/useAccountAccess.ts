import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AccessBook, AccessStatus, AccountAccess, AccountRights, AskForm, AskProblems } from '@/partners/access'
import {
  ACCESS_KEY, PAIR_WRONG, TRIES_A_DAY, TRIES_OVER, accessCode, accessNews, askFor, askProblems, changeRights, comers, decline, endAccess, inOrder, isAccessBook, leave, letIn, newAccessBook,
  opened, rightsText, sameCode, sendPeople, statusOf, takeBack, triedToday,
} from '@/partners/access'
import type { PartnerCompany } from '@/partners/model'
import { seedAccess } from '@/partners/seedsAccess'
import { slotAt } from '@/storefront/demoStorage'
import type { AuditAction } from './rbacData'
import { browserStorage, keepInBrowser } from './demoKeep'
import { useAccountsStore } from './useAccounts'
import { useNotifications } from './useNotifications'
import { usePartnerNetwork } from './usePartnerNetwork'
import { useRbacStore } from './useRbac'

/** One partner in one account, as either side lists it. */
export interface AccessRow {
  id: string
  access: AccountAccess
  status: AccessStatus
  /** The merchant's name, without what the prototype's account list adds to it: "(All access)". */
  account: string
  partner: PartnerCompany
}

/**
 * Partners working in accounts their merchants already have, for both sides: the partner's page Merchant accounts and the
 * merchant's Settings › Partner access (rules: src/partners/access.ts). Kept in this browser.
 */
export const useAccountAccess = defineStore('accountAccess', () => {
  const accounts = useAccountsStore()
  const network = usePartnerNetwork()
  const { today } = network

  const slot = slotAt(ACCESS_KEY, browserStorage(), isAccessBook)
  const book = ref<AccessBook>(slot.load() ?? newAccessBook())
  const keeper = keepInBrowser(slot, () => book.value, (saved) => { book.value = saved ?? newAccessBook() })
  const seeds = seedAccess(network.now)
  const all = computed(() => book.value.rows ?? seeds)

  const nameOf = (accountId: string) => accounts.accounts.find((one) => one.id === accountId)?.name.replace(/\s*\([^)]*\)$/, '')
  /** An account that was removed takes its partners' access with it. */
  const rows = computed<AccessRow[]>(() => inOrder(all.value.flatMap((access) => {
    const [account, partner] = [nameOf(access.accountId), network.companyById(access.companyId)]
    return account && partner ? [{ id: access.id, access, status: statusOf(access, today(), partner.suspended), account, partner }] : []
  })))
  const rowById = (id: string) => rows.value.find((row) => row.id === id)
  const rowsOf = (companyId: string) => rows.value.filter((row) => row.partner.id === companyId)
  const rowsAt = (accountId: string) => rows.value.filter((row) => row.access.accountId === accountId)
  const waitingAt = (accountId: string) => rowsAt(accountId).filter((row) => row.status === 'Request sent').length
  /** Who comes, with their names as the partner's team has them. */
  const peopleOf = (access: AccountAccess) => comers(access, network.recordOf(access.companyId).team)
  const newsFor = (companyId: string) => rowsOf(companyId).flatMap(({ access, account }) => accessNews(access, account))

  const put = (access: AccountAccess) => {
    const others = all.value.filter((one) => one.id !== access.id)
    book.value = { ...book.value, rows: [access, ...others] }
  }
  /** Nothing is kept where nothing changed. */
  function change(id: string, to: (access: AccountAccess) => AccountAccess): boolean {
    const was = all.value.find((one) => one.id === id)
    const now = was && to(was)
    if (!now || now === was) return false
    put(now)
    return true
  }

  /* ── The code ── */
  const codeAt = (accountId: string) => accessCode(accountId, book.value.codes[accountId])
  const triesLeft = (companyId: string) => TRIES_A_DAY - triedToday(book.value.tries[companyId], today())

  /* ── The partner ── */

  /** Sends a request, or says what is in the way. A wrong pair of numbers counts as a try, whether there is such an account or not. */
  function ask(companyId: string, form: AskForm): AskProblems {
    const accountId = form.accountId.replace(/\D/g, '')
    const before = all.value.find((one) => one.companyId === companyId && one.accountId === accountId)
    const problems = askProblems(form, before && rowById(before.id)?.status)
    if (Object.keys(problems).length) return problems
    if (triesLeft(companyId) <= 0) return { code: TRIES_OVER }
    const account = nameOf(accountId)
    if (!account || !sameCode(form.code, codeAt(accountId))) {
      const count = triedToday(book.value.tries[companyId], today()) + 1
      book.value = { ...book.value, tries: { ...book.value.tries, [companyId]: { on: today(), count } } }
      return { code: count < TRIES_A_DAY ? PAIR_WRONG : TRIES_OVER }
    }
    const access = askFor(companyId, form, today(), before)
    put(access)
    useNotifications().push({
      id: `partner-asks-${access.id}-${access.events.length}`,
      title: `${network.companyById(companyId)!.name} asks to work in ${account}`,
      to: { name: 'SettingsPartnerAccess', params: { accountId }, query: { open: access.id } },
    })
    return {}
  }
  const cancel = (id: string) => change(id, (access) => takeBack(access, today()))
  const quit = (id: string) => change(id, (access) => leave(access, today()))
  const choosePeople = (id: string, people: string[]) => change(id, (access) => sendPeople(access, people, today()))
  const visit = (id: string) => change(id, (access) => (rowById(id)?.status === 'Active' ? opened(access, today()) : access))

  /* ── The merchant, who signs for it in the audit log ── */
  const rbac = useRbacStore()
  function log(action: AuditAction, id: string, label: string, summary: string) {
    rbac.logEvent({ action, targetType: 'partner', targetId: id, targetLabel: label, summary })
  }
  function decide(id: string, action: AuditAction, summary: string, to: (access: AccountAccess, by: string) => AccountAccess): boolean {
    const row = rowById(id)
    const done = !!row && change(id, (access) => to(access, rbac.myName))
    if (done) log(action, row.partner.id, row.partner.name, summary)
    return done
  }
  const allow = (id: string, can: AccountRights) => decide(id, 'partner.let_in', `Let in: ${rightsText(can)}`, (access, by) => letIn(access, can, by, today()))
  const setRights = (id: string, can: AccountRights) => decide(id, 'partner.changed', `Can now: ${rightsText(can)}`, (access, by) => changeRights(access, can, by, today()))
  const refuse = (id: string, note: string) => decide(id, 'partner.declined', note.trim() ? `Declined: ${note.trim()}` : 'Declined the request', (access, by) => decline(access, note, by, today()))
  const end = (id: string) => decide(id, 'partner.ended', 'Ended the access', (access, by) => endAccess(access, by, today()))
  function newCode(accountId: string) {
    book.value = { ...book.value, codes: { ...book.value.codes, [accountId]: (book.value.codes[accountId] ?? 0) + 1 } }
    log('partner.new_code', accountId, 'Access code', 'Made a new access code. The old one no longer works')
  }

  function restore() {
    book.value = newAccessBook()
    slot.clear()
    keeper.adopt()
  }

  return { rowById, rowsOf, rowsAt, waitingAt, peopleOf, newsFor, codeAt, triesLeft, ask, cancel, quit, choosePeople, visit, allow, setRights, refuse, end, newCode, restore }
})
