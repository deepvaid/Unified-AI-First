// The plan screens inside the replica of the current live app: their links stay under /current, the
// shared checkout knows its way back, and every setup task leads to a page the replica has.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const { currentPlgLinks } = await import('@/current/kit/plgLinks')
const { ALL_ONBOARDING_TASKS } = await import('@/stores/useOnboarding')

const ID = '2000304'
const links = currentPlgLinks((accountId) => (accountId === ID ? 'birch-supply' : undefined))
const pathOf = (to: unknown): string => (typeof to === 'string' ? to : (to as { path: string }).path)
/** The file a replica address is drawn by (src/current/routes.ts), with the store's id as its parameter. */
const pageOf = (path: string) => new URL(`../../src/current/pages/${path.replace('/current/', '').replace(`/${ID}/`, '/').replace('/stores/birch-supply/', '/stores/[storeId]/')}/page.vue`, import.meta.url)

test('every plan screen’s link stays in the replica, on a page it has', () => {
  for (const to of [links.dashboard(ID), links.plans(ID, { tab: 'merchandising' }), links.billing(ID), links.trialEnded(ID), links.merchandising(ID, 'birch-supply')]) {
    const path = pathOf(to)
    assert.ok(path.startsWith('/current/'), path)
    assert.ok(existsSync(pageOf(path)), path)
  }
})

test('the shared checkout is told where it came from and where paying leads', () => {
  const order = (query: Record<string, string>, id = ID) => links.checkout(id, query) as { path: string; query: Record<string, string> }
  assert.equal(order({}).path, `/accounts/${ID}/checkout`)
  assert.equal(order({ commerce: 'build' }).query.back, `/current/accounts/${ID}/plans`)
  assert.equal(order({ commerce: 'build', return: '/current/x' }).query.return, '/current/x', 'the page asked for is kept')
  assert.equal(order({ merchandising: 'birch-supply:essential' }).query.landing, `/current/merchandise/${ID}/stores/birch-supply/home`)
  assert.equal(order({ marketing: 'build' }).query.landing, `/current/accounts/${ID}/account-&-billing`, 'no store in the order')
  assert.equal(order({ commerce: 'build' }, '2000999').query.landing, '/current/accounts/2000999/account-&-billing', 'no store in the account')
})

test('every setup task leads to a page of the replica', () => {
  for (const task of ALL_ONBOARDING_TASKS) {
    const to = links.task(ID, task, { name: task.routeName })
    assert.ok(to, task.id)
    assert.ok(existsSync(pageOf(pathOf(to))), `${task.id}: ${pathOf(to)}`)
  }
  const search = ALL_ONBOARDING_TASKS.find((task) => task.id === 'store-search')!
  assert.equal(links.task('2000999', search, {}), undefined, 'nothing to search without a store')
})
