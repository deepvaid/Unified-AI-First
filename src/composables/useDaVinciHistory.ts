import { computed, ref } from 'vue'
import { formatAgo } from '@/composables/useRelativeTime'
import {
  HISTORY_LIMITS,
  LEGACY_HISTORY_KEYS,
  adoptShared,
  fitToBudget,
  groupConversations,
  historyKey,
  parseHistory,
  persistList,
  subtitleFor,
  upsert,
  type GroupedHistory,
  type HistoryConversation,
} from '@/davinci/history'

// The stored lists of Da Vinci conversations, one per account. What a record holds, its caps and how a stored
// list is validated live in src/davinci/history.ts (pure, tested); this is the reactive,
// localStorage-backed singleton around it. The copilot store records the live thread here, and says whose
// list is on screen (`useAccount`).

export type { GroupedHistory, HistoryConversation }

/** localStorage, or null where the browser won't hand it over (blocked storage throws on access). */
function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function load(id: string): HistoryConversation[] {
  const store = storage()
  if (!store) return []
  try {
    for (const key of LEGACY_HISTORY_KEYS) store.removeItem(key)
    adoptShared(store, id)
    return parseHistory(store.getItem(historyKey(id)))
  } catch {
    return []
  }
}

/** The browser would not keep a conversation (its storage is full or blocked): it is gone with the page, and that is said. */
const cannotKeep = ref(false)

/** Whose conversations are shown. */
const accountId = ref('')
const lists = ref<Record<string, HistoryConversation[]>>({})
const listOf = (id: string): HistoryConversation[] => lists.value[id] ?? []

/** Shows another account's conversations. */
function useAccount(id: string) {
  if (!lists.value[id]) lists.value[id] = load(id)
  accountId.value = id
}

// Another tab recorded, deleted or cleared: adopt its list, so this tab's next write builds on it instead
// of overwriting it with a copy that was current when the page opened.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    for (const id of Object.keys(lists.value)) {
      if (event.key !== null && event.key !== historyKey(id)) continue
      lists.value[id] = parseHistory(event.key === null ? null : event.newValue)
    }
  })
}

/** Writes an account's list within its budget (see `persistList`) and keeps the in-memory list equal to what was kept. */
function persist(id: string, keepId?: string) {
  const store = storage()
  if (!store) cannotKeep.value = true
  lists.value[id] = store ? persistList(store, listOf(id), historyKey(id), keepId, undefined, () => { cannotKeep.value = true }) : fitToBudget(listOf(id), HISTORY_LIMITS.bytes, keepId)
}

/** Newest activity first — the order the list, the search and the groups all read. */
const items = computed(() => [...listOf(accountId.value)].sort((a, b) => b.updatedAt - a.updatedAt))
const groupedItems = computed<GroupedHistory>(() => groupConversations(items.value))

/** Records a conversation, in the account it was held in: the one on screen unless said otherwise. */
function save(record: HistoryConversation, id = accountId.value) {
  if (!lists.value[id]) lists.value[id] = load(id)
  lists.value[id] = upsert(listOf(id), record)
  persist(id, record.id)
}

function get(recordId: string, id = accountId.value): HistoryConversation | undefined {
  return listOf(id).find((conversation) => conversation.id === recordId)
}

function remove(recordId: string) {
  const id = accountId.value
  lists.value[id] = listOf(id).filter((conversation) => conversation.id !== recordId)
  persist(id)
}

function clearAll() {
  lists.value[accountId.value] = []
  persist(accountId.value)
}

export function useDaVinciHistory() {
  return { cannotKeep, items, groupedItems, formatAgo, subtitleFor, useAccount, save, get, remove, clearAll }
}
