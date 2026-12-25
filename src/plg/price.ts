/** What a plan or an add-on costs per billing cycle. In USD, like every price here (src/plg/currency.ts shows them). */
import type { BillingCycle, PlanDef } from '../stores/usePlg.ts'

/** Off the monthly price when a year is paid at once, for a plan that does not state its own yearly price. */
export const ANNUAL_DISCOUNT = 0.2

/** What a plan costs a month on a cycle: the figure on its card. */
export const monthlyOn = (def: PlanDef, cycle: BillingCycle): number =>
  cycle === 'annual' ? (def.annualMonthly ?? def.monthly * (1 - ANNUAL_DISCOUNT)) : def.monthly

/** What one invoice for a plan comes to. */
export const planPrice = (def: PlanDef, cycle: BillingCycle): number =>
  cycle === 'annual' ? Math.round(monthlyOn(def, cycle) * 12) : def.monthly

export const addOnPrice = (monthly: number, cycle: BillingCycle): number =>
  cycle === 'annual' ? Math.round(monthly * 12 * (1 - ANNUAL_DISCOUNT)) : monthly
