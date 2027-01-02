// Two places at a moment when the day there is not the day in UTC. The tests run in UTC on GitHub, where a day taken
// from a UTC string is always right, so a test of a day has to stand somewhere else.
import type { TestContext } from 'node:test'

export const PLACES = [
  { place: 'India at 2 a.m.', zone: 'Asia/Kolkata', at: '2027-01-01T20:30:00.000Z', today: '2027-01-02' },
  { place: 'New York at 8 p.m.', zone: 'America/New_York', at: '2027-01-02T01:00:00.000Z', today: '2027-01-01' },
] as const

const home = process.env.TZ

/** Puts a test in that place, with the clock stopped there, until the test ends. */
export function beIn(t: TestContext, { zone, at }: { zone: string; at: string }): void {
  process.env.TZ = zone
  t.mock.timers.reset()
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(at) })
  t.after(() => {
    if (home === undefined) delete process.env.TZ
    else process.env.TZ = home
  })
}
