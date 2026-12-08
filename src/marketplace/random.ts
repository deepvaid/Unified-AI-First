// Repeatable numbers for the marketplace sample data: the same channel shows the same
// listings, ids and activity on every load. Pure: no imports, so node:test can load it.

/** A number from a string, the same on every load (FNV-1a). */
export function hashOf(text: string): number {
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** A repeatable sequence of numbers from 0 up to (not including) 1 (mulberry32). */
export function sequence(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** `count` digits drawn from `next`. */
export function digits(next: () => number, count: number): string {
  let out = ''
  for (let i = 0; i < count; i++) out += Math.floor(next() * 10)
  return out
}

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'

/** `count` capital letters and digits drawn from `next` (no I or O, which read as 1 and 0). */
export function code(next: () => number, count: number): string {
  let out = ''
  for (let i = 0; i < count; i++) out += ALPHANUMERIC[Math.floor(next() * ALPHANUMERIC.length)]
  return out
}
