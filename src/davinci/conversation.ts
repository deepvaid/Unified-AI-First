// Small pure helpers shared by every Da Vinci conversation surface (the drawer, the
// full-width panel and the full-page experience). Unit-tested in tests/davinci/conversation.test.ts.

export interface HistoryMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}

/** The parts of a job's card that its answer does not repeat (src/davinci/jobs/card.ts). */
interface CardShown {
  compare?: { rows: Array<{ label: string; values: string[] }> }
  button?: { act: { kind: string; input?: { message?: string }; text?: string } }
}
/** What stands on the card: the words of a text message, the figures of two campaigns. "Make it shorter" is about them. */
export function onTheCard(message: HistoryMessage & { componentData?: Array<{ type: string; props: unknown }> }): string {
  const cards = (message.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as { cards?: Array<{ type: string; props: CardShown }> }).cards ?? [] : []))
  const card = cards.find(({ type }) => type === 'job')?.props
  if (card?.compare) return ` (On the card: ${card.compare.rows.map(({ label, values }) => `${label} ${values.join(' and ')}`).join('; ')}.)`
  const act = card?.button?.act
  if (act?.kind === 'ticket-reply' && act.text) return ` (The reply on the card: “${act.text.replace(/\s*\n+\s*/g, ' ')}”)`
  return act?.kind === 'new-text' && act.input?.message ? ` (The text on the card: “${act.input.message}”)` : ''
}

export interface HistoryTurn {
  role: 'user' | 'assistant'
  text: string
}

/**
 * Whether the quick replies under a message can still be pressed. Replies that answer a question of Da Vinci's
 * ("Use VIP Customer Circle") are over once the merchant has said something after it: pressed later they were
 * sent as a new question. Ones that are prompts to send stay.
 */
export function repliesLive<M extends HistoryMessage & { componentData?: Array<{ type: string; props: unknown }> }>(messages: M[], message: M): boolean {
  const props = message.componentData?.find((part) => part.type === 'intentCards')?.props as { bound?: boolean; retired?: boolean } | undefined
  if (props?.retired) return false
  if (!props?.bound) return true
  const at = messages.findIndex((entry) => entry.id === message.id)
  return !messages.slice(at + 1).some((entry) => entry.role === 'user')
}

let counter = 0

/** A short unique id for a message or conversation ("a_lx2k9_4f2z"). */
export function makeId(prefix = 'm'): string {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

/**
 * The recent turns Gemini gets as context: everything before the turn being answered (the server
 * appends it), keyed by id. The old `messages.slice(0, -1)` assumed the current turn was last — for a
 * queued follow-up or a pause notice that dropped the previous ANSWER and sent the question twice.
 */
export function geminiHistory(messages: HistoryMessage[], excludeId: string | null, limit = 6): HistoryTurn[] {
  const at = excludeId === null ? -1 : messages.findIndex((message) => message.id === excludeId)
  return messages
    // A user turn AFTER the one being answered was queued behind it (replies land in order, so it has no
    // answer yet): the model must not see "And tickets?" before the answer to "Show revenue". Assistant
    // turns after it answer earlier questions and stay.
    .filter((message, index) => message.id !== excludeId && !(at !== -1 && index > at && message.role === 'user'))
    .filter((message) => message.text.trim().length > 0)
    .slice(-limit)
    .map((message) => ({ role: message.role, text: `${message.text}${message.role === 'assistant' ? onTheCard(message) : ''}` }))
}
