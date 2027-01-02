// Suspending a partner, terms of its own and applying, as the portal runs them (usePartnerAdmin, usePartnerNetwork,
// usePartnerPortal): two people for what takes something away or changes what a partner earns, and every side sees the same.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const keep = () => {
  const memory = new Map<string, string>()
  return { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, String(value)) }, removeItem: (key: string) => { memory.delete(key) }, clear: () => { memory.clear() } }
}
Object.assign(globalThis, { localStorage: keep(), sessionStorage: keep(), window: new EventTarget() })

const { nextTick } = await import('vue')
const { createPinia, setActivePinia } = await import('pinia')
const { usePartnerAdmin } = await import('@/stores/usePartnerAdmin')
const { usePartnerNetwork } = await import('@/stores/usePartnerNetwork')
const { usePartnerPortal } = await import('@/stores/usePartnerPortal')
const { appTopic, partnerTopic, termsTopic } = await import('@/partners/approvals')
const { blankApplication } = await import('@/partners/applications')
const { inAppStore } = await import('@/partners/appStore')
const { listedAgencies } = await import('@/partners/directory')
const { soldBy } = await import('@/partners/earnings')
const { storesAt } = await import('@/partners/apps')
const { isPortalBook, PORTAL_KEY } = await import('@/partners/storage')

function start(keepWhatIsThere = false) {
  if (!keepWhatIsThere) { localStorage.clear(); sessionStorage.clear() }
  setActivePinia(createPinia())
  return { admin: usePartnerAdmin(), network: usePartnerNetwork(), portal: usePartnerPortal() }
}
const form = (more = {}) => ({ why: 'Two merchants were promised prices we do not have.', fix: 'Take the prices off your website.', stops: false, urgent: false, ...more })
const suspended = (id: string) => !!usePartnerNetwork().companyById(id)!.suspended
const waits = (page: string) => usePartnerAdmin().queues.find((queue) => queue.key === page)!.waits.map((one) => one.id)
const book = () => JSON.parse(localStorage.getItem(PORTAL_KEY)!)

test('a partner is suspended by two people, and by two it is active again', () => {
  const { admin, network, portal } = start()
  const seen = () => [inAppStore(network.apps).some(({ company }) => company.id === 'quillmark'), listedAgencies(network.agencies).some(({ company }) => company.id === 'quillmark'), portal.locked]
  const id = admin.askToSuspend('quillmark', form())!
  admin.answer(id, 'Approved')
  assert.deepEqual([suspended('quillmark'), seen()], [false, [true, true, false]], 'not by whoever asked')
  admin.actAs('odile')
  admin.answer(id, 'Approved')
  assert.deepEqual([suspended('quillmark'), seen()], [true, [false, false, true]])
  portal.sayFixed('The prices are gone.')
  assert.ok(waits('answer').includes('quillmark'))
  const back = admin.askToReactivate('quillmark', 'They are.')!
  assert.ok(!waits('answer').includes('quillmark'), 'a second person decides now')
  admin.answer(back, 'Approved')
  assert.equal(suspended('quillmark'), true)
  admin.actAs('you')
  admin.answer(back, 'Approved')
  assert.deepEqual([suspended('quillmark'), seen()], [false, [true, true, false]])
})

test('what cannot wait suspends at once, and a no makes it active again', () => {
  for (const as of ['Approved', 'Declined', 'Withdrawn'] as const) {
    const { admin } = start()
    const id = admin.askToSuspend('quillmark', form({ urgent: true, stops: true }))!
    assert.equal(suspended('quillmark'), true)
    assert.equal(admin.askToReactivate('quillmark', 'No.'), undefined, 'one thing at a time')
    if (as !== 'Withdrawn') admin.actAs('odile')
    admin.answer(id, as)
    assert.deepEqual([suspended('quillmark'), !!admin.madeApp('1042')!.app.held], as === 'Approved' ? [true, true] : [false, false], as)
  }
})

test('an app of a suspended partner has a request of its own', () => {
  const { admin } = start()
  admin.askToSuspend('quillmark', form({ urgent: true }))
  const freeze = admin.openRequest(appTopic('1043'))!
  admin.answer(freeze.id, 'Approved')
  assert.equal(admin.madeApp('1043')!.app.status, 'Frozen')
  assert.ok(admin.openRequest(partnerTopic('quillmark')), 'the other one still waits')
})

test('a partner that asks for other terms gets them from two people, and signs them', async () => {
  const { admin, network, portal } = start()
  portal.openCompany('pennant-rye')
  assert.deepEqual([waits('answer').includes('pennant-rye'), admin.termsLine(portal.company)], [true, 'Asks for other terms'])
  const id = admin.askForTerms('pennant-rye', { commission: 0.15, months: null }, 'It brings two large customers this spring.')!
  assert.deepEqual([waits('answer').includes('pennant-rye'), admin.termsLine(portal.company), network.approvals[0]!.wish], [false, 'New terms to approve', portal.wish!.text])
  assert.deepEqual(admin.lastMonthWith('pennant-rye', { commission: 0.15, months: null }), { month: 'December', would: 187.35, now: 124.9 })
  admin.actAs('odile')
  admin.answer(id, 'Approved')
  assert.deepEqual([portal.terms.commission, portal.wish, admin.termsLine(portal.company)], [0.1, undefined, 'New terms not signed yet'], 'nothing counts before it signs')
  assert.equal(portal.locked, false, 'what it signed before still counts')
  const { usePartnerOffice } = await import('@/stores/usePartnerOffice')
  usePartnerOffice().sign('Imogen Rye')
  assert.deepEqual([portal.terms, admin.termsLine(portal.company)], [{ commission: 0.15, months: null, share: 0.1 }, 'Own terms'])
  const request = network.approvals.find((one) => one.id === id)!
  assert.deepEqual([request.version, request.was, admin.signingOf(request).signed], [2, { tier: 'Select', own: null }, network.today()])
  assert.equal(portal.statements.at(-2)!.commission, 124.9, 'December stays as it was')
  await nextTick()
  assert.ok(isPortalBook(book()), 'all of it is kept')
  assert.equal(start(true).network.termsIn('pennant-rye')('2099-01').commission, 0.15)
})

test('its terms can stay as they are, and it can take its wish back', () => {
  const { admin, network, portal } = start()
  portal.openCompany('pennant-rye')
  admin.keepTerms('pennant-rye', 'We can look at it again in spring.')
  assert.deepEqual([portal.wish!.answer!.note, waits('answer').includes('pennant-rye'), portal.news[0]!.text], ['We can look at it again in spring.', false, 'Maropost answered your request for other terms'])
  portal.closeAnswer()
  portal.askForTerms(' 12% then. ')
  const id = admin.askForTerms('pennant-rye', { commission: 0.12, months: 12 }, 'Fair.')!
  const undo = portal.takeWishBack()
  assert.deepEqual([portal.wish, network.approvals.find((one) => one.id === id)!.answer!.by], [undefined, 'partner'])
  undo()
  assert.deepEqual([portal.wish!.text, network.approvals.find((one) => one.id === id)!.answer], ['12% then.', undefined])
  const own = admin.askForTerms('hearthside', null, 'Agreed in autumn for three months.')!
  assert.equal(network.approvals.find((one) => one.id === own)!.wish, undefined, 'Maropost’s own idea')
})

test('whoever fits is in at once with the agreement signed, and the others say why a person looks', () => {
  const { admin, network, portal } = start()
  const applies = (more: object) => network.apply({ ...blankApplication(), types: ['agency'], business: 'Harbour Studio', name: 'Maya Osei', email: 'maya@harbourstudio.com', website: 'harbourstudio.com', terms: true, ...more })
  const first = applies({})
  assert.deepEqual([first.status, first.answeredBy], ['Approved', 'agent'])
  portal.openCompany(first.id)
  assert.deepEqual([portal.company.name, portal.locked, portal.steps.find((step) => step.id === 'agreement')!.done], ['Harbour Studio', false, true])
  const other = applies({ business: 'Harbour Two', email: 'maya@mailbox.example', website: 'harbourtwo.com' })
  assert.deepEqual([other.status, waits('applied').includes(other.id)], ['Waiting', true])
  assert.equal(applies({ business: 'Harbour Three', website: 'harbourstudio.com' }).status, 'Waiting', 'a partner has this website')
  admin.decideApplication(other.id, 'Approved')
  portal.openCompany(other.id)
  assert.equal(portal.locked, false, 'a person said yes: it signed when it applied')
})

test('a company that asked for other terms is in once two people agree, and sends things once it has signed', () => {
  const { admin, network, portal } = start()
  const id = 'gable-and-main'
  const request = admin.askForTerms(id, { commission: 0.1, months: 12 }, 'Ten stores a year.')!
  assert.ok(!waits('applied').includes(id), 'it waits for a second person')
  assert.equal(network.companyById(id), undefined)
  admin.actAs('odile')
  admin.answer(request, 'Approved')
  portal.openCompany(id)
  assert.deepEqual([portal.company.name, portal.locked, portal.terms.commission, network.recordOf(id).agreement[0]!.terms], ['Gable & Main', true, 0.05, { commission: 0.1, months: 12 }])
  const kept = start()
  kept.admin.keepTerms(id, 'Ten percent comes with the next tier.')
  kept.portal.openCompany(id)
  assert.deepEqual([kept.portal.locked, kept.portal.wish!.answer!.note], [true, 'Ten percent comes with the next tier.'], 'it is in, reads why, and signs the standard terms')
})

test('a new tier is a line in the partner’s history, until it is taken back', () => {
  const { admin, network } = start()
  const undo = admin.setTier('oxbow', 'Plus')
  assert.equal(network.recordOf('oxbow').log![0]!.note, 'Raised from Select to Plus')
  admin.askToSuspend('oxbow', form({ urgent: true }))
  undo()
  assert.deepEqual([network.companyById('oxbow')!.tier, network.recordOf('oxbow').log!.map((one) => one.note)], ['Select', ['Suspended by Maropost']], 'only its own line goes')
  admin.actAs('you')
  const other = start()
  const late = other.admin.setTier('oxbow', 'Plus')
  other.admin.setTier('oxbow', 'Premier')
  late()
  assert.equal(other.network.companyById('oxbow')!.tier, 'Premier', 'nothing newer is undone')
  const again = start()
  again.admin.setTier('oxbow', 'Plus')()
  assert.deepEqual([again.network.companyById('oxbow')!.tier, again.network.recordOf('oxbow').log], ['Select', []])
  again.admin.setTier('quillmark', 'Platinum')
  assert.ok(!again.portal.activity.some((one) => /Platinum/.test(one.text)), 'its portal says it at the top, the bell does not')
})

test('a sample that starts suspended keeps the day of its request, and the payouts it holds', async () => {
  const { admin, network } = start()
  assert.deepEqual([suspended('stonecrop'), waits('answer').includes('stonecrop')], [true, true])
  const request = admin.takenAway(partnerTopic('stonecrop'))!
  assert.equal(network.recordOf('stonecrop').suspended!.on, request.answer!.on)
  assert.equal(admin.openRequest(termsTopic('dovetide'))!.terms!.share, 0.05)
  const back = admin.askToReactivate('stonecrop', 'Both are gone.')!
  admin.actAs('odile')
  admin.answer(back, 'Approved')
  await nextTick()
  assert.ok(isPortalBook(book()))
  assert.equal(start(true).network.companyById('stonecrop')!.suspended, false, 'after a reload too')
})

test('a form that was left open does nothing once somebody else was quicker', () => {
  const { admin } = start()
  const both = (id: string) => { admin.actAs('odile'); admin.answer(id, 'Approved'); admin.actAs('you') }
  both(admin.askToSuspend('quillmark', form())!)
  both(admin.askToFreeze('1042', form())!)
  // Asked again at once and taken back, the second request would have undone what two people decided.
  assert.deepEqual([admin.askToSuspend('quillmark', form({ urgent: true })), admin.askToFreeze('1042', form({ urgent: true }))], [undefined, undefined])
  assert.deepEqual([suspended('quillmark'), admin.madeApp('1042')!.app.status], [true, 'Frozen'])
  assert.deepEqual([admin.askToReactivate('hearthside', 'It is fixed.'), admin.askToUnfreeze('1012', 'It is fixed.')], [undefined, undefined], 'nor can what is there be given back')
})

test('whoever comes too late is told so, and changes nothing', () => {
  const { admin, network } = start()
  const id = 'gable-and-main'
  admin.askForTerms(id, { commission: 0.1, months: 12 }, 'Ten stores a year.')
  assert.deepEqual([admin.keepTerms(id, 'Not yet.'), admin.decideApplication(id, 'Not accepted', 'No.')], [false, false], 'a second person decides on its terms now')
  assert.equal(network.applications.find((one) => one.id === id)!.status, 'Waiting')
  assert.equal(admin.decideApplication('parcel-and-pine', 'Not accepted', 'We look for agencies.'), true)
  assert.equal(admin.askForTerms('parcel-and-pine', { share: 0.1 }, 'After all.'), undefined, 'a company that was refused does not come in with new terms')
  admin.askToReactivate('stonecrop', 'Both stores are gone.')
  assert.equal(admin.sayPartnerNotFixed('stonecrop', 'One is left.'), false)
  const freeze = admin.askToFreeze('1042', form({ urgent: true }))!
  admin.actAs('odile')
  assert.equal(admin.answer(freeze, 'Approved'), true)
  admin.actAs('you')
  assert.deepEqual([admin.answer(freeze, 'Withdrawn'), admin.madeApp('1042')!.app.status], [false, 'Frozen'], 'somebody approved it while the question was still open')
})

test('what a partner asks for meanwhile stays until somebody answers that', () => {
  const { admin, network, portal } = start()
  portal.openCompany('quillmark')
  const id = admin.askForTerms('quillmark', { share: 0.12 }, 'It builds a third app.')!
  portal.askForTerms('25% commission. We bring ten customers this spring.')
  admin.actAs('odile')
  admin.answer(id, 'Approved')
  assert.deepEqual([portal.wish!.text, admin.toAnswer.some((one) => one.id === 'quillmark')], ['25% commission. We bring ten customers this spring.', true])
  const undo = portal.takeWishBack()
  portal.openCompany('fennimoor')
  undo()
  assert.deepEqual([portal.wish, network.recordOf('quillmark').wish!.text], [undefined, '25% commission. We bring ten customers this spring.'], 'undone where it was taken back, whoever is open by then')
})

test('new terms can be taken back until they are signed, and the request says what became of them', async () => {
  const { admin, network, portal } = start()
  const id = 'pennant-rye'
  const give = (commission: number) => { admin.actAs('you'); const one = admin.askForTerms(id, { commission, months: null }, 'Two large customers.')!; admin.actAs('odile'); admin.answer(one, 'Approved'); return network.approvals.find((request) => request.id === one)! }
  const first = give(0.15)
  assert.deepEqual(admin.signingOf(first), {}, 'it can sign')
  await new Promise((done) => setTimeout(done, 2))
  const second = give(0.12)
  assert.deepEqual([admin.signingOf(first), admin.signingOf(second)], [{ lost: 'replaced' }, {}])
  assert.equal(admin.takeTermsBack(id), true)
  portal.openCompany(id)
  const told = () => portal.news.filter((one) => one.text === 'Maropost took back the new terms it offered you').map((one) => [one.to.name, one.read])
  assert.deepEqual([told(), network.recordOf(id).log![0]!.note], [[['PartnerSettings', false]], 'New terms taken back'], 'both sides read that')
  portal.todayOnly = true
  assert.deepEqual(told(), [], 'today’s portal has no terms of its own')
  portal.todayOnly = false
  assert.deepEqual([admin.takeTermsBack(id), told().length], [false, 1], 'there is nothing left to take back')
  assert.deepEqual([admin.signingOf(second), network.recordOf(id).agreement.map((one) => one.version), portal.terms.commission, portal.locked], [{ lost: 'taken back' }, [1], 0.1, false])
  await new Promise((done) => setTimeout(done, 2))
  const third = give(0.14)
  assert.deepEqual([second.version, third.version], [3, 4], 'no number is used twice')
  // The way back to the standard terms can be taken back as well.
  const own = start()
  const standard = own.admin.askForTerms('hearthside', null, 'Its two large customers left.')!
  own.admin.actAs('odile')
  own.admin.answer(standard, 'Approved')
  assert.equal(own.admin.termsLine(own.network.companyById('hearthside')!), 'New terms not signed yet')
  own.admin.takeTermsBack('hearthside')
  assert.deepEqual([own.network.ownIn('hearthside'), own.admin.termsLine(own.network.companyById('hearthside')!)], [{ commission: 0.15, months: null }, 'Own terms'])
  // A company that never signed has the standard terms to sign in their place.
  const fresh = start()
  const gable = fresh.admin.askForTerms('gable-and-main', { commission: 0.1, months: 12 }, 'Ten stores a year.')!
  fresh.admin.actAs('odile')
  fresh.admin.answer(gable, 'Approved')
  fresh.admin.takeTermsBack('gable-and-main')
  assert.deepEqual(fresh.network.recordOf('gable-and-main').agreement.map((one) => [one.version, one.signedOn, one.terms]), [[2, '', null]])
  assert.equal(fresh.admin.termsLine(fresh.network.companyById('gable-and-main')!), '', 'the standard ones are no new terms to who signs for the first time')
})

test('requests and what they are about name the same days, however much later somebody looks', async () => {
  const { admin, network } = start()
  admin.askForTerms('gable-and-main', { commission: 0.1, months: 12 }, 'Ten stores a year.')
  await nextTick()
  const about = ['fennimoor', 'quillmark', 'ternbridge', 'hollowmere', 'stonecrop', 'brindle']
  assert.deepEqual([about.filter((id) => !book().changed[id]), book().applications.length], [[], network.applications.length])
  const other = start()
  other.admin.setTier('ternbridge', 'Premier')
  await nextTick()
  assert.ok(book().approvals && book().changed.stonecrop, 'a change to one partner keeps the requests, and so the others they are about')
})

test('a company that was refused, or still waits, is not let in by writing its name another way', () => {
  const again = { ...blankApplication(), types: ['agency' as const], regions: ['Europe'], industries: ['Retail'], name: 'Marguerite Oduya', email: 'marguerite@gableandmain.example', business: 'Gable and Main', country: 'United States', address: '410 Alder Street', city: 'Portland', website: 'gableandmain.example', terms: true }
  for (const refused of [false, true]) {
    const { admin, network } = start()
    if (refused) admin.decideApplication('gable-and-main', 'Not accepted', 'We look for agencies that have built a Maropost store.')
    assert.equal(network.apply(again).status, 'Waiting')
    assert.deepEqual(network.checksOf(network.applications.find((one) => one.id === 'gable-and-main')!, 'gable-and-main').filter((one) => !one.passed), [], 'the first one did nothing wrong')
  }
  const { network } = start()
  assert.equal(network.apply({ ...again, business: 'Paper Lantern Studio', email: 'anika@paperlantern.example', website: 'paperlantern.example' }).status, 'Waiting', 'its public page has that website')
})

test('a payout that waited for a missing detail goes out on the next payout day', async () => {
  const { portal, network } = start()
  const { usePartnerOffice } = await import('@/stores/usePartnerOffice')
  portal.openCompany('quillmark')
  const office = usePartnerOffice()
  const before = { ...office.details }
  office.saveDetails({ ...before, taxNumber: '' })
  network.change('quillmark', { details: { ...office.details, missingSince: '2020-01-01' } })
  assert.ok(portal.statements.slice(0, -1).every((one) => one.status === 'On hold'))
  office.saveDetails(before)
  const days = new Set(portal.statements.slice(0, -1).map((one) => one.paidOn))
  assert.deepEqual([days.size, [...days][0]! >= network.today()], [1, true], 'all of it together, and none on a day it did not go out')
})

test('what apps sold long ago still counts after a second change, months later', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2027, 0, 2, 10) })
  const sold = () => soldBy(usePartnerNetwork().recordOf('brindle'))
  start().admin.setTier('brindle', 'Premier')
  await nextTick()
  t.mock.timers.setTime(new Date(2027, 5, 2, 10).getTime())
  const { admin } = start(true)
  const before = sold()
  const paid = () => usePartnerAdmin().accounts.find(({ company }) => company.id === 'brindle')!.statements.map((one) => one.maropostShare)
  const shares = paid()
  admin.setTier('brindle', 'Platinum')
  assert.deepEqual([sold(), paid()], [before, shares])
  await nextTick()
  start(true)
  assert.deepEqual([sold(), paid()], [before, shares], 'also after a reload')
})

test('a partner’s row names what waits for who is at work, before what waits for somebody else', () => {
  const { admin, network } = start()
  const turn = (id: string) => admin.turnOfPartner(network.companyById(id)!, admin.accounts.find(({ company }) => company.id === id)!.statements)
  assert.equal(turn('ternbridge').text, 'Should Askwell Chat stay frozen?', 'what its apps wait for, by name')
  assert.equal(turn('ternbridge').late, true)
  assert.equal(turn('hollowmere').text, 'Test Cartwheel Upsells')
  assert.equal(turn('oxbow').text, 'Look at Till Talk Surveys', 'it has a day, and a new tier has none')
  assert.deepEqual([turn('pennant-rye').text, turn('pennant-rye').late], ['Contact Willow Bay Skincare', true], 'late, so before its wish for other terms')
  // The visitor asks to suspend Dovetide while somebody else's new terms for it wait for the visitor.
  admin.askToSuspend('dovetide', form())
  assert.equal(turn('dovetide').text, 'Decide: new terms or not')
  admin.askToSuspend('wrenhollow', form())
  assert.deepEqual([turn('wrenhollow').text, turn('wrenhollow').rank], ['Waits for a second person', 1])
  assert.deepEqual([turn('brindle').text, turn('brindle').rank], ['', 3])
  // Every thing that waits for the visitor is on the row of a partner, or of a company that applied.
  const named = new Set(network.companies.filter(({ id }) => turn(id).rank === 0).map(({ id }) => id))
  for (const one of admin.work) assert.ok(one.partner ? named.has(one.partner) : one.id.startsWith('applied-') || one.id.startsWith('approvals-'), one.title)
})

test('a partner with nothing of its own names what its frozen app waits for', () => {
  const { admin, network } = start()
  const turn = () => admin.turnOfPartner(network.companyById('brindle')!, admin.accounts.find(({ company }) => company.id === 'brindle')!.statements)
  const punchcard = network.apps.find(({ app }) => app.name === 'Punchcard Club')!.app
  admin.askToFreeze(punchcard.id, form())
  assert.deepEqual([turn().text, turn().rank], ['Punchcard Club: waits for a second person', 1])
  admin.actAs('odile')
  assert.equal(turn().rank, 0, 'the second person has it')
  admin.answer(admin.openRequest(`app ${punchcard.id}`)!.id, 'Approved')
  assert.deepEqual([turn().text, turn().rank], ['Punchcard Club: its partner fixes it, then tells us', 2])
})

test('who asks for other terms is raised once that is answered', () => {
  const { admin, network } = start()
  const raised = () => admin.toRaise.map(({ company }) => company.id)
  assert.deepEqual(raised(), ['oxbow'])
  network.change('oxbow', { wish: { on: '2027-01-01', text: '15% from now on.' } })
  assert.deepEqual(raised(), [], 'its page answers the wish first')
  admin.keepTerms('oxbow', 'We can look at it again in spring.')
  assert.deepEqual(raised(), ['oxbow'])
})

test('a freeze declined in the next month gives the stores back once', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2027, 0, 2, 10) })
  const { admin } = start()
  const stores = () => [1, 0].map((ago) => storesAt(admin.madeApp('1030')!.app, ago))
  const [december, january] = stores()
  assert.ok(december! > 0 && january === 0)
  const freeze = admin.requests.find(({ one }) => one.appId === '1030' && !one.answer)!.one
  admin.answer(freeze.id, 'Declined', 'It is fixed.')
  assert.deepEqual(stores(), [december, 87])
})
