// Whether the visitor has chosen how to start in this tab: talk to Da Vinci, or open Maropost. The
// first screen of the shared link asks once per tab, so a link opened again (a forwarded one, a
// personal `?name=` one) always offers both ways in, and a reload does not ask again. A browser that
// blocks storage remembers it for the page only.

export const START_CHOSEN_KEY = 'mp_demo_start_chosen'

type TabStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

let chosenInMemory = false

function tabStorage(): TabStorage | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage
  } catch {
    return undefined
  }
}

export function startChosen(storage: TabStorage | undefined = tabStorage()): boolean {
  if (chosenInMemory) return true
  try {
    return storage?.getItem(START_CHOSEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markStartChosen(storage: TabStorage | undefined = tabStorage()): void {
  chosenInMemory = true
  try {
    storage?.setItem(START_CHOSEN_KEY, '1')
  } catch {
    // Kept in memory above.
  }
}

/** Forgets the choice, so the first screen asks again (a new tab does this by itself). */
export function forgetStartChoice(storage: TabStorage | undefined = tabStorage()): void {
  chosenInMemory = false
  try {
    storage?.removeItem(START_CHOSEN_KEY)
  } catch {
    // Nothing was kept.
  }
}
