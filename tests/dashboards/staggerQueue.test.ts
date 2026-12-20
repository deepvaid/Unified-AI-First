import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStaggerQueue } from '../../src/utils/staggerQueue.ts'
import type { StaggerJob } from '../../src/utils/staggerQueue.ts'

/** A clock the test moves: each job says how long it took, and every pause is counted. */
function harness(sliceMs = 24) {
  const state = { time: 0, pauses: 0, ran: [] as string[] }
  const queue = createStaggerQueue({
    now: () => state.time,
    settle: async () => {},
    pause: async () => { state.pauses += 1 },
  }, sliceMs)
  const job = (name: string, distance: number, takes = 0, also?: () => void): StaggerJob => ({
    distance,
    run: () => {
      state.ran.push(name)
      state.time += takes
      also?.()
    },
  })
  return { state, queue, job }
}

test('the nearest job runs first, and jobs as near as each other in the order they were added', async () => {
  const { state, queue, job } = harness()
  queue.add(job('below the fold', 400))
  queue.add(job('first on screen', 0))
  queue.add(job('far below', 2000))
  await queue.add(job('second on screen', 0))
  assert.deepEqual(state.ran, ['first on screen', 'second on screen', 'below the fold', 'far below'])
})

test('nothing runs before the browser has had a turn', async () => {
  const { state, queue, job } = harness()
  const done = queue.add(job('card', 0))
  assert.deepEqual(state.ran, [], 'what queued it is drawn first')
  await done
  assert.deepEqual([state.ran, state.pauses], [['card'], 1])
})

test('a slice ends after the job that takes it past its time, and the browser gets a turn', async () => {
  const { state, queue, job } = harness(24)
  // Six light cards of 10 ms: three to a slice (10, 20, 30). Then a chart that fills one alone.
  for (let i = 1; i <= 6; i += 1) queue.add(job(`kpi ${i}`, 0, 10))
  await queue.add(job('chart', 0, 90))
  assert.equal(state.ran.length, 7)
  // One pause before the first slice, then one between each pair of the three slices.
  assert.equal(state.pauses, 3)
})

test('a job added twice runs once, a cancelled one not at all, and one added on the way still runs', async () => {
  const { state, queue, job } = harness()
  const twice = job('twice', 0)
  const cancelled = job('cancelled', 0)
  const late = job('late', 0)
  queue.add(twice)
  queue.add(twice)
  queue.add(cancelled)
  queue.cancel(cancelled)
  // Queued by another job as it runs, when the list for the slice is already made.
  await queue.add(job('adds another', 0, 0, () => { queue.add(late) }))
  assert.deepEqual(state.ran, ['twice', 'adds another', 'late'])

  // The queue starts again after it has emptied.
  await queue.add(job('next change', 0))
  assert.equal(state.ran.at(-1), 'next change')
})
