// Plans as the app runs them: what an account buys, moves to annual, cancels or lets run out decides
// which clouds are open, what Billing lists and what is kept in the browser. The stores import each
// other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
const startWindow = () => Object.assign(globalThis, { localStorage, window: Object.assign(new EventTarget(), { localStorage }) })
startWindow()

const { nextTick } = await import('vue')
const { createPinia, setActivePinia, disposePinia, getActivePinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { usePlgStore } = await import('@/stores/usePlg')
const { useOnboardingStore } = await import('@/stores/useOnboarding')
const { metaAccess } = await import('@/router/access')
const { cartNotes, endCancelled, termOf } = await import('@/plg/plan')

/** The app after a refresh, with what the browser kept. */
function startApp(accountId?: string) {
  const previous = getActivePinia()
  if (previous) disposePinia(previous)
  startWindow()
  setActivePinia(createPinia())
  const accounts = useAccountsStore()
  const plg = usePlgStore()
  if (accountId) accounts.switchTo(accountId)
  return { accounts, plg }
}

const signUp = () => {
  memory.clear()
  const app = startApp()
  const id = app.plg.createTrialAccount({ firstName: 'Sam', lastName: 'Birch', email: 'sam@example.com', companyName: 'Birch Supply' })
  app.accounts.switchTo(id)
  return { ...app, id }
}

const CLOUDS = ['marketing', 'commerce', 'retail', 'service'] as const
const open = (accounts: ReturnType<typeof useAccountsStore>) => CLOUDS.filter((cloud) => metaAccess({ requires: cloud }, accounts).open)
const day = (iso?: string) => Math.round((new Date(iso!).getTime() - Date.now()) / 86_400_000)

test('a cloud that was bought opens at once, and is still open after a refresh', async () => {
  memory.clear()
  const { accounts, plg } = startApp('2000292')
  assert.deepEqual(open(accounts), ['marketing'])
  plg.activatePaidPlan({ selections: { commerce: 'professional' }, cycle: 'monthly' })
  assert.deepEqual(open(accounts), ['marketing', 'commerce'])
  assert.ok(accounts.hasSubscription('analytics'), 'what the plans do not sell stays as it was')
  await nextTick()
  const later = startApp('2000292')
  assert.deepEqual(open(later.accounts), ['marketing', 'commerce'])
  later.accounts.switchTo('2000293')
  assert.deepEqual(open(later.accounts), ['marketing', 'commerce'], 'another account keeps its own')
})

test('a trial opens three clouds, its end closes them, and buying opens what was bought', async () => {
  const { accounts, plg, id } = signUp()
  assert.deepEqual(open(accounts), ['marketing', 'commerce', 'service'])
  plg.states[id]!.trialEndsAt = new Date(Date.now() - 1000).toISOString()
  assert.deepEqual(open(accounts), [])
  plg.activatePaidPlan({ selections: { retail: 'essential' }, cycle: 'monthly' })
  assert.deepEqual(open(accounts), ['retail'])
})

test('Marketing and Service pages close when a signed-up trial ends, and open again with what is bought; a sample account keeps them', () => {
  const pages = (accounts: ReturnType<typeof useAccountsStore>) =>
    (['marketing', 'service'] as const).filter((cloud) => metaAccess({ clouds: [cloud] }, accounts).open)
  const { accounts, plg, id } = signUp()
  assert.deepEqual(pages(accounts), ['marketing', 'service'])
  plg.states[id]!.trialEndsAt = new Date(Date.now() - 1000).toISOString()
  assert.deepEqual(pages(accounts), [])
  assert.deepEqual(metaAccess({ clouds: ['service', 'commerce'] }, accounts), { open: false, missing: ['service', 'commerce'] })
  plg.activatePaidPlan({ selections: { commerce: 'essential' }, cycle: 'monthly' })
  assert.deepEqual(pages(accounts), [], 'only what was bought')
  assert.equal(metaAccess({ clouds: ['service', 'commerce'] }, accounts).open, true, 'chatbots come with either')
  plg.activatePaidPlan({ selections: { marketing: 'essential' }, cycle: 'monthly' })
  assert.deepEqual(pages(accounts), ['marketing'])
  for (const sample of accounts.accounts.filter((account) => !account.owner)) {
    accounts.switchTo(sample.id)
    assert.deepEqual(pages(accounts), ['marketing', 'service'], sample.name)
  }
  // Bought early, a cloud closes nothing else before the trial is over.
  const early = signUp()
  early.plg.activatePaidPlan({ selections: { commerce: 'essential' }, cycle: 'monthly' })
  assert.deepEqual(pages(early.accounts), ['marketing', 'service'])
  early.plg.states[early.id]!.trialEndsAt = new Date(Date.now() - 1000).toISOString()
  assert.deepEqual(pages(early.accounts), [])
})

test('a cloud bought early ends nothing: the rest of the trial stays open, with its limits, until the day it ends', async () => {
  const { accounts, plg, id } = signUp()
  const trial = { ...plg.entitlements }
  plg.activatePaidPlan({ selections: { marketing: 'build' }, cycle: 'monthly' })
  assert.deepEqual(open(accounts), ['marketing', 'commerce', 'service'])
  assert.deepEqual(plg.trialClouds, ['commerce', 'service'])
  assert.deepEqual([plg.entitlements.storeLimit, plg.entitlements.chatbotLimit, plg.entitlements.davinciAi, plg.entitlements.aiTokenLimit], [trial.storeLimit, trial.chatbotLimit, true, trial.aiTokenLimit])
  assert.deepEqual([plg.usage.stores.limit, plg.usage.chatbots.limit], [trial.storeLimit, trial.chatbotLimit])
  plg.activatePaidPlan({ selections: { service: 'professional' }, cycle: 'annual' })
  assert.deepEqual(plg.trialClouds, ['commerce'])
  assert.ok(plg.entitlements.chatbotLimit !== trial.chatbotLimit, 'a bought cloud has its own limits')
  await nextTick()
  assert.deepEqual(open(startApp(id).accounts), ['marketing', 'commerce', 'service'], 'after a refresh')

  const later = startApp(id)
  later.plg.states[id]!.trialEndsAt = new Date(Date.now() - 1000).toISOString()
  assert.deepEqual(open(later.accounts), ['marketing', 'service'])
  assert.deepEqual([later.plg.trialClouds, later.plg.entitlements.storeLimit, later.plg.usage.stores.limit], [[], 0, 0])

  // A sample account has no trial to keep.
  const sample = startApp('2000295')
  sample.plg.activatePaidPlan({ selections: { commerce: 'essential' }, cycle: 'monthly' })
  assert.deepEqual([open(sample.accounts), sample.plg.trialClouds], [['commerce'], []])
})

test('an early purchase: no limit stays no limit, and the guide keeps the clouds on trial', () => {
  const { plg } = signUp()
  const guide = useOnboardingStore()
  const tasks = guide.planTasks.length
  plg.activatePaidPlan({ selections: { marketing: 'enterprise' }, cycle: 'monthly' })
  assert.deepEqual([plg.entitlements.aiTokenLimit, plg.usage.aiTokens.limit], [-1, -1])
  assert.deepEqual([plg.entitlements.skuLimit, plg.usage.skus.limit], [1_000, 1_000])
  assert.equal(guide.planTasks.length, tasks)
})

test('the end of a trial is announced for the clouds that will close', () => {
  const { plg, id } = signUp()
  plg.activatePaidPlan({ selections: { marketing: 'essential' }, cycle: 'monthly' })
  assert.equal(plg.isExpiring, false)
  plg.states[id]!.trialEndsAt = new Date(Date.now() + 2 * 86_400_000).toISOString()
  assert.deepEqual([plg.isExpiring, plg.isExpired], [true, false])
  plg.activatePaidPlan({ selections: { commerce: 'essential', service: 'essential' }, cycle: 'monthly' })
  assert.equal(plg.isExpiring, false, 'nothing is left to close')
})

test('demo states change nothing for a sample account, and give a signed-up one no second trial', () => {
  memory.clear()
  const { plg } = startApp('2000290')
  plg.applyDemoPreset('paid-enterprise')
  assert.deepEqual([plg.trialClouds, plg.entitlements.aiTokenLimit, plg.entitlements.skuLimit], [[], -1, -1])
  const own = signUp()
  for (const preset of ['paid-build', 'grace'] as const) {
    own.plg.applyDemoPreset(preset)
    assert.deepEqual(own.plg.trialClouds, [], preset)
    own.plg.states[own.id]!.tiers = {}
    assert.deepEqual(open(own.accounts), [], preset)
  }
})

test('a demo state for a trial leaves a demo account as open as it was', () => {
  memory.clear()
  const { accounts, plg } = startApp('2000290')
  for (const preset of ['trial-d3', 'trial-expired', 'paid-build', 'grace'] as const) {
    plg.applyDemoPreset(preset)
    assert.deepEqual(open(accounts), [...CLOUDS], preset)
  }
})

test('a cancelled cloud stays open until the period it was paid for ends', async () => {
  memory.clear()
  const { accounts, plg } = startApp('2000292')
  plg.activatePaidPlan({ selections: { commerce: 'essential' }, cycle: 'annual' })
  plg.cancelSubscription({ reason: 'Other' })
  assert.deepEqual(open(accounts), ['marketing', 'commerce'])
  // Marketing is billed monthly, Commerce for a year: the month ends first.
  plg.states['2000292']!.terms!.marketing!.renewsAt = new Date(Date.now() - 1000).toISOString()
  await nextTick()
  const later = startApp('2000292')
  assert.deepEqual(open(later.accounts), ['commerce'])
  assert.equal(later.plg.active.tiers.marketing, undefined, 'it can be bought again')
})

test('cancelling a trial keeps it until the trial ends, not longer', () => {
  const { plg } = signUp()
  plg.cancelSubscription({ reason: 'Other' })
  assert.equal(plg.active.cancelAt, plg.active.trialEndsAt)
})

test('buying one cloud for a year leaves the others on their own billing', () => {
  memory.clear()
  const { plg } = startApp('2000290')
  const before = termOf(plg.active, 'marketing')
  assert.deepEqual(cartNotes(plg.active, { service: 'enterprise' }, 'annual'), [
    'Service Cloud moves from Professional, billed monthly, to Enterprise, billed annually.',
    'Marketing Cloud, Commerce Cloud and Retail Cloud stay as they are and are not charged today.',
  ])
  plg.activatePaidPlan({ selections: { service: 'enterprise' }, cycle: 'annual' })
  assert.equal(termOf(plg.active, 'service').cycle, 'annual')
  assert.equal(day(termOf(plg.active, 'service').renewsAt), 365)
  const after = termOf(plg.active, 'marketing')
  assert.equal(after.cycle, 'monthly')
  assert.equal(day(after.startedAt), day(before.startedAt))
  assert.equal(day(after.renewsAt), day(before.renewsAt))
  assert.equal(day(plg.active.renewsAt), day(before.renewsAt), 'the next renewal is the first of them')
})

test('the same plan moves to annual, and a new customer has nothing to be told', () => {
  memory.clear()
  const { plg } = startApp('2000290')
  assert.equal(cartNotes(plg.active, { service: 'professional' }, 'annual')[0], 'Service Cloud Professional moves from monthly to annual billing.')
  plg.activatePaidPlan({ selections: { service: 'professional' }, cycle: 'annual' })
  assert.equal(plg.active.tiers.service, 'professional')
  assert.equal(termOf(plg.active, 'service').cycle, 'annual')
  assert.deepEqual(cartNotes(signUp().plg.active, { service: 'professional' }, 'annual'), [])
})

test('a new account has no payments until it pays, and then its own', async () => {
  const { plg, id } = signUp()
  assert.deepEqual(plg.active.payments ?? [], [])
  assert.equal(plg.active.card, undefined)
  const used = { ...plg.active.usage.emailSends }
  plg.activatePaidPlan({
    selections: { marketing: 'essential' }, cycle: 'monthly', addOns: ['dedicated_ip'],
    payment: { description: 'Marketing Cloud — Essential, Dedicated IP', amount: 288.3, currency: 'USD', card: { last4: '4242', expiry: '12/28' }, billingEmail: 'pay@example.com' },
  })
  assert.equal(plg.active.usage.emailSends.used, used.used, 'the usage it had')
  assert.equal(plg.active.usage.emailSends.limit, 2_000_000)
  await nextTick()
  const later = startApp(id)
  assert.deepEqual(later.plg.active.payments!.map((p) => [p.description, p.amount]), [['Marketing Cloud — Essential, Dedicated IP', 288.3]])
  assert.deepEqual(later.plg.active.card, { last4: '4242', expiry: '12/28' })
  assert.equal(later.plg.active.billingEmail, 'pay@example.com')
})

test('a demo account’s invoices add up to its plans and are not older than them', () => {
  memory.clear()
  const { plg } = startApp('2000290')
  const { payments, startedAt } = plg.active
  assert.equal(payments!.length, 3)
  for (const payment of payments!) {
    assert.equal(payment.amount, 899 + 789 + 799 + 379 + 79)
    assert.ok(payment.date >= startedAt && new Date(payment.date).getTime() <= Date.now())
  }
})

test('a plan saved by the version before this one still loads', () => {
  memory.clear()
  const { terms: _terms, payments: _payments, card: _card, ...old } = JSON.parse(JSON.stringify(startApp('2000290').plg.active))
  memory.set('mp.plg.v1', JSON.stringify({ 2000290: old, 2000291: null }))
  const { accounts, plg } = startApp('2000290')
  assert.deepEqual(open(accounts), [...CLOUDS])
  assert.equal(termOf(plg.active, 'marketing').cycle, 'monthly')
  assert.equal(plg.active.payments!.length, 3)
  assert.equal(plg.active.card?.last4, '4242')
})

// ── Merchandising packages, a store at a time ───────────────────────────
const { needsCommerce, canBuyPackage, packageEnds, renewals } = await import('@/plg/plan')
const { PLAN_CATALOG, planPrice } = await import('@/stores/usePlg')

test('a package is bought for a store, runs from today and is what the store is on', () => {
  const { plg, id } = signUp()
  assert.equal(needsCommerce(plg.active, {}, { shop: 'essential' }), true, 'a trial has no Commerce plan yet')
  assert.equal(needsCommerce(plg.active, { commerce: 'build' }, { shop: 'essential' }), false)
  plg.activatePaidPlan({ selections: { commerce: 'build' }, packages: { shop: 'essential' }, cycle: 'annual' })
  assert.deepEqual([plg.merchPlanFor(id, 'shop'), plg.merchPlanFor(id, 'other shop')], ['essential', 'basic'])
  assert.equal(day(plg.active.merchandising!.shop!.renewsAt), 365)
  assert.equal(needsCommerce(plg.active, {}, { 'other shop': 'build' }), false)
  // Later, by itself: Commerce keeps its own term.
  const commerceRenews = termOf(plg.active, 'commerce').renewsAt
  plg.activatePaidPlan({ selections: {}, packages: { 'other shop': 'build' }, cycle: 'monthly' })
  assert.equal(termOf(plg.active, 'commerce').renewsAt, commerceRenews)
  assert.equal(day(plg.active.renewsAt), 30, 'the next renewal is the package’s')
  assert.equal(renewals(plg.active).length, 3)
})

test('the same package can be bought again only to pay by the year', () => {
  const { plg } = signUp()
  plg.activatePaidPlan({ selections: { commerce: 'build' }, packages: { shop: 'essential' }, cycle: 'monthly' })
  assert.equal(canBuyPackage(plg.active, 'shop', 'essential', 'monthly'), false)
  assert.equal(canBuyPackage(plg.active, 'shop', 'essential', 'annual'), true)
  assert.deepEqual(cartNotes(plg.active, {}, 'annual', { shop: 'essential' }, () => 'Birch Supply'), [
    'Merchandising for Birch Supply Essential moves from monthly to annual billing.',
    'Commerce Cloud stays as it is and is not charged today.',
  ])
  assert.deepEqual(cartNotes(plg.active, { commerce: 'essential' }, 'monthly', {}, () => 'Birch Supply'), [
    'Commerce Cloud moves from Build, billed monthly, to Essential, billed monthly.',
    'Merchandising for Birch Supply stays as it is and is not charged today.',
  ])
})

test('a package can go down to Basic, and ends with a cancelled Commerce plan', () => {
  const { plg, id } = signUp()
  plg.activatePaidPlan({ selections: { commerce: 'build' }, packages: { shop: 'professional', stall: 'build' }, cycle: 'monthly' })
  plg.changePackage('shop', 'essential')
  assert.equal(plg.merchPlanFor(id, 'shop'), 'essential')
  plg.changePackage('stall', 'basic')
  assert.equal(plg.merchPlanFor(id, 'stall'), 'basic')
  assert.equal(plg.active.merchandising!.stall, undefined)
  plg.cancelSubscription({ reason: 'Other' })
  const over = { ...plg.active, tiers: { ...plg.active.tiers }, merchandising: { ...plg.active.merchandising } }
  endCancelled(over, Date.now() + 40 * 86_400_000)
  assert.deepEqual([over.tiers, over.merchandising], [{}, {}])
})

test('once cancelled, a package stops with Commerce however far it was paid', () => {
  const { plg } = signUp()
  plg.activatePaidPlan({ selections: { commerce: 'build' }, cycle: 'monthly' })
  plg.activatePaidPlan({ selections: {}, packages: { shop: 'essential' }, cycle: 'annual' })
  plg.cancelSubscription({ reason: 'Other' })
  assert.equal(day(plg.active.cancelAt), 30, 'the last cloud, not the package’s year')
  assert.equal(day(packageEnds(plg.active, 'shop')), 30)
})

test('a deleted store takes its package off the bill', () => {
  const { plg, id } = signUp()
  plg.activatePaidPlan({ selections: { commerce: 'build' }, packages: { shop: 'essential', stall: 'build' }, cycle: 'monthly' })
  plg.dropPackage(id, 'shop')
  assert.deepEqual(Object.keys(plg.active.merchandising!), ['stall'])
})

test('resetting an account someone signed up for puts it on day one of its trial', () => {
  const { plg } = signUp()
  plg.activatePaidPlan({ selections: { commerce: 'build' }, packages: { shop: 'essential' }, cycle: 'monthly', payment: { description: 'Order', amount: 29 } })
  plg.resetAccount()
  assert.deepEqual([plg.active.mode, day(plg.active.trialEndsAt), plg.active.merchandising, plg.needsTwoStep], ['trial', 14, undefined, false])
})

test('a second tab follows what was bought in the first', async () => {
  const { plg, id } = signUp()
  await nextTick()
  const bought = JSON.parse(memory.get('mp.plg.v1')!)
  Object.assign(bought[id], { mode: 'paid', status: 'active', tiers: { commerce: 'build' } })
  memory.set('mp.plg.v1', JSON.stringify(bought))
  ;(globalThis as unknown as { window: EventTarget }).window.dispatchEvent(Object.assign(new Event('storage'), { key: 'mp.plg.v1' }))
  assert.equal(plg.active.mode, 'paid')
})

test('two-step sign-in is asked of an account that paid here, until it is on', () => {
  const { plg, accounts, id } = signUp()
  assert.equal(plg.needsTwoStep, false, 'not in a trial')
  plg.activatePaidPlan({ selections: { commerce: 'build' }, cycle: 'monthly', payment: { description: 'Commerce Cloud — Build', amount: 29 } })
  assert.equal(plg.needsTwoStep, true)
  accounts.switchTo('2000290')
  assert.equal(plg.needsTwoStep, false, 'the demo company is left alone')
  accounts.switchTo(id)
  plg.turnOnTwoStep()
  assert.equal(plg.needsTwoStep, false)
})

test('Commerce is sold as the packaging sheet has it', () => {
  const plans = PLAN_CATALOG.find((catalog) => catalog.cloud === 'commerce')!.plans
  assert.deepEqual(plans.map((plan) => planPrice(plan, 'annual')), [348, 1910, 7574, 19190], 'Build has no yearly discount')
  const says = (text: RegExp) => plans.map((plan) => plan.features.find((f) => text.test(f.label))?.label)
  assert.deepEqual(says(/inventory locations/), ['2 inventory locations', '5 inventory locations', '10 inventory locations', 'Unlimited inventory locations'])
  assert.deepEqual(says(/sales a month/).map((label) => label?.match(/\$\S+/)?.[0]), ['$50K', '$500K', '$2M', '$10M'])
  assert.ok(says(/Merchandising Basic/).every(Boolean), 'every plan says its stores come with Merchandising')
})
