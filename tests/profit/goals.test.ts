import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_GOALS, goalWindow, progressFor, readGoalPeriod, readGoals, validGoals } from '../../src/profit/goals.ts'

test('annual pacing uses calendar days and includes leap day', () => {
  const today = new Date(2028, 1, 29)
  const year = goalWindow(today, 'year')
  assert.deepEqual([year.elapsed, year.days, year.yearDays], [60, 366, 366])
  assert.equal(goalWindow(today, 'quarter').days, 91)
  assert.equal(goalWindow(today, 'month').days, 29)
  const pace = progressFor(6000, 36600, year)
  assert.equal(pace.forecast, 36600)
  assert.equal(pace.needed, 100)
  assert.equal(pace.status, 'On track')
  assert.equal(progressFor(3200, 36600, goalWindow(today, 'month')).status, 'Reached')
})

test('negative profit, exceeded goals and closed periods have meaningful results', () => {
  const year = goalWindow(new Date(2026, 11, 31), 'year')
  const loss = progressFor(-150, 1000, year)
  assert.equal(loss.needed, null)
  assert.equal(loss.remaining, 1150)
  assert.equal(loss.status, 'Missed')
  const reached = progressFor(1200, 1000, year)
  assert.equal(reached.percent, 120)
  assert.equal(reached.remaining, 0)
  assert.equal(reached.status, 'Reached')
})

test('targets reject invalid inputs and tolerate unavailable or corrupt storage', () => {
  for (const revenue of [0, -1, 1.5, Infinity, NaN, 10 ** 12, '45']) {
    assert.equal(validGoals({ revenue, contribution: 1 }), false)
  }
  assert.equal(validGoals({ revenue: 1, contribution: 2 }), false)
  assert.deepEqual(readGoals({ getItem: () => '{' }, 'test'), DEFAULT_GOALS)
  assert.deepEqual(readGoals(undefined, 'test'), DEFAULT_GOALS)
  assert.deepEqual(readGoals({ getItem: () => { throw Error() } }, 'test'), DEFAULT_GOALS)
})

test('the period on screen is read back, and anything else is the year', () => {
  for (const period of ['year', 'quarter', 'month']) assert.equal(readGoalPeriod({ getItem: () => period }, 'test'), period)
  assert.equal(readGoalPeriod({ getItem: () => 'week' }, 'test'), 'year')
  assert.equal(readGoalPeriod({ getItem: () => null }, 'test'), 'year')
  assert.equal(readGoalPeriod(undefined, 'test'), 'year')
  assert.equal(readGoalPeriod({ getItem: () => { throw Error() } }, 'test'), 'year')
})
