import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { orderStatusOf } from '@/commerce/orderRules'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useCommerceStore } from '@/stores/useCommerce'
import { useContactsStore } from '@/stores/useContacts'
import { useDashboardsStore } from '@/stores/useDashboards'
import { OTHER_PRODUCTS, productSales } from '@/stores/dashboards/productMix'
import { useDaVinciSetupStore } from '@/stores/useDaVinciSetup'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { usePlgStore } from '@/stores/usePlg'
import { parseLocalDateKey } from '@/utils/localDate'
import { averageRate, clickRate, openRate } from '@/marketing/campaignRates'
import { hasResults } from '@/marketing/campaignRules'

// Compact live-workspace context for the Gemini brain — the grounding block the
// Amboras audit called out (docs/davinci-amboras-audit-2026-07.md, P0-3), extended
// with a store snapshot by the 2026-09 copilot audit (F2): until then the model
// knew the page, account and plan but nothing about the merchant's store, so every
// business question got generic best-practice. Plain short lines (never JSON, never
// user-authored text); the server caps the block and appends it to the system
// instruction, so keep the snapshot tight — headline numbers, top three of a list.

/** "SalesOrders" → "Sales Orders" */
function humanizeRouteName(name: unknown): string {
  if (typeof name !== 'string' || !name) return 'the app'
  return name.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
}

export const LOW_STOCK_THRESHOLD = 20 // mirrors useCommerce's stockStatus() chip rule

/** Products with some units left and few of them, all variants together. */
export const lowOnStock = <P extends { status: string; inventory: number }>(products: readonly P[]): P[] =>
  products.filter((product) => product.status !== 'Archived' && product.inventory > 0 && product.inventory < LOW_STOCK_THRESHOLD)

const money = (value: number) =>
  value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const count = (value: number) => value.toLocaleString('en-US')

export function useDaVinciContext() {
  const route = useRoute()
  const accountsStore = useAccountsStore()
  const dashboardsStore = useDashboardsStore()
  const commerce = useCommerceStore()
  const contacts = useContactsStore()
  const campaigns = useCampaignsStore()
  const plg = usePlgStore()
  const guide = useOnboardingStore()
  const setup = useDaVinciSetupStore()

  /** The merchant's store, in a dozen lines the model may cite as fact. */
  const storeSnapshot = computed(() => {
    const lines: string[] = []
    // Calendar days in local time — the same windows as the revenue card and the dashboard KPIs, so the
    // model and the card can never quote different "last 7 days" figures.
    const today = new Date()
    const dayStart = (offset: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset).getTime()
    const orderTime = (order: { date?: string }) => parseLocalDateKey(order.date).getTime()
    const ordersBetween = (from: number, to: number) =>
      commerce.orders.filter((order) => {
        const ts = orderTime(order)
        return ts >= from && ts < to
      })
    const total = (orders: Array<{ total: string }>) => orders.reduce((sum, order) => sum + parseFloat(order.total), 0)

    const last7 = ordersBetween(dayStart(-6), dayStart(1))
    const prior7 = ordersBetween(dayStart(-13), dayStart(-6))
    const last30 = ordersBetween(dayStart(-29), dayStart(1))
    lines.push(
      `Revenue: last 7 days ${money(total(last7))} across ${count(last7.length)} orders (prior 7 days ${money(total(prior7))}); last 30 days ${money(total(last30))} across ${count(last30.length)} orders`,
    )

    const byChannel = new Map<string, Array<{ total: string }>>()
    for (const order of last30) byChannel.set(order.salesChannel, [...(byChannel.get(order.salesChannel) ?? []), order])
    if (byChannel.size > 1) {
      const rows = [...byChannel].map(([name, orders]) => ({ name, sum: total(orders), orders: orders.length })).sort((a, b) => b.sum - a.sum)
      lines.push(`Revenue by sales channel (30 days): ${rows.map(({ name, sum, orders }) => `${name} ${money(sum)} (${count(orders)} orders)`).join(', ')}`)
    }

    const awaitingFulfilment = commerce.orders.filter(commerce.isToSend).length
    const paymentIssues = commerce.orders.filter((order) =>
      ['Pending', 'Requires Action', 'Not Paid'].includes(order.paymentStatus),
    ).length
    const returns = commerce.orders.filter((order) => order.fulfillmentStatus === 'Return Requested' && orderStatusOf(order) !== 'Refunded').length
    lines.push(
      `Orders needing action (all listed in Sales Orders): ${count(awaitingFulfilment)} awaiting fulfilment, ${count(paymentIssues)} with payment pending, ${count(returns)} return requests`,
    )

    // The same tally of order lines and the same 30 days as the dashboard's "Sales by product name" widget.
    if (last30.length) {
      const topSellers = productSales(last30).filter((row) => row.name !== OTHER_PRODUCTS).slice(0, 3)
      lines.push(`Top sellers (30 days): ${topSellers.map((row) => `${row.name} ${money(row.value)}`).join(', ')}`)
    }

    const activeProducts = commerce.products.filter((product) => product.status !== 'Archived')
    const lowStock = lowOnStock(commerce.products)
    const outOfStock = activeProducts.filter((product) => product.inventory === 0)
    // A product counts all its variants together here, each SKU for itself on the Inventory page an answer
    // links to: with both counts, and what each one counts, an answer cannot pass one off as the other.
    const skus = (status: string) => count(commerce.inventory.filter((item) => item.status === status).length)
    const lowSkuProducts = new Set(commerce.inventory.filter((item) => item.status === 'Low Stock').map((item) => /^product-(\d+)-/.exec(String(item.id))?.[1] ?? item.id)).size
    lines.push(
      `Catalog: ${count(activeProducts.length)} products; products low on stock (<${LOW_STOCK_THRESHOLD} units over all variants): ${
        lowStock.length
          ? `${count(lowStock.length)}: ` + lowStock.slice(0, 3).map((product) => `${product.name} (${product.inventory})`).join(', ') +
            (lowStock.length > 3 ? ` +${lowStock.length - 3} more` : '')
          : 'none'
      }; products out of stock: ${count(outOfStock.length)}. The Inventory page counts SKUs, each variant on its own: ${skus('Low Stock')} SKUs low, across ${count(lowSkuProducts)} products, ${skus('Out of Stock')} out of stock. The two low counts are different lists: never say one is made of the other or belongs to it. Always say whether a stock count is products or SKUs, and give both low counts when sending the merchant to Inventory`,
    )

    const subscribed = contacts.contacts.filter((contact) => contact.status === 'Subscribed').length
    const segmentNames = contacts.segments.slice(0, 3).map((segment) => `${segment.name} (${count(segment.count)})`)
    lines.push(
      `Contacts: ${count(contacts.contacts.length)} total, ${count(subscribed)} subscribed; ${count(contacts.segments.length)} segments incl. ${segmentNames.join(', ')}`,
    )

    const sentCampaigns = campaigns.campaigns
      .filter((campaign) => hasResults(campaign) && campaign.sentDate)
      .sort((a, b) => (b.sentDate ?? '').localeCompare(a.sentDate ?? ''))
    const last = sentCampaigns[0]
    if (last) {
      const m = last.metrics
      lines.push(
        `Last campaign: "${last.name}" sent ${last.sentDate} to ${last.listName} — ${count(m.sent)} sent, open rate ${Math.round(openRate(m))}%, click rate ${Math.round(clickRate(m))}%, revenue ${money(m.revenue)}`,
      )
      if (sentCampaigns.length > 1) {
        // The same average the Email Campaigns page and the dashboards show (src/marketing/campaignRates.ts).
        const avgOpen = averageRate(sentCampaigns.map((c) => c.metrics), openRate)
        lines.push(`Campaign average open rate (${count(sentCampaigns.length)} sent): ${Math.round(avgOpen)}%`)
      }
    }

    const activeJourneys = campaigns.journeys.filter((journey) => journey.status === 'Active')
    lines.push(
      `Journeys: ${count(activeJourneys.length)} active of ${count(campaigns.journeys.length)}${
        activeJourneys.length ? ` (${activeJourneys.slice(0, 3).map((journey) => journey.name).join(', ')})` : ''
      }`,
    )

    lines.push(`Sending domain: ${guide.completed['sending-domain'] ? 'verified' : 'NOT verified (emails may land in spam)'}`)
    return lines
  })

  const contextBlock = computed(() => {
    const account = accountsStore.activeAccount
    const lines: string[] = []

    lines.push(`Current page: ${humanizeRouteName(route.name)}`)
    lines.push(`Account: ${account.name}`)
    lines.push(`Subscribed clouds: ${account.subscriptions.join(', ')}`)

    if (plg.isTrial) {
      lines.push(
        plg.isExpired
          ? 'Plan: free trial — EXPIRED (upgrade required to keep building)'
          : `Plan: free trial — ${plg.daysLeft} day${plg.daysLeft === 1 ? '' : 's'} left`,
      )
    } else {
      const tiers = Object.entries(plg.active.tiers)
        .filter(([, tier]) => tier)
        .map(([cloud, tier]) => `${cloud} ${tier}`)
      if (tiers.length) lines.push(`Plan: paid — ${tiers.join(', ')}`)
      if (plg.trialClouds.length) lines.push(`Still on the free trial: ${plg.trialClouds.join(', ')} — ${plg.daysLeft} day${plg.daysLeft === 1 ? '' : 's'} left`)
    }

    // Guided-setup grounding — lets Gemini anchor open questions to where the
    // merchant is in onboarding (PLG-journey accounts with work left only).
    if (plg.hasExplicitState && !guide.allResolved) {
      const next = guide.taskById(guide.nextTaskId)
      const goalPart = guide.goal ? `goal = ${guide.goal}; ` : ''
      const nextPart = next ? `; next task: "${next.title}" (about ${next.minutes} min)` : ''
      lines.push(`Setup guide: ${goalPart}${guide.doneCount} of ${guide.totalCount} tasks done${nextPart}`)
      // Only a session this merchant STARTED on THIS account — `activeSession` is whichever account the
      // setup store was last pointed at, which after an account switch is not this one.
      const session = setup.activeSession
      if (session && setup.isEngagedFor(account.id)) {
        const current = guide.taskById(session.currentTaskId)
        lines.push(
          `Da Vinci guided setup session: stage ${session.stage}${current ? `, guiding "${current.title}"` : ''}`,
        )
      }
    }

    const accountId = String(route.params.accountId ?? account.id)
    const dashboardId = route.params.dashboardId ? String(route.params.dashboardId) : undefined
    const dashboard =
      (route.name === 'Dashboard' || route.name === 'DashboardDetail')
        ? (dashboardsStore.getDashboardById(accountId, dashboardId) ?? dashboardsStore.getDefaultDashboard(accountId))
        : null
    if (dashboard) {
      lines.push(`Viewing dashboard: "${dashboard.name}" with ${dashboard.widgets.length} widgets`)
    }

    lines.push('Store snapshot (live, cite freely):')
    lines.push(...storeSnapshot.value.map((line) => `- ${line}`))

    return lines.join('\n')
  })

  return { contextBlock }
}
