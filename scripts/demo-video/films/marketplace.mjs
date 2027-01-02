/**
 * Marketplace sales channels: Amazon and eBay synced through Cresco's Marketplace Maximizer, a
 * rejected eBay listing fixed with Retry, Amazon's orders, tracking and returns in Maropost, then
 * Walmart US connected through the Cresco screens. Steps of docs/marketplace/decisions.md
 * ("Demo walkthrough"). About two minutes.
 * `npm run demo:film -- --film=marketplace` (after `npm run build`).
 */
export default function scenes({ page, ORIGIN, ACCOUNT, WIDTH, HEIGHT, pause, caption, card, click, moveTo, go, startFilming }) {
  const CHANNELS = `/accounts/${ACCOUNT}/sales_channels`
  const tab = (name) => page.getByRole('tab', { name: new RegExp(`^${name}`) })
  const button = (name, exact = true) => page.getByRole('button', { name, exact })
  /** Puts the pointer to one side, off what the caption talks about. */
  const rest = (x = WIDTH - 80, y = HEIGHT / 2) => page.mouse.move(x, y, { steps: 20 })

  return [
    ['Title', async () => {
      await page.goto(`${ORIGIN}${CHANNELS}?tab=marketplace`)
      await page.waitForLoadState('networkidle')
      await card('Sell on marketplaces', 'Amazon, Walmart, eBay, TikTok Shop and Temu as sales channels, connected through Marketplace Maximizer', 'Maropost prototype')
      await startFilming()
      await pause(3200)
    }],

    ['Marketplaces are sales channels', async () => {
      await caption('Merchant', 'Sales Channels › Marketplaces: Amazon and eBay, synced through Cresco')
      await rest()
      await pause(2600)
      await moveTo(page.getByText('Sync issue', { exact: true }))
      await caption('Merchant', 'eBay has a sync issue')
      await pause(2000)
    }],

    ['Fix a rejected listing', async () => {
      await click(page.getByRole('link', { name: 'eBay', exact: true }), 600)
      await page.getByRole('heading', { name: 'eBay', exact: true }).waitFor()
      await caption('Merchant', 'eBay rejected three listings')
      await rest()
      await pause(2600)
      await click(button('Review listings'), 600)
      await caption('Merchant', 'Each one says what to fix in Maropost')
      await rest(WIDTH - 80, HEIGHT - 260)
      await pause(3200)
      await click(button('Retry 3 failed'), 400)
      await caption('Merchant', 'Retry sends them to eBay again: eBay is connected')
      await rest()
      await pause(3000)
      // A retried listing waits a few seconds for eBay's answer, then goes live.
      await caption('Merchant', 'They go live as eBay accepts them')
      await pause(3600)
    }],

    ['Orders, tracking and returns', async () => {
      // Each caption changes before its page does, so the last one never sits over the next page.
      await caption('Merchant', 'Amazon: orders, revenue and listings at a glance')
      await go(`${CHANNELS}/marketplace-amazon`, 600)
      await page.getByRole('heading', { name: 'Amazon', exact: true }).waitFor()
      await rest()
      await pause(3000)
      await click(tab('Fulfilment'), 0)
      await caption('Merchant', 'Tracking goes back to Amazon from Maropost')
      await pause(2800)
      await click(tab('Returns'), 0)
      await caption('Merchant', 'Returns and cancellations come in from Amazon')
      await pause(2800)
      await click(tab('Orders'), 0)
      await caption('Merchant', 'Amazon’s orders are Maropost orders')
      await pause(2400)
      await click(page.getByRole('link', { name: 'View in Orders' }), 600)
      await page.waitForURL(/\/orders\?channel=Amazon/)
      await caption('Merchant', 'Orders works as before, filtered to Amazon')
      await rest()
      await pause(3200)
    }],

    ['Connect Walmart', async () => {
      await caption('Merchant', 'Connect more marketplaces')
      await go(`${CHANNELS}?tab=marketplace`, 600)
      await click(button('Connect more marketplaces'), 600)
      await caption('Merchant', 'Pick one: Walmart US')
      await click(page.getByRole('button', { name: /^Walmart US/ }), 1200)
      await caption('Merchant', 'Then continue to Cresco')
      await click(button('Continue to Cresco', false), 300)
    }],

    ['In Marketplace Maximizer', async () => {
      await caption('Merchant', 'Marketplace Maximizer by CrescoData: signed in with the Maropost account')
      await button('Continue').waitFor()
      await rest()
      await pause(2600)
      await click(button('Continue'), 500)
      await caption('Merchant', 'Connect the Walmart seller account. Maropost never sees its password')
      await click(button('Connect Walmart account'), 2200)
      await click(button('Continue'), 600)
      await caption('Merchant', 'Map categories, choose the products and the price')
      await rest()
      await pause(2400)
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }))
      await pause(2000)
      await click(page.getByRole('button', { name: /^Send \d+ products/ }), 400)
      await caption('Merchant', 'The products go to Walmart')
      await button('Return to Maropost').waitFor()
      await pause(1600)
      await click(button('Return to Maropost'), 400)
    }],

    ['Walmart is a sales channel', async () => {
      await page.getByRole('heading', { name: 'Walmart US', exact: true }).waitFor()
      await caption('Merchant', 'Back in Maropost, Walmart US is a sales channel: syncing first')
      await rest()
      await pause(3000)
      await caption('Merchant', 'Then connected, with every listing live')
      await pause(3400)
    }],

    ['Close', async () => {
      await card('Where to find it', 'Commerce › Sales Channels › Marketplaces, or Create sales channel › Marketplace', 'Maropost prototype')
      await pause(3200)
    }],
  ]
}
