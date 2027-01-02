// Which merchants the sample partners work for, or asked to. Between them every way it can stand. Pure, see model.ts.

import { localDateKey } from '../utils/localDate.ts'
import type { AccessEvent, AccessStep, AccountAccess, AccountRights } from './access.ts'
import { noRights } from './access.ts'

export function seedAccess(today: Date): AccountAccess[] {
  const ago = (days: number): string => localDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
  /** Written from the first step to the last, kept newest first. */
  const events = (...steps: [days: number, step: AccessStep, by?: string, note?: string][]): AccessEvent[] =>
    steps.map(([days, step, by, note]) => ({ date: ago(days), step, ...(by && { by }), ...(note && { note }) })).reverse()
  const some = (rights: Partial<AccountRights>): AccountRights => ({ ...noRights(), ...rights })
  const access = (companyId: string, accountId: string, one: Omit<AccountAccess, 'id' | 'companyId' | 'accountId' | 'can'> & { can?: AccountRights }): AccountAccess =>
    ({ id: `${companyId}-${accountId}`, companyId, accountId, can: noRights(), ...one })

  return [
    access('quillmark', '2000290', {
      state: 'in',
      asked: some({ store: 'edit', products: 'edit', orders: 'edit', reports: 'view' }),
      can: some({ store: 'edit', products: 'edit', orders: 'view', reports: 'view' }),
      why: 'We rebuild your product pages and keep the size guides and delivery texts up to date every month.',
      people: ['m2', 'm3'],
      used: ago(3),
      events: events([131, 'asked'], [130, 'given', 'Sarah Connor'], [41, 'people']),
    }),
    access('fennimoor', '2000290', {
      state: 'asked',
      asked: some({ marketing: 'edit', contacts: 'edit', store: 'view', reports: 'view' }),
      why: 'You asked us to run your spring campaigns. We set up the emails and a sign-up form, and sort your contacts into lists first.',
      people: ['m1', 'm2'],
      events: events([1, 'asked']),
    }),
    access('pennant-rye', '2000290', {
      state: 'out',
      asked: some({ reports: 'view', orders: 'view' }),
      why: 'We compare your sales with last year before we advise you on the next one.',
      people: ['m1'],
      used: ago(96),
      events: events([160, 'asked'], [158, 'given', 'Sarah Connor'], [88, 'ended', 'Sarah Connor']),
    }),
    access('quillmark', '2000293', {
      state: 'asked',
      asked: some({ store: 'edit', products: 'view', apps: 'edit' }),
      why: 'We move your store to the new theme, and set up Slotwise Delivery for your three warehouses.',
      people: ['m2'],
      events: events([2, 'asked']),
    }),
    access('quillmark', '2000299', {
      state: 'in',
      asked: some({ store: 'edit' }),
      can: some({ store: 'edit' }),
      why: 'We build the landing pages for your summer range.',
      people: ['m3'],
      used: ago(104),
      events: events([171, 'asked'], [170, 'given', 'Olive Hart']),
    }),
    access('quillmark', '2000300', {
      state: 'out',
      asked: some({ store: 'edit', products: 'edit', contacts: 'view' }),
      why: 'We would like to show you how delivery slots work in your own store.',
      people: ['m3'],
      events: events([24, 'asked'], [22, 'declined', 'Marco Silva', 'We work with another agency on this. Thank you for asking.']),
    }),
    access('pennant-rye', '2000296', {
      state: 'in',
      asked: some({ reports: 'view', orders: 'view', products: 'view' }),
      can: some({ reports: 'view', orders: 'view', products: 'view' }),
      why: 'We look at your sales every quarter and advise you on your plan.',
      people: ['m1'],
      used: ago(12),
      events: events([210, 'asked'], [207, 'given', 'Hannah Cole']),
    }),
  ]
}
