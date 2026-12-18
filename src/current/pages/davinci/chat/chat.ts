import { reactive } from 'vue'
import { SAMPLE_TODAY } from '../../../kit/seed'

export const time = `${String(SAMPLE_TODAY.getHours()).padStart(2, '0')}:${String(SAMPLE_TODAY.getMinutes()).padStart(2, '0')}`
export const suggestions = [
  "A customer says their emails aren't arriving",
  'find the Summer buyers list',
  'list the people who opened emails in the past 15 days',
  'Hey! Flash sale this weekend, 20% off everything in store.',
] as const

function reply(text: string) {
  if (/bounc/i.test(text)) return 'A hard bounce usually means the address is invalid. A soft bounce can be temporary, for example if the inbox is full.'
  if (/summer buyers/i.test(text)) return 'Open Lists and search for “Summer buyers”. Select the list name to see its contacts.'
  if (/opened|openers/i.test(text)) return 'In Segments, choose contacts who opened any email in the last 15 days. Preview the segment to check the audience.'
  if (/sale|20%/i.test(text)) return 'Subject: This weekend only: 20% off everything\nCome by the store this Saturday or Sunday and save 20% on every item.'
  if (/email|deliver|inbox/i.test(text)) return 'Check the contact’s subscription status and the latest email activity. Did the email bounce, or was it marked as delivered?'
  return 'Which part would you like help with: email delivery, finding a list, or planning a campaign?'
}

export interface Conversation {
  id: number
  title: string
  draft: string
  messages: { mine: boolean; text: string }[]
}

function blank(id: number): Conversation {
  return { id, title: '', draft: '', messages: [] }
}

// Both presentations use the same selection. Unsent text belongs to its own thread,
// including a new conversation that isn't in history until its first message.
function createChat(openExisting: boolean) {
  const first = blank(1)
  first.title = 'Email delivery'
  first.messages.push({ mine: true, text: suggestions[0] }, { mine: false, text: reply(suggestions[0]) })
  const empty = blank(2)
  const chat = reactive({ history: [first], active: openExisting ? first : empty, empty, search: '' })

  function send(prompt = chat.active.draft) {
    const text = prompt.trim()
    if (!text) return
    const thread = chat.active
    if (thread === chat.empty) {
      thread.title = text.slice(0, 60)
      chat.empty = blank(thread.id + 1)
    }
    if (text === thread.draft.trim()) thread.draft = ''
    thread.messages.push({ mine: true, text }, { mine: false, text: reply(text) })
    chat.history = [thread, ...chat.history.filter((entry) => entry !== thread)]
    chat.search = ''
  }

  function remove(thread: Conversation) {
    chat.history = chat.history.filter((entry) => entry !== thread)
    if (chat.active === thread) chat.active = chat.history[0] ?? chat.empty
  }

  return { chat, send, remove }
}

const accounts = new Map<string, ReturnType<typeof createChat>>()

export function chatFor(accountId: string, docked: boolean) {
  // First visit only: the Dec 18 popup already had an exchange; the earlier popup was empty.
  if (!accounts.has(accountId)) accounts.set(accountId, createChat(!docked || accountId === '2000290'))
  return accounts.get(accountId)!
}
