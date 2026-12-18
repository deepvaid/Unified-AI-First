// Both Commerce routes share the visit. Nothing here is persisted or shared with Ask DaVinci.
import { reactive } from 'vue'
import { ago } from '../../../kit/seed'
import { sampleReply, seedConversations, type Conversation } from './data'

function makeVisit() {
  const state = reactive({ rows: seedConversations(), search: '', draft: '', focusDraft: false })
  let nextId = Math.max(...state.rows.map(row => row.id)) + 1
  let minutes = 0

  function send(open: Conversation | undefined, question: string) {
    const at = ago(0, -minutes)
    minutes += 1
    const row: Conversation = open ?? { id: nextId++, title: question, at, exchanges: [], draft: '' }
    row.exchanges.push({ question, reply: sampleReply(question), at })
    row.at = at
    if (open) state.rows.splice(state.rows.indexOf(open), 1)
    state.rows.unshift(row)
    state.search = ''
    return row.id
  }

  return { state, send }
}

const visits = new Map<string, ReturnType<typeof makeVisit>>()

export function commerceVisit(accountId: string) {
  if (!visits.has(accountId)) visits.set(accountId, makeVisit())
  return visits.get(accountId)!
}
