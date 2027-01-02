// Freezing an app as the portal runs it (usePartnerAdmin, usePartnerNetwork, usePartnerPortal, usePartnerMarket): one
// person never does it alone, what could not wait is undone by a no, and every side sees the same.
// The stores import each other with '@/', so the resolve hook is registered first.
import { mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const keep = () => {
  const memory = new Map<string, string>()
  return { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, String(value)) }, removeItem: (key: string) => { memory.delete(key) }, clear: () => memory.clear() }
}
Object.assign(globalThis, { localStorage: keep(), sessionStorage: keep(), window: new EventTarget() })

const { nextTick } = await import('vue')
const { createPinia, setActivePinia } = await import('pinia')
const { usePartnerAdmin } = await import('@/stores/usePartnerAdmin')
const { usePartnerMarket } = await import('@/stores/usePartnerMarket')
const { usePartnerNetwork } = await import('@/stores/usePartnerNetwork')
const { usePartnerPortal } = await import('@/stores/usePartnerPortal')
const { useUserProfile } = await import('@/stores/useUserProfile')
const { inAppStore } = await import('@/partners/appStore')
const { appTopic } = await import('@/partners/approvals')
const { appSalesAt } = await import('@/partners/apps')
const { seedRecord } = await import('@/partners/seeds')
const { PORTAL_KEY, newBook } = await import('@/partners/storage')

function start(keepWhatIsThere = false) {
  if (!keepWhatIsThere) { localStorage.clear(); sessionStorage.clear() }
  setActivePinia(createPinia())
  return { admin: usePartnerAdmin(), network: usePartnerNetwork(), portal: usePartnerPortal(), market: usePartnerMarket() }
}
const form = (more = {}) => ({ why: 'Orders are marked as shipped twice.', fix: 'Mark an order once.', stops: false, urgent: false, ...more })
const SLOTWISE = '1042'
const GIFTWELL = '1043'
const status = (id = SLOTWISE) => usePartnerAdmin().madeApp(id)!.app.status
const inStore = (id = SLOTWISE) => inAppStore(usePartnerNetwork().apps).some(({ app }) => app.id === id)
const queue = (page: string) => usePartnerAdmin().queues.find((one) => one.key === page)!
const waits = (page: string) => queue(page).waits

test('one person asks, and nothing happens until a second one approves', () => {
  const { admin } = start()
  const id = admin.askToFreeze(SLOTWISE, form())!
  assert.equal(admin.openRequest(appTopic(SLOTWISE))!.id, id)
  assert.deepEqual([status(), inStore()], ['Live', true])
  admin.answer(id, 'Approved')
  assert.equal(status(), 'Live', 'not by whoever asked')
  admin.actAs('odile')
  admin.answer(id, 'Approved')
  assert.deepEqual([status(), inStore()], ['Frozen', false])
  assert.equal(admin.openRequest(appTopic(SLOTWISE)), undefined)
  const one = admin.takenAway(appTopic(SLOTWISE))!
  assert.deepEqual([one.id, one.by, one.answer!.by], [id, 'you', 'odile'], 'it keeps who asked and who approved')
})

test('a no, or taking it back, leaves the app where it was', () => {
  for (const [as, who] of [['Declined', 'odile'], ['Withdrawn', 'you']] as const) {
    const { admin, network } = start()
    const id = admin.askToFreeze(SLOTWISE, form())!
    admin.actAs(who)
    admin.answer(id, as, ' It is one store only. ')
    assert.deepEqual([status(), network.approvals[0]!.answer!.as, network.approvals[0]!.answer!.note], ['Live', as, 'It is one store only.'])
  }
})

test('what cannot wait is done at once: a yes leaves it so, anything else undoes it', () => {
  for (const [as, who, after] of [['Approved', 'odile', 'Frozen'], ['Declined', 'odile', 'Live'], ['Withdrawn', 'you', 'Live']] as const) {
    const { admin } = start()
    const id = admin.askToFreeze(SLOTWISE, form({ urgent: true }))!
    assert.equal(status(), 'Frozen')
    admin.actAs(who)
    admin.answer(id, as)
    assert.equal(status(), after, as)
  }
})

test('putting it back takes two as well, and only one thing is asked about an app at a time', () => {
  const { admin, network } = start()
  const id = admin.askToFreeze(SLOTWISE, form())!
  const before = network.approvals.length
  assert.equal(admin.askToFreeze(SLOTWISE, form()), undefined)
  assert.equal(network.approvals.length, before, 'asked already')
  admin.actAs('odile')
  admin.answer(id, 'Approved')
  const back = admin.askToUnfreeze(SLOTWISE, 'Fixed in version 2.')!
  admin.answer(back, 'Approved')
  assert.equal(status(), 'Frozen', 'Odile asked for it')
  admin.actAs('you')
  admin.answer(back, 'Approved')
  assert.deepEqual([status(), inStore()], ['Live', true])
})

test('what waits is counted in one place: with the second person, or to be looked at', () => {
  const { admin, portal } = start()
  const first = waits('approvals')
  const count = first.length
  assert.deepEqual([first[0]!.name, first.map((one) => one.late)], ['Askwell Chat', [true, false, false, false]], 'the one that could not wait is late on its second day')
  const giftwell = admin.openRequest(appTopic(GIFTWELL))!.id
  admin.answer(giftwell, 'Approved')
  const toReview = () => {
    assert.equal(admin.figures.withUs, waits('apps').length, 'the Apps page and the menu say the same')
    return waits('apps').some((one) => one.id === GIFTWELL)
  }
  assert.deepEqual([toReview(), waits('approvals').length], [false, count - 1], 'now it is the partner’s turn')
  portal.tellFixed(GIFTWELL, 'Each store has its own print queue.')
  assert.equal(toReview(), true)
  const back = admin.askToUnfreeze(GIFTWELL, 'Tried with two stores.')!
  assert.deepEqual([toReview(), waits('approvals').length, queue('approvals').every.length], [false, count - 1, count], 'who asked has nothing to do for it')
  admin.sayNotFixed(GIFTWELL, 'Not yet.')
  assert.ok(admin.madeApp(GIFTWELL)!.app.frozen!.told, 'nothing is sent back while a second person decides')
  admin.actAs('odile')
  admin.answer(back, 'Declined', 'It still mixes two of them.')
  assert.deepEqual([status(GIFTWELL), toReview()], ['Frozen', true], 'a no leaves it frozen, and nobody forgets it')
  admin.sayNotFixed(GIFTWELL, 'Two stores are still mixed.')
  assert.deepEqual([toReview(), portal.appById(GIFTWELL)!.frozen!.fix], [false, 'Two stores are still mixed.'])
})

test('the store’s bill follows: nothing for a stopped app, and what it was once it is back', () => {
  const { admin, market, network } = start()
  const stores = () => Object.values(network.recordOf('quillmark').apps.find((app) => app.id === GIFTWELL)!.stores).reduce((total, months) => total + months.at(-1)!, 0)
  const [charge, count] = [market.charge, stores()]
  admin.answer(admin.openRequest(appTopic(GIFTWELL))!.id, 'Approved')
  assert.deepEqual([market.charge, stores(), market.installed.length], [charge - 9, 0, 2], 'it is still on the store')
  market.remove(GIFTWELL)
  admin.askToUnfreeze(GIFTWELL, 'Fixed.')
  admin.actAs('odile')
  admin.answer(admin.openRequest(appTopic(GIFTWELL))!.id, 'Approved')
  assert.deepEqual([market.charge, stores()], [charge - 9, count - 1], 'the store that left does not come back with it')
})

test('whoever is at work reads "you", and the others by name', () => {
  const { admin } = start()
  assert.deepEqual([admin.nameOf('you'), admin.nameOf('odile'), admin.nameOf('ansel')], ['you', 'Odile Farrow', 'Ansel Pryde'])
  admin.actAs('odile')
  assert.deepEqual([admin.nameOf('odile', true), admin.nameOf('you'), admin.nameOf('you', true)], ['You', 'a colleague', 'A colleague'], 'the visitor gave no name')
  useUserProfile().setName('Sarah Connor')
  assert.equal(admin.nameOf('you'), 'Sarah Connor')
})

test('a reload keeps the request, the frozen app and who is at work', async () => {
  const { admin } = start()
  admin.askToFreeze(SLOTWISE, form({ stops: true, urgent: true }))
  admin.actAs('odile')
  await nextTick()
  assert.match(localStorage.getItem(PORTAL_KEY)!, /shipped twice/)
  const again = start(true)
  assert.deepEqual([again.admin.acting, status(), again.admin.openRequest(appTopic(SLOTWISE))!.by], ['odile', 'Frozen', 'you'])
})

test('in a browser that kept these partners from before, a sample that does not fit its app is left out', () => {
  start()
  // Ternbridge as it was while its chat was live.
  const before = seedRecord('ternbridge', new Date())
  const chat = before.apps.find((app) => app.id === '1030')!
  const live = { ...chat, status: 'Live' as const, events: chat.events.slice(1), frozen: undefined }
  localStorage.setItem(PORTAL_KEY, JSON.stringify({ ...newBook(), changed: { ternbridge: { ...before, apps: before.apps.map((app) => (app.id === '1030' ? live : app)) } } }))
  const { admin } = start(true)
  assert.equal(status('1030'), 'Live')
  assert.equal(admin.openRequest(appTopic('1030')), undefined)
  assert.ok(admin.openRequest(appTopic(GIFTWELL)), 'the other one is there')
})

test('taking back what the agent approved leaves alone an app that was frozen since', () => {
  const { admin } = start()
  const approved = admin.letAgentApprove(true)
  const [one, ...others] = approved.map((app) => app.id)
  admin.askToFreeze(one!, form({ urgent: true }))
  admin.undoAgent(approved)
  assert.equal(status(one), 'Frozen')
  assert.ok(others.every((id) => status(id) === 'Submitted'))
})

test('the app that is frozen from the start and its request name one day, however much later somebody looks', async () => {
  const CHAT = '1030'
  const days = () => [usePartnerAdmin().madeApp(CHAT)!.app.frozen!.on, usePartnerNetwork().approvals.find((one) => one.appId === CHAT)!.on]
  const at = (month: number, day: number) => new Date(2027, month, day, 12)
  mock.timers.enable({ apis: ['Date'], now: at(0, 10) })
  try {
    for (const first of [
      () => { const { admin } = start(); admin.answer(admin.openRequest(appTopic(GIFTWELL))!.id, 'Approved') },
      () => { const { network } = start(); network.change('ternbridge', {}) },
    ]) {
      mock.timers.setTime(at(0, 10).getTime())
      first()
      await nextTick()
      mock.timers.setTime(at(1, 20).getTime())
      const { admin } = start(true)
      assert.deepEqual(days(), ['2027-01-08', '2027-01-08'])
      assert.deepEqual([0, 1].map((ago) => appSalesAt(admin.madeApp(CHAT)!.app, ago)), [0, 0], 'nobody paid for it since')
    }
  } finally {
    mock.timers.reset()
  }
})

test('who asked for everything that waits has nothing to approve, and still reads what is late', () => {
  const { admin } = start()
  admin.actAs('odile')
  const { count, every, waits: mine } = queue('approvals')
  assert.deepEqual([count, mine, every.length, admin.waiting.approvals], [0, [], 4, 0])
  assert.equal(admin.lateText('approvals', every[0]!.id), 'Late, waiting 2 days', 'since it was asked, not since it was due')
  admin.actAs('you')
  assert.equal(queue('approvals').count, 4)
})

test('a question that was left open says nothing that is not so', () => {
  const { admin, portal } = start()
  const PACKLINE = '1044'
  assert.equal(portal.appById(PACKLINE)!.status, 'Approved')
  admin.askToFreeze(PACKLINE, form({ urgent: true }))
  const frozen = portal.appById(PACKLINE)
  assert.deepEqual([portal.goLive(PACKLINE), portal.appById(PACKLINE)], [false, frozen], 'it was frozen while the partner was asked whether to go live')
  assert.equal(portal.tellFixed(PACKLINE, 'It is fixed.'), true)
  assert.equal(portal.tellFixed(PACKLINE, 'It is fixed, as I said.'), false, 'a colleague said so already')
  assert.equal(portal.tellFixed(SLOTWISE, 'It is fixed.'), false, 'nothing is wrong with it')
  assert.equal(portal.sayFixed('It is fixed.'), false, 'nor with the partner')
  const sent = portal.apps.find((app) => app.status === 'In review')!
  assert.deepEqual([portal.takeBackApp(sent.id), portal.sendApp(sent.id)], [false, false], 'a person is testing it')
})
