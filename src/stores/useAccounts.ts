import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'

export type SubscriptionKey =
  | 'commerce'
  | 'retail'
  | 'marketing'
  | 'analytics'
  | 'service'
  | 'davinci'

/** The person who owns a self-created (trial) account. Seed accounts have none and fall back to the demo identity. */
export interface AccountOwner {
  /** Supplied by the user, or null — never inferred from the email address. */
  name: string | null
  email: string
  role: string
  /** When the in-app welcome dialog was answered or skipped; null/undefined = still to show. */
  welcomedAt?: string | null
}

/** What the person signed in may change in an account: a member sees the account's pages, and who to ask. */
export type AccountRole = 'Owner' | 'Admin' | 'Member'

/** Label a self-created account carries until its owner names the workspace. */
export const TRIAL_WORKSPACE_FALLBACK = 'Trial workspace'

export interface Account {
  id: string
  name: string
  initials: string
  color: 'primary' | 'secondary' | 'success'
  subscriptions: SubscriptionKey[]
  /** Sidebar appearance for this account; omitted = gray (the default). */
  sidebarTheme?: 'white' | 'gray' | 'dark'
  /** The visitor's role in a sample account; omitted = Owner. */
  role?: AccountRole
  /** Present on accounts created by a signup flow; drives the AppBar identity. */
  owner?: AccountOwner
}

export const roleIn = (account: Account): string => account.owner?.role ?? account.role ?? 'Owner'

/** The subscriptions a plan decides. Analytics and Da Vinci come with the account. */
const PLAN_CLOUDS: readonly SubscriptionKey[] = ['commerce', 'retail', 'marketing', 'service']

const STORAGE_KEY = 'mp.activeAccountId'

const DEFAULT_ACCOUNTS: Account[] = [
  {
    id: '2000290',
    name: 'Scooter Village (All access)',
    initials: 'SV',
    color: 'primary',
    subscriptions: ['commerce', 'retail', 'marketing', 'analytics', 'service', 'davinci'],
  },
  {
    id: '2000291',
    name: 'Maropost Demo Store',
    initials: 'MD',
    color: 'secondary',
    subscriptions: ['commerce', 'retail', 'marketing', 'analytics', 'service', 'davinci'],
    sidebarTheme: 'white',
    role: 'Admin',
  },
  {
    id: '2000292',
    name: 'Growth Starter (No Service Cloud)',
    initials: 'GS',
    color: 'success',
    subscriptions: ['marketing', 'analytics'],
  },
  {
    id: '2000293',
    name: 'Acme Outdoor Gear',
    initials: 'AO',
    color: 'primary',
    subscriptions: ['commerce', 'marketing', 'analytics'],
  },
  {
    id: '2000294',
    name: 'Bella Cosmetics (Commerce + Marketing + Service)',
    initials: 'BC',
    color: 'secondary',
    subscriptions: ['commerce', 'marketing', 'service'],
  },
  {
    id: '2000295',
    name: 'Cedar & Pine Home (Shopping Assistant only)',
    initials: 'CP',
    color: 'success',
    subscriptions: ['commerce'],
  },
  {
    id: '2000296',
    name: 'Downtown Roasters',
    initials: 'DR',
    color: 'primary',
    subscriptions: ['commerce', 'marketing', 'analytics'],
  },
  {
    id: '2000297',
    name: 'EliteWear Athletics',
    initials: 'EA',
    color: 'secondary',
    subscriptions: ['commerce', 'retail', 'marketing', 'analytics', 'service', 'davinci'],
  },
  {
    id: '2000298',
    name: 'Freshly Baked Co. (Service only)',
    initials: 'FB',
    color: 'success',
    subscriptions: ['service'],
  },
  {
    id: '2000299',
    name: 'GreenLeaf Organics',
    initials: 'GL',
    color: 'primary',
    subscriptions: ['commerce', 'marketing', 'analytics'],
  },
  {
    id: '2000300',
    name: 'Harbor Fish Market',
    initials: 'HF',
    color: 'secondary',
    subscriptions: ['commerce', 'marketing'],
    role: 'Member',
  },
  {
    id: '2000301',
    name: 'Ironside Fitness',
    initials: 'IF',
    color: 'success',
    subscriptions: ['marketing', 'analytics', 'davinci'],
  },
  {
    id: '2000302',
    name: 'Jade & Willow Spa',
    initials: 'JW',
    color: 'primary',
    subscriptions: ['commerce', 'marketing', 'service'],
  },
  {
    id: '2000303',
    name: 'Urban Counter (Retail only)',
    initials: 'UC',
    color: 'secondary',
    subscriptions: ['retail', 'analytics'],
  },
]

const CUSTOM_ACCOUNTS_KEY = 'mp.accounts.v1'

/** Demo-created accounts (e.g. PLG trial signups) persisted across reloads. */
function readStoredCustomAccounts(): Account[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(CUSTOM_ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (a): a is Account =>
        !!a && typeof a.id === 'string' && typeof a.name === 'string'
        && Array.isArray(a.subscriptions) && !DEFAULT_ACCOUNTS.some(d => d.id === a.id),
    )
  } catch {
    return []
  }
}

function readStoredId(all: Account[], fallback: string): string {
  if (typeof window === 'undefined') return fallback
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return fallback
    return all.some(a => a.id === stored) ? stored : fallback
  } catch {
    return fallback
  }
}

export const useAccountsStore = defineStore('accounts', () => {
  const known = ref<Account[]>([...DEFAULT_ACCOUNTS.map((account) => ({ ...account })), ...readStoredCustomAccounts()])

  // What an account subscribes to follows its plan (usePlg gives the reader; null = no plan of its own,
  // so the account as listed above). One place, so the route gate, the menu and Da Vinci cannot disagree.
  const planOf = shallowRef<(account: Account) => readonly SubscriptionKey[] | null>(() => null)
  const accounts = computed(() => known.value.map((account): Account => {
    const clouds = planOf.value(account)
    return clouds ? { ...account, subscriptions: [...clouds, ...account.subscriptions.filter(key => !PLAN_CLOUDS.includes(key))] } : account
  }))
  const trialEndedFor = shallowRef<(account: Account) => boolean>(() => false)
  function followPlans(reader: (account: Account) => readonly SubscriptionKey[] | null, trialEnded: (account: Account) => boolean) {
    planOf.value = reader
    trialEndedFor.value = trialEnded
  }

  const activeId = ref<string>(readStoredId(accounts.value, DEFAULT_ACCOUNTS[0]!.id))

  const activeAccount = computed(
    () => accounts.value.find(a => a.id === activeId.value) ?? accounts.value[0] ?? DEFAULT_ACCOUNTS[0]!,
  )

  /** The account's keys, users and roles are the owner's and the Admins' to see and change. */
  const canManage = computed(() => roleIn(activeAccount.value) !== 'Member')

  /** Made by signing up, so what is closed to it can be bought in the app. */
  const signedUp = computed(() => !!activeAccount.value.owner)
  const trialEnded = computed(() => trialEndedFor.value(activeAccount.value))

  function hasSubscription(key: SubscriptionKey): boolean {
    return activeAccount.value?.subscriptions.includes(key) ?? false
  }

  function hasAnySubscription(keys: SubscriptionKey[]): boolean {
    return keys.some(key => hasSubscription(key))
  }

  function switchTo(id: string) {
    if (!accounts.value.some(a => a.id === id)) return
    activeId.value = id
  }

  function persistCustomAccounts() {
    if (typeof window === 'undefined') return
    try {
      const custom = known.value.filter(a => !DEFAULT_ACCOUNTS.some(d => d.id === a.id))
      window.localStorage.setItem(CUSTOM_ACCOUNTS_KEY, JSON.stringify(custom))
    } catch {
      // ignore storage quota / disabled errors
    }
  }

  function addAccount(account: Account) {
    if (accounts.value.some(a => a.id === account.id)) return
    known.value = [...known.value, account]
    persistCustomAccounts()
  }

  /** Takes in the accounts another tab has made or changed since this one was opened. */
  function catchUp() {
    const stored = new Map(readStoredCustomAccounts().map(a => [a.id, a]))
    const next = known.value.map(a => stored.get(a.id) ?? a)
    for (const account of next) stored.delete(account.id)
    next.push(...stored.values())
    if (JSON.stringify(next) !== JSON.stringify(known.value)) known.value = next
  }

  /** Edits a self-created account in place (name, initials, owner). Seed accounts are immutable. */
  function updateAccount(id: string, patch: Partial<Pick<Account, 'name' | 'initials' | 'owner'>>) {
    if (DEFAULT_ACCOUNTS.some(d => d.id === id)) return
    const idx = known.value.findIndex(a => a.id === id)
    if (idx === -1) return
    const next = [...known.value]
    next[idx] = { ...next[idx]!, ...patch }
    known.value = next
    persistCustomAccounts()
  }

  /** Removes a self-created account (seed accounts are permanent). Falls back to the first seed account if it was active. */
  function removeAccount(id: string) {
    if (DEFAULT_ACCOUNTS.some(d => d.id === id)) return
    if (!accounts.value.some(a => a.id === id)) return
    known.value = known.value.filter(a => a.id !== id)
    if (activeId.value === id) activeId.value = DEFAULT_ACCOUNTS[0]!.id
    persistCustomAccounts()
  }

  watch(activeId, (next) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage quota / disabled errors
    }
  })

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.key === CUSTOM_ACCOUNTS_KEY) catchUp()
    })
  }

  return { accounts, activeId, activeAccount, canManage, signedUp, trialEnded, hasSubscription, hasAnySubscription, followPlans, switchTo, catchUp, addAccount, updateAccount, removeAccount }
})
