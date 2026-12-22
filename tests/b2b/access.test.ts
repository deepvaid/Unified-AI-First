// Who sees a store's prices and can order (TradeSettings.access): everyone, or only an
// approved trade buyer who is signed in (a wholesale-only store). The rule every
// storefront page reads (pricesShownTo), what this browser saved before the setting
// existed, and that every store there is today still shows its prices to everyone but the
// candy wholesaler Hallonvik, which shows them to its approved trade buyers alone.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_TRADE_SETTINGS, TRADE_ACCESS_OPTIONS, copySettings, isTradeSettings, pricesShownTo, savedSettings } from '../../src/b2b/settings.ts'
import type { TradeSettings } from '../../src/b2b/settings.ts'
import { DEMO_STORES } from '../../src/storefront/demoStores/index.ts'
import { snapshotFor } from '../../src/storefront/demoStores/install.ts'
import type { SalesChannel } from '../../src/stores/useSalesChannels.ts'

const TODAY = '2026-12-07'
const TRADE_ONLY: TradeSettings = { ...copySettings(DEFAULT_TRADE_SETTINGS), enabled: true, access: 'approved' }

test('a store that shows prices to everyone shows them to every shopper, approved trade buyer or not', () => {
  assert.equal(DEFAULT_TRADE_SETTINGS.access, 'everyone')
  assert.equal(pricesShownTo(DEFAULT_TRADE_SETTINGS, false), true)
  assert.equal(pricesShownTo(DEFAULT_TRADE_SETTINGS, true), true)
})

test('a store that shows prices to approved trade buyers only shows them to an approved buyer alone', () => {
  assert.equal(pricesShownTo(TRADE_ONLY, true), true)
  assert.equal(pricesShownTo(TRADE_ONLY, false), false)
  // It holds while the store has stopped taking applications: the buyers already approved keep ordering.
  assert.equal(pricesShownTo({ ...TRADE_ONLY, enabled: false }, true), true)
  assert.equal(pricesShownTo({ ...TRADE_ONLY, enabled: false }, false), false)
})

test('the two choices the Business accounts page offers, Everyone first', () => {
  assert.deepEqual(TRADE_ACCESS_OPTIONS, [
    { value: 'everyone', label: 'Everyone' },
    { value: 'approved', label: 'Approved trade buyers only' },
  ])
})

test('settings saved before the choice existed are read back, and show prices to everyone as they did', () => {
  const { access: _, ...before } = TRADE_ONLY
  const saved = JSON.parse(JSON.stringify(before))
  assert.ok(isTradeSettings(saved))
  assert.equal(savedSettings(saved).access, 'everyone')
  assert.equal(pricesShownTo(savedSettings(saved), false), true)
  // Saved with the choice, it is kept; an unknown choice is not read at all.
  assert.ok(isTradeSettings(JSON.parse(JSON.stringify(TRADE_ONLY))))
  assert.equal(savedSettings(JSON.parse(JSON.stringify(TRADE_ONLY))).access, 'approved')
  assert.equal(isTradeSettings({ ...TRADE_ONLY, access: 'nobody' }), false)
  // A copy shares nothing with what was saved.
  const read = savedSettings(saved)
  read.terms.text = 'Changed'
  assert.equal(saved.terms.text, TRADE_ONLY.terms.text)
})

test('every demo store but Hallonvik shows its prices to everyone, and Hallonvik to approved trade buyers only, at home and in a store that takes it as its theme', () => {
  for (const blueprint of DEMO_STORES) {
    const home = blueprint.homeChannel
    const copy: SalesChannel = { ...home, id: 'qa-store', name: 'QA store', webStore: { ...home.webStore!, domain: 'qa-store.example', blueprint: { original: null, slot: 5 } } }
    const tradeOnly = blueprint.id === 'hallonvik'
    for (const channel of [home, copy]) {
      const settings = snapshotFor(channel, blueprint.id, TODAY).trade?.settings ?? DEFAULT_TRADE_SETTINGS
      assert.equal(settings.access, tradeOnly ? 'approved' : 'everyone', `${blueprint.id} on ${channel.id}`)
      assert.equal(pricesShownTo(settings, false), !tradeOnly, `${blueprint.id} on ${channel.id}`)
      assert.equal(pricesShownTo(settings, true), true, `${blueprint.id} on ${channel.id}: an approved buyer`)
    }
  }
})
