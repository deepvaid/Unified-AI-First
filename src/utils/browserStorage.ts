/**
 * The browser's storage, for a preference the app can do without. A browser can block storage
 * (cookies off, a locked-down profile) or run out of room, and then merely touching
 * `localStorage` throws: read at startup, that left every page blank.
 */
type Kind = 'localStorage' | 'sessionStorage'

/** What is kept under `key`; null when nothing is, or when storage can't be read. */
export function readStored(key: string, kind: Kind = 'localStorage'): string | null {
  try {
    return globalThis[kind].getItem(key)
  } catch {
    return null
  }
}

/** Keeps `value` under `key`, or removes it when null. False when the browser refused. */
export function writeStored(key: string, value: string | null, kind: Kind = 'localStorage'): boolean {
  try {
    if (value === null) globalThis[kind].removeItem(key)
    else globalThis[kind].setItem(key, value)
    return true
  } catch {
    return false
  }
}
