// What is made now is dated today, where the person is. By the day in UTC it was dated yesterday in India until 5:30 a.m.,
// and tomorrow in New York from 7 p.m.: a draft made into an order was then not its customer's newest, and "the same as
// last time" repeated an older one.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACES, beIn } from '../support/places.ts'
import { open } from './shopApp.ts'

const { useImagesStore } = await import('@/stores/useImages')
const { useMarketingAssetsStore } = await import('@/stores/useMarketingAssets')
const { useRetailStore } = await import('@/stores/useRetail')
const { useStoreAssetsStore } = await import('@/stores/useStoreAssets')

for (const there of PLACES) {
  const { place, at, today } = there

  test(`${place}: a draft made into an order is the customer's newest order, and the one "the same as last time" means`, async (t) => {
    beIn(t, there)
    const app = await open()
    const olivia = 'olivia.murphy4@gmail.com'
    assert.equal(app.commerce.ordersForCustomer(olivia)[0]!.date, today, 'she has a sample order of today already')
    await app.press(await app.say(`Make a draft order for ${olivia} with 2 brass bells`))
    const draft = app.commerce.draftOrders[0]!
    assert.equal(draft.createdAt, today)
    const order = app.commerce.convertDraftToOrder(draft.id)!
    assert.deepEqual([order.date, order.paymentCapturedAt, ...order.timeline.map(({ date }) => date)], [today, today, today, today])
    assert.equal(order.placedAt, at, 'the moment itself stays as it is')
    assert.equal(app.commerce.ordersForCustomer(olivia)[0]!.id, order.id)
    const again = await app.say(`Make a draft order for ${olivia} with the same as last time`)
    assert.deepEqual(again.card.products!.map(({ name, qty }) => [name, qty]), [['Village Brass Handlebar Bell', 2]])
  })

  test(`${place}: every kind of record made now is dated today`, async (t) => {
    beIn(t, there)
    const { campaigns, cdp, commerce, contacts, sms } = await open()
    const assets = useMarketingAssetsStore()
    const sent = campaigns.createCampaign({ kind: 'email', name: 'Bells are back', audienceSummary: 'All contacts', scheduleType: 'now', scheduleMethod: 'send_now' } as never, true)
    const journey = campaigns.createJourney({ name: 'Welcome', settings: { enabled: false } as never })
    const segment = contacts.addSegment({ name: 'Bell buyers', description: '', count: 1, type: 'Next Gen', status: 'Active' } as never)
    const [image] = useImagesStore().addImages(['bell.png'])
    const email = sms.createTransactionalEmail({ name: 'Receipt' } as never)
    useStoreAssetsStore().addAssets('a-store', ['bell.png'])
    const days = {
      campaign: campaigns.getCampaign(sent)!.sentDate,
      journey: campaigns.journeys.find(({ id }) => id === journey)!.created,
      segment: segment.lastCalc,
      image: image!.date,
      contact: contacts.addContact({ email: 'new@example.com' }).createdAt,
      'loyalty member': contacts.addLoyaltyContact({ name: 'New Member', email: 'member@example.com', phone: '', homeLocationId: 'loc-bondi' }).loyalty!.memberSince,
      list: cdp.addList({ name: 'Bell buyers', type: 'Normal', carts: [] } as never).created,
      'gift card': commerce.issueGiftCard({ email: 'new@example.com', initialValue: 10, expiration: 'none', status: 'Active' } as never).issued,
      'gift card product': commerce.createPurchasableGiftCard({ name: 'Bell card', slug: 'bell-card', kind: 'Digital', denominations: [10], tags: [], collections: [], status: 'Active' } as never).created,
      'campaign tag': assets.addTag('Bells').createdAt,
      'coupon bank': assets.addCoupon({ name: 'Bells', tag: 'bells', alertThreshold: null, alertRecipients: '', codes: [] }).createdAt,
      'transactional email': sms.getTransactionalEmail(email)!.updatedAt,
      'store asset': useStoreAssetsStore().assets[0]!.uploadedAt,
      'receipt template': useRetailStore().createReceiptTemplate(null).updatedAt,
      'the newest sample fulfillment': commerce.fulfillments[0]!.createdAt,
    }
    assert.deepEqual(days, Object.fromEntries(Object.keys(days).map((what) => [what, today])))
  })
}

test('nothing in src/ reads today off the clock in UTC', () => {
  const src = fileURLToPath(new URL('../../src', import.meta.url))
  const found = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((file) => /\.(ts|vue)$/.test(file)).flatMap((file) =>
    readFileSync(join(src, file), 'utf8').split('\n').flatMap((line, i) => (/new Date\(\)\.toISOString\(\)\.(slice|split|substring)\(/.test(line) ? [`${file}:${i + 1}`] : [])))
  assert.deepEqual(found, [], 'localDateKey(new Date()) is today; localDayOf reads the day of a stored timestamp (src/utils/localDate.ts)')
})
