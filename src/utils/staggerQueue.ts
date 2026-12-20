// A queue that runs its jobs a slice at a time, the nearest first, so a burst of them (every card
// of a dashboard taking a new date range) never holds the page for longer than one job takes.
// Between slices the browser gets a turn: it paints what has changed and answers the mouse.
//
// Pure: no imports, so node:test can load it (tests/dashboards/). What "now", "the job's effects are
// in" and "give the browser a turn" mean is the caller's (src/composables/useStaggeredValue.ts).

export interface StaggerJob {
  /** Lower runs sooner: how far the job's element is from the window (0 when it is in it). */
  distance: number
  run: () => void
}

export interface StaggerClock {
  /** Milliseconds, from any fixed point. */
  now: () => number
  /** Resolves once the job's effects are in (the card has re-rendered), so its time is counted. */
  settle: () => Promise<void>
  /** Gives the browser a turn. */
  pause: () => Promise<void>
}

/** A slice ends after the job that takes it past this; a job is never cut short. */
export const STAGGER_SLICE_MS = 24

export function createStaggerQueue(clock: StaggerClock, sliceMs = STAGGER_SLICE_MS) {
  const pending = new Set<StaggerJob>()
  let draining: Promise<void> | null = null

  async function drain(): Promise<void> {
    // What queued the jobs is drawn first (the date menu closes, the new range shows).
    await clock.pause()
    while (pending.size) {
      const started = clock.now()
      // Jobs as near as each other keep the order they were added in.
      for (const job of [...pending].sort((a, b) => a.distance - b.distance)) {
        if (!pending.delete(job)) continue
        job.run()
        await clock.settle()
        if (clock.now() - started >= sliceMs) break
      }
      if (pending.size) await clock.pause()
    }
    draining = null
  }

  return {
    /** Queues the job (once, however often it is added) and resolves when the queue is empty. */
    add(job: StaggerJob): Promise<void> {
      pending.add(job)
      draining ??= drain()
      return draining
    },
    /** Takes a job that has not run yet out of the queue. */
    cancel(job: StaggerJob): void {
      pending.delete(job)
    },
  }
}
