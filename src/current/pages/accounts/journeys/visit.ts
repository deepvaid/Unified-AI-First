// This is the committed state for one visit. Editors work on copies; reloading starts from the seeds.
import { reactive } from 'vue'
import { liveDateTime, SAMPLE_TODAY } from '../../../kit/seed'
import { journeyRows, type JourneyRow } from './data'
import { blankSettings, type JourneySettings } from './new/data'
import { cloneValues, sampleGraph, type JourneyGraph } from './[journeyId]/builder/data'

export interface Journey extends JourneyRow, Omit<JourneySettings, 'name' | 'active'> {
  graph: JourneyGraph
}

export function copyGraph(graph: JourneyGraph): JourneyGraph {
  return {
    steps: graph.steps.map(step => ({ ...step, values: cloneValues(step.values) })),
    connections: graph.connections.map(link => ({ ...link })),
  }
}

function fields({ name, active, endDate, endTime, retrigger }: JourneySettings) {
  return { name: name.trim(), enabled: active, endDate, endTime, retrigger }
}

const stamp = () => ({ age: 0, updatedAt: liveDateTime(SAMPLE_TODAY) })

function makeVisit() {
  const rows = reactive<Journey[]>(journeyRows.map(row => ({
    ...fields(blankSettings()), ...row, graph: sampleGraph(row),
  })))
  let nextId = Math.max(...rows.map(row => row.id)) + 1

  function create(settings: JourneySettings, graph: JourneyGraph = { steps: [], connections: [] }) {
    const id = nextId++
    rows.unshift({
      id, ...fields(settings), draft: !settings.active, graph, items: graph.steps.length,
      contacts: 0, activeContacts: 0, createdAt: liveDateTime(SAMPLE_TODAY), ...stamp(),
    })
    return id
  }

  function duplicate(row: Journey) {
    rows.push({
      ...row, id: nextId++, name: `${row.name} (copy)`, graph: copyGraph(row.graph),
      contacts: 0, activeContacts: 0, createdAt: liveDateTime(SAMPLE_TODAY), ...stamp(),
    })
  }

  return { rows, create, duplicate, find: (id: string) => rows.find(row => String(row.id) === id) }
}

const visits = new Map<string, ReturnType<typeof makeVisit>>()
export function journeysFor(accountId: string) {
  if (!visits.has(accountId)) visits.set(accountId, makeVisit())
  return visits.get(accountId)!
}

export function updateSettings(row: Journey, settings: JourneySettings) {
  Object.assign(row, fields(settings), stamp())
  if (row.enabled) row.draft = false
}

export function saveCanvas(row: Journey, graph: JourneyGraph, draft: boolean) {
  Object.assign(row, { graph: copyGraph(graph), items: graph.steps.length, draft }, stamp())
  if (draft) row.enabled = false
}
