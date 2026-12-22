/**
 * A half-written reply, forward or note on a ticket: what changing its kind does to it, whether there
 * is anything in it to keep, and which of its addresses can't be one. A ticket has at most one draft,
 * which holds a message to the customer and an internal note apart: a note's text must never turn up in
 * a reply.
 *
 * Pure: relative `.ts` imports only, so `node --test` runs it (`npm run test:service`).
 */
import { isEmailAddress } from './model.ts'

export const COMPOSER_MODES = ['Reply', 'Forward', 'Note'] as const
export type ComposerMode = (typeof COMPOSER_MODES)[number]

/** What is written on one side of the line between messages and notes. */
interface Writing {
  mode: ComposerMode
  body: string
  attachments: string[]
}

export interface TicketDraft extends Writing {
  from: string
  to: string
  cc: string
  bcc: string
  /** The sign-off the box started with, so it can be told apart from what the agent typed. */
  signature: string
  /** The other side: the reply waiting behind a note, or the note waiting behind a reply. */
  waiting?: Writing
}

/** Who a message goes to before the agent changes it: a reply goes back to the customer. */
const defaultTo = (mode: ComposerMode, customerEmail: string) => (mode === 'Reply' ? customerEmail : '')

export function newDraft(mode: ComposerMode, start: { from: string; customerEmail: string; signature: string }): TicketDraft {
  return {
    mode,
    from: start.from,
    to: defaultTo(mode, start.customerEmail),
    cc: '',
    bcc: '',
    body: mode === 'Note' ? '' : start.signature,
    attachments: [],
    signature: start.signature,
  }
}

/** What the agent typed, without the sign-off. */
export const draftText = (draft: Pick<TicketDraft, 'body' | 'signature'>): string => draft.body.replace(draft.signature, () => '').trim()

/**
 * Another kind of message. Reply and Forward share their text; only an untouched To follows the kind. A note
 * is another text altogether: what was being written waits, and comes back when the kind changes back.
 */
export function withMode(draft: TicketDraft, mode: ComposerMode, customerEmail: string): TicketDraft {
  if (mode === draft.mode) return draft
  const { body, attachments, waiting } = draft
  if (mode === 'Note') {
    return { ...draft, mode, body: waiting?.body ?? '', attachments: waiting?.attachments ?? [], waiting: { mode: draft.mode, body, attachments } }
  }
  const from = draft.mode === 'Note' ? (waiting?.mode ?? 'Note') : draft.mode
  const to = draft.to === defaultTo(from, customerEmail) ? defaultTo(mode, customerEmail) : draft.to
  if (draft.mode !== 'Note') return { ...draft, mode, to }
  return { ...draft, mode, to, body: waiting?.body ?? draft.signature, attachments: waiting?.attachments ?? [], waiting: { mode: 'Note', body, attachments } }
}

/** What is left once the open side is sent or discarded: the side that was waiting, or null when it holds nothing. */
export function afterClosing(draft: TicketDraft, customerEmail: string): TicketDraft | null {
  if (!draft.waiting) return null
  const { waiting, ...rest } = draft
  const left = { ...rest, ...waiting, ...(waiting.mode === 'Note' ? { to: '', cc: '', bcc: '' } : {}) }
  return hasDraftContent(left, customerEmail) ? left : null
}

/** The sign-off changed (the agent was renamed) while the draft waited. */
export function withSignature(draft: TicketDraft, signature: string): TicketDraft {
  const signed = (body: string) => body.replace(draft.signature, () => signature)
  const { waiting } = draft
  return { ...draft, body: signed(draft.body), signature, ...(waiting ? { waiting: { ...waiting, body: signed(waiting.body) } } : {}) }
}

/** Whether the open side holds anything: false for a box that was only opened, so closing it loses nothing. */
export function hasOpenContent(draft: TicketDraft, customerEmail: string): boolean {
  if (draftText(draft) || draft.attachments.length) return true
  return draft.mode !== 'Note' && (!!draft.cc.trim() || !!draft.bcc.trim() || draft.to.trim() !== defaultTo(draft.mode, customerEmail))
}

/** Whether either side holds anything worth keeping. */
export const hasDraftContent = (draft: TicketDraft, customerEmail: string): boolean =>
  hasOpenContent(draft, customerEmail) || (!!draft.waiting && hasOpenContent({ ...draft, ...draft.waiting }, customerEmail))

/** What is wrong with a To, Cc or Bcc line (addresses split by commas), or ''. An empty line is fine here. */
export function addressError(line: string): string {
  const wrong = line.split(/[,;]/).map(part => part.trim()).find(part => part && !isEmailAddress(part))
  return wrong ? `“${wrong}” isn’t an email address.` : ''
}
