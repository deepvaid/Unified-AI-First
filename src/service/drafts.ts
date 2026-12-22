/**
 * A half-written reply, forward or note on a ticket: what changing its kind does to it, whether there
 * is anything in it to keep, and which of its addresses can't be one. A ticket has at most one draft.
 *
 * Pure: relative `.ts` imports only, so `node --test` runs it (`npm run test:service`).
 */
import { isEmailAddress } from './model.ts'

export const COMPOSER_MODES = ['Reply', 'Forward', 'Note'] as const
export type ComposerMode = (typeof COMPOSER_MODES)[number]

export interface TicketDraft {
  mode: ComposerMode
  from: string
  to: string
  cc: string
  bcc: string
  body: string
  attachments: string[]
  /** The sign-off the box started with, so it can be told apart from what the agent typed. */
  signature: string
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

/** Reply to Note (or any other change) keeps the text; only the sign-off and an untouched To follow the kind. */
export function withMode(draft: TicketDraft, mode: ComposerMode, customerEmail: string): TicketDraft {
  let body = draft.body
  if (mode === 'Note') body = body.replace(draft.signature, () => '')
  else if (draft.mode === 'Note') body = `${body.trimEnd()}${draft.signature}`
  const to = draft.to === defaultTo(draft.mode, customerEmail) ? defaultTo(mode, customerEmail) : draft.to
  return { ...draft, mode, body, to }
}

/** The sign-off changed (the agent was renamed) while the draft waited. */
export function withSignature(draft: TicketDraft, signature: string): TicketDraft {
  return { ...draft, body: draft.body.replace(draft.signature, () => signature), signature }
}

/** False for a box that was only opened: closing it loses nothing. */
export function hasDraftContent(draft: TicketDraft, customerEmail: string): boolean {
  return !!draftText(draft) || draft.attachments.length > 0 || !!draft.cc.trim() || !!draft.bcc.trim()
    || draft.to.trim() !== defaultTo(draft.mode, customerEmail)
}

/** What is wrong with a To, Cc or Bcc line (addresses split by commas), or ''. An empty line is fine here. */
export function addressError(line: string): string {
  const wrong = line.split(/[,;]/).map(part => part.trim()).find(part => part && !isEmailAddress(part))
  return wrong ? `“${wrong}” isn’t an email address.` : ''
}
