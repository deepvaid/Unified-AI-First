// Where a dashboard's cards go on its twelve columns when one is dropped, or moved from its menu.
// Pure, so node:test runs it (tests/dashboards/). Positions are the grid library's: columns and rows.

export interface Placed {
  i: string
  x: number
  y: number
  w: number
  h: number
}

export const GRID_COLUMNS = 12

const overlap = (a: Placed, b: Placed): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/** Row by row, left to right: the order the cards are read in, and the one the narrow list shows. */
export const readingOrder = <T extends Pick<Placed, 'x' | 'y'>>(cards: readonly T[]): T[] => [...cards].sort((a, b) => a.y - b.y || a.x - b.x)

/** Each card as high as it goes in its columns; two that overlap end one under the other. */
function floatUp(cards: readonly Placed[]): Placed[] {
  const placed: Placed[] = []
  for (const card of readingOrder(cards)) {
    const next = { ...card }
    const free = () => !placed.some((other) => overlap(next, other))
    while (next.y > 0 && free()) next.y -= 1
    while (!free()) next.y += 1
    placed.push(next)
  }
  return placed
}

/**
 * Each card as far left as it can go: the grid library only closes gaps upwards, so a card moved out
 * of a row leaves a hole beside its old neighbours. In reading order, so earlier rows settle first.
 */
export function compactLeft<T extends Placed>(cards: readonly T[]): T[] {
  const compacted = cards.map((card) => ({ ...card }))
  for (const card of readingOrder(compacted)) {
    while (card.x > 0 && !compacted.some((other) => other !== card && overlap({ ...card, x: card.x - 1 }, other))) card.x -= 1
  }
  return compacted
}

/** No gaps above or to the left of any card. Moving left can free the space above, so it goes round until nothing moves. */
export function settle(cards: readonly Placed[]): Placed[] {
  const up = floatUp(cards)
  const next = compactLeft(up)
  return next.some((card, index) => card.x !== up[index]!.x) ? settle(next) : next
}

/** Two cards of one size in each other's places. */
const swapped = (cards: readonly Placed[], a: Placed, b: Placed): Placed[] =>
  settle(cards.map((card) => (card === a ? { ...a, x: b.x, y: b.y } : card === b ? { ...b, x: a.x, y: a.y } : card)))

/** A card put in at a place. It pushes down the cards it covers the top of; lower than that, it goes in under them. */
function putIn(cards: readonly Placed[], card: Placed, x: number, y: number): Placed[] {
  const held = { ...card, x, y }
  return settle(cards.map((other) => {
    if (other === card) return held
    return overlap(held, other) && y - other.y <= other.h / 4 ? { ...other, y: y + card.h } : other
  }))
}

const sameSize = (a: Placed, b: Placed) => a.w === b.w && a.h === b.h

/**
 * The cards with one of them held over column `x`, row `y`. With its middle over a card of its own size
 * the two change places, so nobody else moves; anywhere else it goes in there and what was there makes room.
 */
export function dropCard(cards: readonly Placed[], id: string, x: number, y: number): Placed[] {
  const card = cards.find((entry) => entry.i === id)
  if (!card) return [...cards]
  const [middleX, middleY] = [x + card.w / 2, y + card.h / 2]
  // Its own old place is one of its size too: not moved far enough, it goes back.
  const twin = cards.find((entry) => sameSize(entry, card)
    && middleX >= entry.x && middleX < entry.x + entry.w && middleY >= entry.y && middleY < entry.y + entry.h)
  return twin ? swapped(cards, card, twin) : putIn(cards, card, x, y)
}

/**
 * The cards with one of them moved earlier or later in reading order, or null when it is already first or
 * last. By one place wherever the sizes allow; past a wide card it can be more, and the least is taken.
 */
export function moveCard(cards: readonly Placed[], id: string, by: -1 | 1): Placed[] | null {
  const order = readingOrder(cards)
  const from = order.findIndex((entry) => entry.i === id)
  if (from < 0) return null
  const moved = (next: Placed[]) => (readingOrder(next).findIndex((entry) => entry.i === id) - from) * by
  let best: Placed[] | null = null
  for (let to = from + by; to >= 0 && to < order.length; to += by) {
    const [earlier, later] = by < 0 ? [order[to]!, order[from]!] : [order[from]!, order[to]!]
    const ways = sameSize(earlier, later)
      ? [swapped(cards, earlier, later)]
      // The later one in the earlier one's place, or the earlier one under the later one.
      : [putIn(cards, later, Math.min(earlier.x, GRID_COLUMNS - later.w), earlier.y), putIn(cards, earlier, Math.min(later.x, GRID_COLUMNS - earlier.w), later.y + later.h)]
    for (const next of ways) if (moved(next) > 0 && (!best || moved(next) < moved(best))) best = next
    if (best && moved(best) === 1) break
  }
  return best
}
