// Who is signed in and the accounts they can switch to: read by the account button in the bar and by the
// menu under the name, so the two say the same. Sample identity; the accounts are the live switcher's.
import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { SAMPLE_USER } from '../kit/seed'
import { useTrialAccount } from '../kit/trialAccount'

const LIVE_ACCOUNTS = [
  { id: '2000290', name: 'MMC-MSC-MCC Scooter Village' },
  { id: '2002172', name: 'MRC QA 2026-Aug 001' },
  { id: '1400', name: 'Old Code Cloud-UAT 1400' },
  { id: '116000', name: 'Regular UID Cloud-UAT - 116000' },
]

const initialsOf = (name: string) => name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export function useCurrentAccounts(accountId: MaybeRefOrGetter<string>) {
  // An account someone signed up for is on screen as itself: its owner and its name. The list has a running
  // trial from the live accounts too, so there is a way back to it.
  const { account: trialAccount, running } = useTrialAccount()
  const listed = computed(() => trialAccount.value ?? running.value)
  const accounts = computed(() => (listed.value ? [{ id: listed.value.id, name: listed.value.name }, ...LIVE_ACCOUNTS] : LIVE_ACCOUNTS))
  const account = computed(() => {
    const id = toValue(accountId)
    return accounts.value.find((entry) => entry.id === id) ?? { id, name: `Account ${id}` }
  })
  const user = computed(() => {
    const owner = trialAccount.value?.owner
    if (!trialAccount.value || !owner) return SAMPLE_USER
    const name = owner.name ?? trialAccount.value.name
    return { name, email: owner.email, initials: initialsOf(name) }
  })
  return { accounts, account, user }
}
