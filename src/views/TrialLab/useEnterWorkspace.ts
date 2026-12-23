import { useRouter } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useDemoStores } from '@/stores/useDemoStores'
import { useOnboardingStore, type SetupGoal } from '@/stores/useOnboarding'
import { usePlgStore } from '@/stores/usePlg'
import { useUserProfile } from '@/stores/useUserProfile'
import { useTrialLabStore } from '@/stores/useTrialLab'
import type { TrialGoal, TrialVariant } from '@/stores/trialLabData'

/**
 * The bridge from the lab into the real app. Creates a genuine trial account
 * with the same handoff the PLG signup uses (SignupView.enterMaropost), then
 * lands on Get started with the real AppBar and sidebar.
 *
 * Order matters: `useOnboarding` seeds "lived-in" statuses for any unknown
 * account the moment it becomes active, so `reset()` must run AFTER `switchTo`.
 * Idempotent — a run that already entered just switches back to its account.
 */
const GOAL_MAP: Record<TrialGoal, SetupGoal> = { marketing: 'marketing', commerce: 'store', service: 'service' }

export function useEnterWorkspace() {
  const router = useRouter()
  const store = useTrialLabStore()
  const accounts = useAccountsStore()
  const plg = usePlgStore()
  const onboarding = useOnboardingStore()
  const profile = useUserProfile()

  /**
   * `landing: 'get-started'` (real journey) creates the account without a goal —
   * the in-app welcome dialog and Get started take it from there. `'lab'` (the
   * comparison lab) carries the goal chosen in the lab across, as before.
   */
  async function enterWorkspace(variant: TrialVariant, options: { landing?: 'lab' | 'get-started' } = {}): Promise<boolean> {
    const run = store.run(variant)
    if (!run?.account.verifiedAt) return false
    const fromLab = (options.landing ?? 'lab') === 'lab'

    // Another tab may have made the account already: the email's link opens in one of its own.
    plg.catchUp()
    let id = run.accountId
    if (!id || !accounts.accounts.some(a => a.id === id)) {
      id = plg.createTrialAccount({
        firstName: '',
        lastName: '',
        email: run.account.email ?? '',
        companyName: store.workspaceLabel(store.activeWorkspace(variant)),
        ownerName: run.account.personName,
      })
      accounts.switchTo(id)
      onboarding.reset()
      const company = store.activeWorkspace(variant)?.name ?? ''
      useDemoStores().createTrialStore(id, company)
      // The live form asks for the company, so the welcome dialog has nothing left to ask.
      const owner = accounts.activeAccount.owner
      if (store.config(variant).signupForm === 'live' && owner) accounts.updateAccount(id, { owner: { ...owner, welcomedAt: new Date().toISOString() } })
      if (fromLab && run.goal) onboarding.setGoal(GOAL_MAP[run.goal])
    } else {
      accounts.switchTo(id)
    }

    // Da Vinci greets by first name. The live form asks for none, so the name this browser already has stays.
    if (run.account.personName) profile.setName(run.account.personName)
    else if (store.config(variant).signupForm !== 'live') profile.clearName()
    store.linkAccount(variant, id)
    store.recordEvent(variant, 'workspace_entered', { variant })
    // The replica names a route by its address (src/current/routes.ts).
    await router.push({ name: run.opensIn === 'current' ? 'cur:accounts/:accountId/onboarding' : 'GetStarted', params: { accountId: id } })
    return true
  }

  return { enterWorkspace }
}
