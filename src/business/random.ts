// A small repeatable random source for sample data: the same seed gives the same numbers on every
// load, so a page reads the same after a refresh. (The generator useContacts has always used.)

/** Returns a function that yields the next number in [0, 1) for this seed. */
export function seeded(seed: number): () => number {
  let state = (Math.abs(Math.floor(seed)) % 2147483646) + 1
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

/** One item of `list`, chosen by `next`. */
export function pick<T>(list: readonly T[], next: () => number): T {
  return list[Math.floor(next() * list.length)] as T
}
