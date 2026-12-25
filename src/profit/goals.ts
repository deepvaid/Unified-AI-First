import { ANNUAL_REVENUE } from '../business/profile.ts'

export type GoalPeriod = 'year' | 'quarter' | 'month'
export interface GoalTargets { revenue: number; contribution: number }
export const DEFAULT_GOALS: GoalTargets = { revenue: ANNUAL_REVENUE, contribution: ANNUAL_REVENUE / 4 }
/** An account of someone's own has none until they set them. */
export const NO_GOALS: GoalTargets = { revenue: 0, contribution: 0 }

export function validGoals(value: unknown): value is GoalTargets {
  if (!value || typeof value !== 'object') return false
  const { revenue, contribution } = value as GoalTargets
  return [revenue, contribution].every(n => Number.isSafeInteger(n) && n > 0 && n < 1e12) && contribution <= revenue
}

export function readGoals(storage: Pick<Storage, 'getItem'> | undefined, key: string, start = DEFAULT_GOALS): GoalTargets {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(key) ?? 'null')
    if (validGoals(parsed)) return parsed
  } catch { /* Storage is optional in the prototype. */ }
  return { ...start }
}

/** The period the goals were last shown for: the year until another is chosen. */
export function readGoalPeriod(storage: Pick<Storage, 'getItem'> | undefined, key: string): GoalPeriod {
  try {
    const kept = storage?.getItem(key)
    if (kept === 'year' || kept === 'quarter' || kept === 'month') return kept
  } catch { /* Storage is optional in the prototype. */ }
  return 'year'
}

// Calendar arithmetic avoids a lost or extra day when clocks change.
const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000

export function goalWindow(today: Date, period: GoalPeriod) {
  const year = today.getFullYear()
  const months = period === 'year' ? 12 : period === 'quarter' ? 3 : 1
  const first = Math.floor(today.getMonth() / months) * months
  const start = new Date(year, first, 1)
  const end = new Date(year, first + months, 1)
  const elapsed = day(today) - day(start) + 1
  const days = day(end) - day(start)
  const yearDays = day(new Date(year + 1, 0, 1)) - day(new Date(year, 0, 1))
  const label = period === 'year' ? String(year) : period === 'quarter' ? `Q${first / 3 + 1} ${year}`
    : start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const daysInMonth = new Date(year, today.getMonth() + 1, 0).getDate()
  const operatingMonths = today.getMonth() - first + today.getDate() / daysInMonth
  return { days, elapsed, yearDays, label, start, operatingMonths }
}

export function progressFor(actual: number, annual: number, window: ReturnType<typeof goalWindow>) {
  const { elapsed, days, yearDays } = window
  const target = Math.max(1, Math.round(annual * days / yearDays))
  const expected = target * elapsed / days
  const forecast = Math.round(actual * days / elapsed)
  const remaining = Math.max(0, target - actual)
  const needed = elapsed < days ? Math.ceil(remaining / (days - elapsed)) : null
  const percent = actual / target * 100
  const status = actual >= target ? 'Reached' : elapsed === days ? 'Missed'
    : actual < expected * 0.98 ? 'Behind' : actual > expected * 1.02 ? 'Ahead' : 'On track'
  return { actual, target, expected, forecast, remaining, needed, percent, status }
}
