// The flow each template's dialog draws, left to right (docs/current-app/specs/journey-selection.md,
// "Flows"): steps on a grid of columns and half-rows, so a branch can sit between two rows as live's
// staircases do. `layoutFlow` turns a flow into the picture's coordinates; TemplateFlow.vue draws it.

export interface FlowStep {
  id: string
  name: string
  col: number
  /** In half-rows: two steps in one column are at least two apart. */
  row: number
}

export interface FlowLink {
  from: string
  to: string
  label?: string
}

export interface TemplateFlow {
  steps: FlowStep[]
  links: FlowLink[]
}

/** The Journey Builder step type a template step is drawn as (its colour and glyph). */
export function typeOf(name: string): string {
  if (/^Email \d/.test(name)) return 'Send Email'
  if (/delay$/.test(name)) return 'Delay'
  if (/^Filter \d|^Has bought\?/.test(name)) return 'Yes/No'
  if (name === 'Percent Split') return '% Split'
  return name
}

const step = (id: string, name: string, col: number, row: number): FlowStep => ({ id, name, col, row })

/** Links along a series of steps. */
const chain = (...ids: string[]): FlowLink[] => ids.slice(1).map((to, i) => ({ from: ids[i]!, to }))

/** A straight series in live's zigzag: the trigger, delays and End on the upper row, the emails on the lower. */
function zigzag(names: string[]): TemplateFlow {
  const steps = names.map((name, i) => step(String(i), name, i, typeOf(name) === 'Send Email' ? 3 : 0))
  return { steps, links: chain(...steps.map((s) => s.id)) }
}

const THREE_EMAILS = ['Email 1', '1 day delay', 'Email 2', '1 day delay', 'Email 3', 'End']

/** Percent Split into five delays, then four rounds of email, delay and filter stepping down to the right. */
function reEngagement(): TemplateFlow {
  const delays = ['5 min delay', '1 day delay', '2 day delay', '3 day delay', '4 day delay']
  const steps = [
    step('t', 'Segment Event', 0, 4),
    step('split', 'Percent Split', 1, 4),
    ...delays.map((name, i) => step(`d${i}`, name, 2, i * 2)),
  ]
  const links: FlowLink[] = [{ from: 't', to: 'split' }]
  delays.forEach((_, i) => links.push({ from: 'split', to: `d${i}`, label: '20%' }, { from: `d${i}`, to: 'e1' }))
  for (let round = 1; round <= 4; round++) {
    const col = 3 + (round - 1) * 3
    const row = 3 + round
    steps.push(step(`e${round}`, `Email ${round}`, col, row), step(`w${round}`, '3 day delay', col + 1, row), step(`f${round}`, `Filter ${round}`, col + 2, row))
    steps.push(step(`x${round}`, 'End', col + 3, row - 1))
    links.push(...chain(`e${round}`, `w${round}`, `f${round}`), { from: `f${round}`, to: `x${round}`, label: 'No' })
    links.push({ from: `f${round}`, to: round < 4 ? `e${round + 1}` : 'dnm', label: 'Yes' })
  }
  steps.push(step('dnm', 'Add to Do Not Mail', 15, 8), step('end', 'End', 16, 8))
  links.push({ from: 'dnm', to: 'end' })
  return { steps, links }
}

/** Four "Has bought?" gates stepping down to the right: Yes to the thank-you Email 5 and End, No onwards. */
function lapsedBuyer(): TemplateFlow {
  const steps = [step('t', 'Segment Event', 0, 2), step('e1', 'Email 1', 1, 2), step('w1', '3 day delay', 2, 2), step('f1', 'Has bought?', 3, 2)]
  const links = chain('t', 'e1', 'w1', 'f1')
  for (let gate = 1; gate <= 4; gate++) {
    const col = 4 + (gate - 1) * 3
    const row = 1 + gate
    steps.push(step(`y${gate}`, 'Email 5', col, row - 1), step(`z${gate}`, 'End', col + 1, row - 1))
    links.push({ from: `f${gate}`, to: `y${gate}`, label: 'Yes' }, { from: `y${gate}`, to: `z${gate}` })
    if (gate < 4) {
      steps.push(step(`e${gate + 1}`, `Email ${gate + 1}`, col, row + 1), step(`w${gate + 1}`, '3 day delay', col + 1, row + 1), step(`f${gate + 1}`, 'Has bought?', col + 2, row + 1))
      links.push({ from: `f${gate}`, to: `e${gate + 1}`, label: 'No' }, ...chain(`e${gate + 1}`, `w${gate + 1}`, `f${gate + 1}`))
    } else {
      steps.push(step('end', 'End', col, row + 1))
      links.push({ from: `f${gate}`, to: 'end', label: 'No' })
    }
  }
  return { steps, links }
}

export const FLOWS: Record<string, TemplateFlow> = {
  welcome: zigzag(['New Subscription', ...THREE_EMAILS]),
  'abandoned-cart': zigzag(['Abandoned Cart', 'Email 1', '1 day delay', 'Email 2', 'End']),
  nurture: zigzag(['Product Purchased', ...THREE_EMAILS]),
  advocacy: zigzag(['Segment Event', ...THREE_EMAILS]),
  're-engagement': reEngagement(),
  'lapsed-buyer': lapsedBuyer(),
}

// ── Layout ──────────────────────────────────────────────────────────────────
// In the picture's own units; the picture scales to its box, as live's image does.

export const TILE = 32
const HALF_ROW = 28
const PAD_X = 32
const PAD_Y = 24
const LINE = 13
/** The narrowest picture, a large dialog's width: a short flow spreads across it, as live's do. */
const MIN_WIDTH = 880
const MIN_COL = 72

export interface PlacedStep extends FlowStep {
  type: string
  x: number
  y: number
  /** The name under the tile, on two lines where the columns are close. */
  lines: string[]
}

export interface PlacedLink {
  key: string
  d: string
  label?: string
  labelX: number
  labelY: number
}

export interface FlowLayout {
  width: number
  height: number
  steps: PlacedStep[]
  links: PlacedLink[]
}

function wrap(name: string, narrow: boolean): string[] {
  if (!narrow || name.length <= 12 || !name.includes(' ')) return [name]
  const words = name.split(' ')
  const half = Math.ceil(words.length / 2)
  return [words.slice(0, half).join(' '), words.slice(half).join(' ')]
}

export function layoutFlow(flow: TemplateFlow): FlowLayout {
  const lastCol = Math.max(...flow.steps.map((s) => s.col))
  const rows = flow.steps.map((s) => s.row)
  const minRow = Math.min(...rows)
  const colStep = Math.max(MIN_COL, (MIN_WIDTH - 2 * PAD_X - TILE) / Math.max(1, lastCol))
  const steps: PlacedStep[] = flow.steps.map((s) => ({
    ...s,
    type: typeOf(s.name),
    x: PAD_X + s.col * colStep,
    y: PAD_Y + (s.row - minRow) * HALF_ROW,
    lines: wrap(s.name, colStep < 100),
  }))
  const lineCount = Math.max(...steps.map((s) => s.lines.length))
  const byId = new Map(steps.map((s) => [s.id, s]))
  const links = flow.links.flatMap((link): PlacedLink[] => {
    const a = byId.get(link.from)
    const b = byId.get(link.to)
    if (!a || !b) return []
    const ax = a.x + TILE
    const ay = a.y + TILE / 2
    const by = b.y + TILE / 2
    const mid = ax + (b.x - ax) / 2
    const d = ay === by ? `M ${ax} ${ay} H ${b.x}` : `M ${ax} ${ay} H ${mid} V ${by} H ${b.x}`
    // A branch's label ends just before the turn, on its own row, as live's do.
    return [{ key: `${link.from}-${link.to}`, d, label: link.label, labelX: mid - 2, labelY: by - 3 }]
  })
  return {
    width: 2 * PAD_X + lastCol * colStep + TILE,
    height: 2 * PAD_Y + (Math.max(...rows) - minRow) * HALF_ROW + TILE + LINE * (lineCount + 0.5),
    steps,
    links,
  }
}

/** The steps in order, for the picture's accessible name. */
export const flowSummary = (flow: TemplateFlow) => flow.steps.map((s) => s.name).join(', ')
