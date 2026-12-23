/**
 * What a chatbot's settings mean, for the builder, its preview and the store's chat alike:
 * which knowledge sources answer, the hours its team keeps, the form shown before a chat,
 * and how the start of a kept chat reads. Pure, so `npm run test:chatbot` runs it in Node.
 */

import type { BusinessHour, KnowledgeEntry, KnowledgeSource, PreChatField } from '../stores/useChatbot.ts'

// ── Knowledge sources ────────────────────────────────────────────────────────

/** A source's state as its switch has it; one still being read says so while it is on. */
export function sourceState(source: Pick<KnowledgeSource, 'status' | 'enabled'>): KnowledgeSource['status'] {
  if (!source.enabled) return 'Disabled'
  return source.status === 'Indexing' ? 'Indexing' : 'Active'
}

/** The most text one uploaded file may hold: it is kept in the browser with the chatbot. */
export const MAX_FILE_BYTES = 200_000

/**
 * What the assistant can answer with from an uploaded text file: one entry for each heading of
 * a Markdown file, or for each paragraph of a file without headings.
 */
export function entriesFromFile(name: string, content: string): KnowledgeEntry[] {
  const title = name.replace(/\.[^.]+$/, '')
  const text = content.replace(/\r\n?/g, '\n')
  const sections = /^#{1,6}\s+\S/m.test(text)
    ? text.split(/^(?=#{1,6}\s+\S)/m).map((part) => {
      const heading = /^#{1,6}\s+(.+)\n?/.exec(part)
      return { title: heading ? heading[1]!.trim() : title, text: heading ? part.slice(heading[0].length) : part }
    })
    : text.split(/\n\s*\n/).map((part) => ({ title, text: part }))
  return sections.map((section) => ({ ...section, text: section.text.replace(/\s+/g, ' ').trim() })).filter((section) => section.text)
}

// ── Business hours ───────────────────────────────────────────────────────────

/** "09:00" → "9:00 AM". */
function clock(time: string): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`
}

/** When the team is there, days with the same hours together: "Monday to Friday, 9:00 AM to 5:00 PM". Empty when every day is closed. */
export function hoursText(hours: BusinessHour[]): string {
  const runs: { first: string; last: string; time: string }[] = []
  let previous: string | null = null
  for (const day of hours) {
    const time: string | null = day.enabled && day.open && day.close ? `${clock(day.open)} to ${clock(day.close)}` : null
    if (time && time === previous) runs[runs.length - 1]!.last = day.day
    else if (time) runs.push({ first: day.day, last: day.day, time })
    previous = time
  }
  const said = runs.map((run) => `${run.first === run.last ? run.first : `${run.first} to ${run.last}`}, ${run.time}`)
  return said.length > 1 ? `${said.slice(0, -1).join('; ')}; and ${said[said.length - 1]}` : said[0] ?? ''
}

// ── The form before a chat ───────────────────────────────────────────────────

/** What is wrong with an answer, in the shopper's words, or null. */
export function preChatProblem(field: PreChatField, value: string): string | null {
  const given = value.trim()
  if (!given) return field.required ? 'Fill this in to start the chat' : null
  if (field.type === 'Email' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(given)) return 'Enter an email like name@example.com'
  if (field.type === 'Phone' && given.replace(/\D/g, '').length < 6) return 'Enter a phone number with its area code'
  return null
}

/**
 * A filled-in form as the chat uses it: who the shopper says they are (their name, else their
 * email), their details for the merchant, and what they wrote in the first text area, which the
 * assistant answers. None of it is proof of who they are.
 */
export function preChatDetails(fields: PreChatField[], values: Record<number, string>): { visitor: string; details: string; question: string } {
  const given = fields.map((field) => ({ field, value: (values[field.id] ?? '').trim() })).filter((answer) => answer.value)
  const asked = given.find((answer) => answer.field.type === 'Text Area')
  const names = given.filter((answer) => answer.field.type === 'Text' && /\bname\b/i.test(answer.field.label)).map((answer) => answer.value)
  return {
    visitor: names.join(' ') || (given.find((answer) => answer.field.type === 'Email')?.value ?? ''),
    details: given.filter((answer) => answer !== asked).map((answer) => `${answer.field.label}: ${answer.value}`).join('\n'),
    question: asked?.value ?? '',
  }
}

// ── Lists and days ───────────────────────────────────────────────────────────

/** An id no other row has. */
export function nextId(rows: { id: number }[]): number {
  return Math.max(0, ...rows.map((row) => row.id)) + 1
}

/** A day as the Chatbots list writes it: "Dec 22, 2026". */
export function dayStamp(at: Date): string {
  return at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * When a chat started, read today: "Today, 6:08 PM", "Yesterday, 6:08 PM", "Mon, 6:08 PM" within
 * the week, else "Dec 22, 6:08 PM". A sample chat's words ("Today, 10:42 AM") are given back as they are.
 */
export function startedLabel(startedAt: string, now: Date = new Date()): string {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(startedAt)) return startedAt
  const at = new Date(startedAt)
  if (Number.isNaN(at.getTime())) return startedAt
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((midnight(now) - midnight(at)) / 86_400_000)
  const time = at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (days === 0) return `Today, ${time}`
  if (days === 1) return `Yesterday, ${time}`
  if (days > 1 && days < 7) return `${at.toLocaleDateString('en-US', { weekday: 'short' })}, ${time}`
  const sameYear = at.getFullYear() === now.getFullYear()
  return `${at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) })}, ${time}`
}
