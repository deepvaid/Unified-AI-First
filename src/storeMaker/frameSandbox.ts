// Inside the store's frame nothing is kept: the draft is laid over the store there, and an order
// tried there is nobody's order. What the browser holds is read, and what the frame would write
// stays in the frame. A change made outside (the conversation, another tab) is always the truth:
// it takes the place of what the frame had of it.
//
// Imported first by src/main.ts, before anything reads the browser's storage.

import { inStoreFrame } from './frame.ts'

type Kept = Pick<Storage, 'getItem' | 'key' | 'length'>

/** The browser's storage as the frame sees it. `forget(key)`: what is kept outside is right again. */
export function sandboxed(real: Kept): Storage & { forget: (key: string | null) => void } {
  const own = new Map<string, string | null>()
  const keys = (): string[] => {
    const outside = Array.from({ length: real.length }, (_, index) => real.key(index)!).filter((key) => !own.has(key))
    return [...outside, ...[...own].filter(([, value]) => value !== null).map(([key]) => key)]
  }
  return {
    get length() { return keys().length },
    key: (index) => keys()[index] ?? null,
    getItem: (key) => (own.has(key) ? own.get(key)! : real.getItem(key)),
    setItem: (key, value) => { own.set(key, String(value)) },
    removeItem: (key) => { own.set(key, null) },
    clear: () => { for (const key of keys()) own.set(key, null) },
    forget: (key) => { if (key === null) own.clear(); else own.delete(key) },
  }
}

if (inStoreFrame()) {
  try {
    const sandbox = sandboxed(window.localStorage)
    // First of all listeners, so the stores that follow another tab read what it wrote.
    window.addEventListener('storage', (event) => sandbox.forget(event.key))
    Object.defineProperty(window, 'localStorage', { value: sandbox, configurable: true })
  } catch {
    /* The browser keeps nothing at all: there is nothing to guard. */
  }
}
