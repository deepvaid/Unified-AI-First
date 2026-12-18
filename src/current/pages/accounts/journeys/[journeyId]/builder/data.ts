// The Journey Builder's palette, step types, step settings and sample graph, in live's order
// (docs/current-app/specs/journey-builder.md). Nothing here saves: the page keeps the graph in memory.
import { CATALOGUE } from '@/business/catalogue'
import { listRows } from '../../../lists/data'
import { segmentRows } from '../../../segments/data'
import type { JourneyRow } from '../../data'

// ── Palette ─────────────────────────────────────────────────────────────────

// `tone` names the tag colour a group is drawn in; live paints sky, green, indigo, pink and red.
export type PaletteTone = 'sky' | 'green' | 'blue' | 'violet' | 'red'

export interface PaletteGroup {
  title: string
  tone: PaletteTone
  items: string[]
}

export const PALETTE: PaletteGroup[] = [
  {
    title: 'Triggers',
    tone: 'sky',
    items: [
      'New Subscription', 'Campaign Opened', 'Link Clicked', 'Product Purchased', 'Total Revenue',
      'Form Event', 'Api Event', 'Segment Event', 'Contact Field Updated', 'Table Field Updated',
      'Subscription Changed', 'Tag Event', 'Web Page Event', 'Abandoned Cart',
    ],
  },
  {
    title: 'Actions',
    tone: 'green',
    items: [
      'Send Email', 'Send Sms', 'HTTP Post', 'Trigger Journey', 'Send to Facebook', 'End Journey',
      'Change Contact Field', 'Change Table Field', 'Change Subscription', 'Change Tags', 'Add to Do Not Mail',
    ],
  },
  { title: 'Filters', tone: 'blue', items: ['Yes/No', 'Case', '% Split', 'A/B Split'] },
  { title: 'Delay', tone: 'violet', items: ['Delay', 'Delay Until?'] },
  { title: 'End', tone: 'red', items: ['End'] },
]

// ── Step types ──────────────────────────────────────────────────────────────

// The glyph on a step's tile (live: a white icon on the group's colour). Live's own glyphs were seen
// only for Abandoned Cart (a cart), Send Email (an envelope) and End (a power symbol).
const ICONS: Record<string, string> = {
  'New Subscription': 'user-plus', 'Campaign Opened': 'mail-open', 'Link Clicked': 'mouse-pointer-click',
  'Product Purchased': 'shopping-bag', 'Total Revenue': 'dollar-sign', 'Form Event': 'clipboard-list',
  'Api Event': 'code', 'Segment Event': 'users', 'Contact Field Updated': 'user-pen', 'Table Field Updated': 'table',
  'Subscription Changed': 'refresh-cw', 'Tag Event': 'tag', 'Web Page Event': 'globe', 'Abandoned Cart': 'shopping-cart',
  'Send Email': 'mail', 'Send Sms': 'message-square', 'HTTP Post': 'send', 'Trigger Journey': 'workflow',
  'Send to Facebook': 'share-2', 'End Journey': 'circle-stop', 'Change Contact Field': 'user-cog',
  'Change Table Field': 'table-2', 'Change Subscription': 'list-checks', 'Change Tags': 'tags',
  'Add to Do Not Mail': 'mail-x', 'Yes/No': 'split', Case: 'list-tree', '% Split': 'percent', 'A/B Split': 'git-branch',
  Delay: 'clock', 'Delay Until?': 'calendar-clock', End: 'power',
}

export interface StepType {
  label: string
  group: string
  tone: PaletteTone
  icon: string
}

const STEP_TYPES = new Map<string, StepType>(
  PALETTE.flatMap((group) =>
    group.items.map((label): [string, StepType] => [label, { label, group: group.title, tone: group.tone, icon: ICONS[label] ?? 'circle' }]),
  ),
)

/** A palette item's type; every step on the canvas comes from the palette. */
export const stepType = (type: string): StepType => STEP_TYPES.get(type)!
export const isStepType = (type: string) => STEP_TYPES.has(type)

// ── The graph ───────────────────────────────────────────────────────────────

export type StepValue = string | number | boolean | string[]
export type StepValues = Record<string, StepValue>

export interface JourneyStep {
  id: number
  type: string
  /** The label under the tile: the type's name, or "Email N" for a Send Email step. */
  name: string
  /** Top-left corner of the tile, in canvas pixels. */
  x: number
  y: number
  values: StepValues
}

export interface JourneyConnection {
  from: number
  to: number
  label?: string
}

export interface JourneyGraph {
  steps: JourneyStep[]
  connections: JourneyConnection[]
}

/** A tile's side in canvas pixels: the tile is drawn at --mp-space-64. */
export const TILE = 64

// ── Sample values (fictional) ───────────────────────────────────────────────

/** The web stores an Abandoned Cart trigger can listen to: the shops the sample journeys were made for. */
export const WEB_STORES: string[] = ['storefront', 'Point of Sale', 'Default']
export const CONTENTS: string[] = WEB_STORES.map((store) => `Email Content for abandoned_cart - ${store}`)
export const LANGUAGES: string[] = ['English']
/** The account's lists, for the Send Test Email box and the list selects. */
export const LISTS: string[] = listRows.map((list) => list.name)
export const NONE: string[] = []

const SEGMENTS: string[] = segmentRows.map((segment) => segment.name)
const PRODUCTS: string[] = CATALOGUE.map((product) => product.name)
const CONTACT_FIELDS: string[] = ['First Name', 'Last Name', 'Email', 'Phone']
const DAYS: string[] = ['Everyday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const HOURS: string[] = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))

const shopOf = (journey: JourneyRow) => journey.name.split('shop: ')[1] ?? WEB_STORES[0]!

/** A Send Email step's settings, blank as a new step from the palette has them. */
const BLANK_EMAIL: StepValues = {
  name: '', subject: '', preheader: '', fromName: '', fromEmail: '', replyTo: '', brand: '', content: '',
  previewLink: false, address: '', language: 'English',
}

/** Live's three steps on one row for a journey with items; an empty canvas for a draft. */
export function sampleGraph(journey: JourneyRow): JourneyGraph {
  if (journey.items === 0) return { steps: [], connections: [] }
  const shop = shopOf(journey)
  return {
    steps: [
      { id: 1, type: 'Abandoned Cart', name: 'Abandoned Cart', x: 96, y: 208, values: { store: shop } },
      {
        id: 2, type: 'Send Email', name: 'Email 1', x: 396, y: 208,
        values: {
          ...BLANK_EMAIL, name: journey.name, subject: 'Your cart is waiting for you', fromName: 'shop@example.com',
          fromEmail: 'shop@example.com', replyTo: 'shop@example.com', content: `Email Content for abandoned_cart - ${shop}`, address: '-',
        },
      },
      { id: 3, type: 'End', name: 'End', x: 546, y: 208, values: {} },
    ],
    connections: [{ from: 1, to: 2 }, { from: 2, to: 3 }],
  }
}

// ── Settings of the steps not seen live ─────────────────────────────────────
// From the spec's "Steps not seen live" table: the fields only, and an intro only where the record
// has it whole. A step with tabs shows its fields under the first tab.

export type SettingsField =
  | { kind: 'select'; key: string; label: string; items: string[]; value?: string; multiple?: boolean }
  | { kind: 'number'; key: string; label: string; value: number }
  | { kind: 'text'; key: string; label: string; ariaLabel?: string }
  | { kind: 'textarea'; key: string; label: string }
  | { kind: 'checkbox'; key: string; label: string }
  | { kind: 'radio'; key: string; label: string; items: string[] }

export interface StepSettings {
  intro?: string
  tabs?: string[]
  /** Api Event: the requests that trigger the journey, in place of fields. */
  requests?: boolean
  cols?: 1 | 2
  fields: SettingsField[]
}

export const SETTINGS: Record<string, StepSettings> = {
  'New Subscription': { fields: [{ kind: 'select', key: 'list', label: 'Select List *', items: LISTS }] },
  'Product Purchased': {
    tabs: ['Product', 'Product categories'],
    fields: [
      { kind: 'select', key: 'products', label: 'Select Products *', items: PRODUCTS, multiple: true },
      { kind: 'checkbox', key: 'allProducts', label: 'Trigger for all products' },
    ],
  },
  'Api Event': { requests: true, fields: [] },
  'Segment Event': {
    fields: [
      { kind: 'select', key: 'segments', label: 'Segments *', items: SEGMENTS },
      { kind: 'select', key: 'days', label: 'Days *', items: DAYS, value: 'Everyday' },
      { kind: 'select', key: 'hours', label: 'Hours *', items: HOURS, value: '00' },
    ],
  },
  'Total Revenue': { fields: [{ kind: 'number', key: 'revenue', label: 'Total Revenue', value: 0 }] },
  'Form Event': { fields: [{ kind: 'select', key: 'signup', label: 'Select SignUp *', items: NONE }] },
  'Subscription Changed': { fields: [{ kind: 'select', key: 'list', label: 'Select List *', items: LISTS }] },
  'Contact Field Updated': { fields: [{ kind: 'select', key: 'field', label: 'Contact Fields *', items: CONTACT_FIELDS }] },
  'Send Sms': {
    tabs: ['Message', 'Compliance'],
    fields: [
      { kind: 'text', key: 'name', label: 'Name *' },
      { kind: 'text', key: 'fromNumber', label: 'From Number *' },
      { kind: 'radio', key: 'format', label: 'SMS / MMS', items: ['SMS', 'MMS'] },
      { kind: 'textarea', key: 'message', label: 'Message *' },
      { kind: 'checkbox', key: 'clickTracking', label: 'Enable click tracking' },
    ],
  },
  'Add to Do Not Mail': {
    tabs: ['General Do Not Mail List', 'Brand Do Not Mail List'],
    fields: [{ kind: 'checkbox', key: 'generalDnm', label: 'Add Contacts to General Do Not Mail List' }],
  },
  'Change Contact Field': {
    fields: [
      { kind: 'select', key: 'field', label: 'Contact Tags', items: CONTACT_FIELDS },
      { kind: 'text', key: 'value', label: '', ariaLabel: 'Value' },
    ],
  },
  'Change Table Field': {
    fields: [
      { kind: 'select', key: 'tableField', label: 'Table Field', items: NONE },
      { kind: 'text', key: 'newValue', label: 'New Field Value' },
    ],
  },
  'Yes/No': { fields: [{ kind: 'select', key: 'segment', label: 'Segment *', items: SEGMENTS }] },
  '% Split': { fields: [{ kind: 'number', key: 'split', label: 'Split Percentage', value: 50 }] },
  Delay: {
    intro: 'This delay can be set for any amount of time.',
    cols: 2,
    fields: [
      { kind: 'number', key: 'months', label: 'Months', value: 0 },
      { kind: 'number', key: 'days', label: 'Days', value: 0 },
      { kind: 'number', key: 'hours', label: 'Hours', value: 0 },
      { kind: 'number', key: 'minutes', label: 'Minutes', value: 1 },
    ],
  },
}

/** Api Event's sample requests (the record's five forms, on a fictional host). */
export function apiRequests(accountId: string, journeyId: string, stepId: number): string[] {
  const base = `https://api.example.com/accounts/${accountId}/journeys/${journeyId}/trigger/${stepId}(.:format)`
  return [
    `${base}?contact_id=12345`,
    `${base}?email=contact@example.com`,
    `${base}?phone_number=15550100`,
    `${base}?uid=12345`,
    `${base}?table=users&where[user_id]=12345`,
  ]
}

export function defaultValues(type: string): StepValues {
  if (type === 'Abandoned Cart') return { store: '' }
  if (type === 'Send Email') return { ...BLANK_EMAIL }
  const values: StepValues = {}
  for (const field of SETTINGS[type]?.fields ?? []) {
    if (field.kind === 'select') values[field.key] = field.multiple ? [] : field.value ?? ''
    else if (field.kind === 'number') values[field.key] = field.value
    else if (field.kind === 'checkbox') values[field.key] = false
    else if (field.kind === 'radio') values[field.key] = field.items[0]!
    else values[field.key] = ''
  }
  return values
}

export const cloneValues = (values: StepValues): StepValues =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Array.isArray(value) ? [...value] : value]))

// ── Editing the graph (in memory) ───────────────────────────────────────────

const nextId = (graph: JourneyGraph) => Math.max(0, ...graph.steps.map((step) => step.id)) + 1

/** Send Email steps are named "Email N"; every other step carries its type's name. */
function nameFor(graph: JourneyGraph, type: string): string {
  if (type !== 'Send Email') return type
  const numbers = graph.steps.map((step) => Number(/^Email (\d+)$/.exec(step.name)?.[1] ?? 0))
  return `Email ${Math.max(0, ...numbers) + 1}`
}

export function addStep(graph: JourneyGraph, type: string, x: number, y: number) {
  graph.steps.push({ id: nextId(graph), type, name: nameFor(graph, type), x: Math.max(0, x), y: Math.max(0, y), values: defaultValues(type) })
}

/** A copy of the step beside it: to its right, or lower down where that place is taken. */
export function copyStep(graph: JourneyGraph, id: number) {
  const step = graph.steps.find((s) => s.id === id)
  if (!step) return
  const gap = TILE * 1.5
  const taken = (x: number, y: number) => graph.steps.some((s) => Math.abs(s.x - x) < gap && Math.abs(s.y - y) < gap)
  const x = step.x + gap
  let y = step.y
  while (taken(x, y)) y += gap
  graph.steps.push({ ...step, id: nextId(graph), name: nameFor(graph, step.type), x, y, values: cloneValues(step.values) })
}

/** Detach: the step stays, its connections go. */
export function detachStep(graph: JourneyGraph, id: number) {
  graph.connections = graph.connections.filter((c) => c.from !== id && c.to !== id)
}

export function removeStep(graph: JourneyGraph, id: number) {
  detachStep(graph, id)
  graph.steps = graph.steps.filter((s) => s.id !== id)
}

/** An End step has no way out; a trigger is never a target; a step never connects to itself. */
export const hasOutPoint = (step: JourneyStep) => stepType(step.type).group !== 'End'

export function connect(graph: JourneyGraph, from: number, to: number) {
  const source = graph.steps.find((s) => s.id === from)
  const target = graph.steps.find((s) => s.id === to)
  if (!source || !hasOutPoint(source) || from === to || !target || stepType(target.type).group === 'Triggers') return
  if (graph.connections.some((c) => c.from === from && c.to === to)) return
  graph.connections.push({ from, to })
}

/** Local Save checks structure only. Drafts can contain disconnected work in progress. */
export function hasCompletePath({ steps, connections }: JourneyGraph) {
  function reachable(group: string, from: 'from' | 'to', to: 'from' | 'to') {
    const seen = new Set(steps.filter(s => stepType(s.type).group === group).map(s => s.id))
    for (const id of seen) {
      for (const link of connections) if (link[from] === id) seen.add(link[to])
    }
    return seen.size === steps.length
  }
  return steps.length > 0 && reachable('Triggers', 'from', 'to') && reachable('End', 'to', 'from')
}
