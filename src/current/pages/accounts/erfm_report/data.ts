// Sample figures for the eRFM Report (docs/current-app/specs/erfm-report.md): fictional counts of
// contacts per RFM group and engagement level on the two dates, and what the grid prints from them.
// Never a live figure. Pure TS: no Vue.

/** The five RFM groups, in live order: their default names (the Groups drawer can rename them). */
export const DEFAULT_GROUPS = ['Champions', 'Loyal', 'Recent', 'Need Attention', 'Inactive'] as const

/** The engagement levels, in live column order. */
export const ENGAGEMENT = ['Most Engaged', 'Highly Engaged', 'Engaged', 'Lightly Engaged', 'Not Engaged'] as const

/** The Create Segment panel's engagement choices: the levels and Total. */
export const ENGAGEMENT_OPTIONS = [...ENGAGEMENT, 'Total']

/** The distribution card's select. */
export const DISTRIBUTION_MODES = ['Contacts', 'Added or Dropped', 'Percentage Change']

/** Contacts per group (rows) and engagement level (columns) on the comparison date… */
const COMPARISON = [
  [42, 18, 9, 4, 12],
  [27, 31, 14, 6, 19],
  [15, 22, 38, 17, 204],
  [3, 5, 11, 26, 158],
  [1, 0, 2, 9, 61],
]
/** …and on the base date. */
const BASE = [
  [35, 18, 12, 0, 8],
  [30, 24, 14, 3, 19],
  [10, 22, 29, 20, 131],
  [4, 5, 0, 18, 162],
  [2, 1, 2, 4, 97],
]

export type ColumnKey = 'most' | 'highly' | 'engaged' | 'lightly' | 'not' | 'total'
export const COLUMN_KEYS: ColumnKey[] = ['most', 'highly', 'engaged', 'lightly', 'not', 'total']

export interface GridCell {
  count: number
  /** "(+100%)", "(-68%)", "(0.0%)": the change since the base date, as live prints it. */
  change: string
  direction: 'up' | 'down' | 'none'
  /** Green or red, as live colours it: by whether the change is good for that column, not by its direction. */
  tone: 'success' | 'error' | 'none'
}

export interface GridRow {
  id: string
  /** Row index into the groups; null on the Total row. */
  group: number | null
  cells: Record<ColumnKey, GridCell>
}

/** A rise in the two least engaged columns is bad news; in the others (and the Total) it is good. */
const RISE_IS_BAD: ColumnKey[] = ['lightly', 'not']

function cell(count: number, base: number, column: ColumnKey): GridCell {
  const percent = base === 0 ? (count > 0 ? 100 : 0) : ((count - base) / base) * 100
  if (percent === 0) return { count, change: '(0.0%)', direction: 'none', tone: 'none' }
  const up = percent > 0
  const good = RISE_IS_BAD.includes(column) ? !up : up
  return {
    count,
    change: `(${up ? '+' : '-'}${Math.round(Math.abs(percent))}%)`,
    direction: up ? 'up' : 'down',
    tone: good ? 'success' : 'error',
  }
}

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0)
const column = (grid: number[][], c: number) => grid.map((row) => row[c] ?? 0)

function rowCells(comparison: number[], base: number[]): Record<ColumnKey, GridCell> {
  const cells = {} as Record<ColumnKey, GridCell>
  COLUMN_KEYS.forEach((key, c) => {
    cells[key] = key === 'total' ? cell(sum(comparison), sum(base), key) : cell(comparison[c] ?? 0, base[c] ?? 0, key)
  })
  return cells
}

/** The grid's six rows: one per group, then Total. */
export const gridRows: GridRow[] = [
  ...COMPARISON.map((row, r) => ({ id: `group-${r}`, group: r, cells: rowCells(row, BASE[r] ?? []) })),
  {
    id: 'total',
    group: null,
    cells: rowCells(
      ENGAGEMENT.map((_, c) => sum(column(COMPARISON, c))),
      ENGAGEMENT.map((_, c) => sum(column(BASE, c))),
    ),
  },
]
