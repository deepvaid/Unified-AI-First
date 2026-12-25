// An account someone signed up for, while it is on screen in the replica (`/signup?app=current` lands
// here). The replica's own account (2002172) is a picture of the live app with no plan behind it; this one is
// real in the prototype: its plan, store and setup steps are the target app's. So this is the one file
// under src/current/ that reads those stores (scripts/check-current-app.mjs allows it by name), and
// what is shown for such an account asks here.
import { computed, inject, provide, watch, type ComputedRef, type InjectionKey, type Ref } from 'vue'
import { provideChatbotLinks } from '@/composables/useChatbotLinks'
import { providePlgLinks } from '@/composables/usePlgLinks'
import { useAccountsStore, type Account } from '@/stores/useAccounts'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { usePlgStore } from '@/stores/usePlg'
import { useSalesChannelsStore, type SalesChannel } from '@/stores/useSalesChannels'
import { useTrialLabStore } from '@/stores/useTrialLab'
import { merchandisingChannels, merchandisingStatus } from '@/utils/merchandisingChannels'
import { CURRENT_ACCOUNT_ID, STOREFRONT_ACCOUNT_ID } from '../paths'
import { currentChatbotLinks } from './chatbotLinks'
import { currentPlgLinks } from './plgLinks'

export interface TrialAccount {
  /** The account on screen, when someone signed up for it; else null. */
  account: ComputedRef<Account | null>
  /** The trial running in this browser, on screen or not: the way back to it from a live account. */
  running: ComputedRef<Account | null>
  /** Its web stores. */
  stores: ComputedRef<SalesChannel[]>
  /** Its setup steps, for the sidebar's Get Started pill; null once there is nothing left to do, or no plan to do it on. */
  setup: ComputedRef<{ done: number; total: number } | null>
  /** Ends the trial session and removes the account, as the target app's user menu does. Null when none is running. */
  exit: ComputedRef<(() => void) | null>
}

/** The account an address without one is about (the profile, Ask DaVinci), after a refresh: the signed-up one if it was open. */
export function accountOnArrival(): string {
  const { activeId } = useAccountsStore()
  return usePlgStore().signedUp(activeId) ? activeId : CURRENT_ACCOUNT_ID
}

const TRIAL_ACCOUNT: InjectionKey<TrialAccount> = Symbol('current-trial-account')

/** Called once, by the replica's layout, with the account in the address. */
export function provideTrialAccount(accountId: Readonly<Ref<string>>): TrialAccount {
  const accounts = useAccountsStore()
  const plg = usePlgStore()
  const salesChannels = useSalesChannelsStore()
  const onboarding = useOnboardingStore()
  const lab = useTrialLabStore()

  const account = computed(() => (plg.signedUp(accountId.value) ? accounts.accounts.find((entry) => entry.id === accountId.value) ?? null : null))
  // The target's screens (Chatbots, Service, Merchandising) read the active account. The replica's own is no
  // account of the app: there they show the demo company's, never what a trial has left or used up.
  watch(account, (now) => {
    if (now) accounts.switchTo(now.id)
    else if (plg.signedUp(accounts.activeId)) accounts.switchTo(STOREFRONT_ACCOUNT_ID)
  }, { immediate: true, flush: 'sync' })

  // A store whose Merchandising is still to be set up has no pages here: that setup is the target app's.
  const storesOf = (id: string) => merchandisingChannels(salesChannels.channels, id).filter((store) => merchandisingStatus(store) !== 'setup_required')
  const trial: TrialAccount = {
    account,
    running: computed(() => accounts.accounts.find((entry) => entry.id === lab.session?.accountId) ?? null),
    stores: computed(() => (account.value ? storesOf(account.value.id) : [])),
    setup: computed(() => (account.value && onboarding.showGuideSurfaces ? { done: onboarding.doneCount, total: onboarding.totalCount } : null)),
    exit: computed(() => (account.value && lab.session?.accountId === account.value.id ? () => lab.endSession({ removeAccount: true }) : null)),
  }
  provide(TRIAL_ACCOUNT, trial)
  providePlgLinks(currentPlgLinks((id) => storesOf(id)[0]?.id))
  provideChatbotLinks(currentChatbotLinks(accountId, plg.signedUp))
  return trial
}

export const useTrialAccount = (): TrialAccount => inject(TRIAL_ACCOUNT)!
