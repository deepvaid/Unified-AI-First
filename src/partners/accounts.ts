// The Maropost accounts a partner builds in (sandbox accounts), and handing a finished one over to its merchant.
// The merchant gets an email, signs up, chooses a plan and pays; only then is the account theirs. Pure, see model.ts.

import { isEmail } from './model.ts'

export type AccountStatus = 'Setting up' | 'Active' | 'Failed'

/** How far a hand-over is. Today's portal says Not Initiated, Pending, Signup Completed and Payment Pending for the first four. */
export type TransferStatus = 'Not started' | 'Invitation sent' | 'Signed up' | 'Waiting for payment' | 'Payment failed' | 'Completed' | 'Expired' | 'Cancelled'

export const TRANSFER_MEANING: Record<TransferStatus, string> = {
  'Not started': 'The account is yours to build in.',
  'Invitation sent': 'The merchant has an email with a link to sign up.',
  'Signed up': 'The merchant has an account and chooses a plan next.',
  'Waiting for payment': 'The merchant chose a plan and has not paid yet.',
  'Payment failed': 'The payment did not go through. The merchant can try again.',
  Completed: 'The merchant owns the account now.',
  Expired: 'The merchant did not finish in time. Send the invitation again.',
  Cancelled: 'You took the invitation back.',
}

export interface AccountTransfer {
  status: TransferStatus
  /** The merchant's email, '' before a transfer. */
  to: string
  /** The day it got there, as yyyy-mm-dd. */
  on: string
}

export interface SandboxAccount {
  id: string
  name: string
  country: string
  status: AccountStatus
  created: string
  transfer: AccountTransfer
}

export type AccountForm = Pick<SandboxAccount, 'name' | 'country'>
export const blankAccount = (): AccountForm => ({ name: '', country: '' })

/** The account is still the partner's. */
export const isOwn = (account: SandboxAccount): boolean => account.transfer.status !== 'Completed'

/** A merchant has an invitation that is still good. One at a time. */
export const transferring = (account: SandboxAccount): boolean =>
  ['Invitation sent', 'Signed up', 'Waiting for payment', 'Payment failed'].includes(account.transfer.status)

export const canTransfer = (account: SandboxAccount): boolean => account.status === 'Active' && isOwn(account) && !transferring(account)

/** Account names are unique across Maropost, so a taken one is said plainly instead of failing later. */
export function accountProblems(form: AccountForm, taken: readonly string[]): Partial<Record<keyof AccountForm, string>> {
  const name = form.name.trim()
  return {
    ...(!name ? { name: 'Enter a name.' } : taken.some((one) => one.toLowerCase() === name.toLowerCase()) && { name: 'This name is taken. Try another one.' }),
    ...(!form.country && { country: 'Choose a country.' }),
  }
}

export const newAccount = (id: string, form: AccountForm, today: string): SandboxAccount =>
  ({ id, name: form.name.trim(), country: form.country, status: 'Setting up', created: today, transfer: { status: 'Not started', to: '', on: '' } })

/** An account is ready a moment after it was asked for. */
export const accountReady = (account: SandboxAccount): SandboxAccount => (account.status === 'Setting up' ? { ...account, status: 'Active' } : account)
export const retryAccount = (account: SandboxAccount): SandboxAccount => (account.status === 'Failed' ? { ...account, status: 'Setting up' } : account)

export const startTransfer = (account: SandboxAccount, email: string, today: string): SandboxAccount =>
  canTransfer(account) && isEmail(email) ? { ...account, transfer: { status: 'Invitation sent', to: email.trim(), on: today } } : account

/** The same invitation with a fresh link. */
export const sendAgain = (account: SandboxAccount, today: string): SandboxAccount =>
  account.transfer.status === 'Invitation sent' || account.transfer.status === 'Expired' ? { ...account, transfer: { ...account.transfer, status: 'Invitation sent', on: today } } : account

export const cancelTransfer = (account: SandboxAccount, today: string): SandboxAccount =>
  transferring(account) ? { ...account, transfer: { ...account.transfer, status: 'Cancelled', on: today } } : account
