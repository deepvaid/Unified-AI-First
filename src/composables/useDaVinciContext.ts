import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useContactsStore } from '@/stores/useContacts'
import { useDashboardsStore } from '@/stores/useDashboards'
import { OTHER_PRODUCTS, productSales } from '@/stores/dashboards/productMix'
import { useDaVinciSetupStore } from '@/stores/useDaVinciSetup'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { usePlgStore } from '@/stores/usePlg'
import { useRbacStore } from '@/stores/useRbac'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { isUnpaid, owedOn } from '@/b2b/invoices'
import { formatMoney } from '@/maropay/money'
import { STATUS_LABELS, statusCounts } from '@/subscriptions/contracts'
import { localDateKey, parseLocalDateKey } from '@/utils/localDate'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDaVinciToday } from '@/composables/useDaVinciToday'
import { LOW_STOCK_THRESHOLD, lowOnStock } from '@/davinci/today'
import { averageRate, clickRate, openRate } from '@/marketing/campaignRates'
import { hasResults, isWaiting } from '@/marketing/campaignRules'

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

const money = (value: number) =>
  value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const count = (value: number) => value.toLocaleString('en-US')

export function useDaVinciContext() {
  const route = useRoute()
  const accountsStore = useAccountsStore()
  const dashboardsStore = useDashboardsStore()
  const contacts = useContactsStore()
  const campaigns = useCampaignsStore()
  const plg = usePlgStore()
  const guide = useOnboardingStore()
  const setup = useDaVinciSetupStore()
  const due = useDaVinciToday()
  const rbac = useRbacStore()
  /** What is in this account: one someone signed up for has none of the demo company's records. */
  const records = useAccountRecords(() => String(route.params.accountId ?? accountsStore.activeId))

  /** The merchant's store, in a dozen lines the model may cite as fact. */
  const storeSnapshot = computed(() => {
    const lines: string[] = []
    // Calendar days in local time — the same windows as the revenue card and the dashboard KPIs, so the
    // model and the card can never quote different "last 7 days" figures.
    const today = new Date()
    const dayStart = (offset: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset).getTime()
    const orderTime = (order: { date?: string }) => parseLocalDateKey(order.date).getTime()
    const ordersBetween = (from: number, to: number) =>
      records.orders.value.filter((order) => {
        const ts = orderTime(order)
        return ts >= from && ts < to
      })
    const total = (orders: Array<{ total: string }>) => orders.reduce((sum, order) => sum + parseFloat(order.total), 0)

    const last7 = ordersBetween(dayStart(-6), dayStart(1))
    const prior7 = ordersBetween(dayStart(-13), dayStart(-6))
    const last30 = ordersBetween(dayStart(-29), dayStart(1))
    if (!records.orders.value.length) lines.push('Orders: none yet. There is no revenue, no best seller and nothing to ship: say so, and give no figure')
    else lines.push(
      `Revenue: last 7 days ${money(total(last7))} across ${count(last7.length)} orders (prior 7 days ${money(total(prior7))}); last 30 days ${money(total(last30))} across ${count(last30.length)} orders`,
    )

    const byChannel = new Map<string, Array<{ total: string }>>()
    for (const order of last30) byChannel.set(order.salesChannel, [...(byChannel.get(order.salesChannel) ?? []), order])
    if (byChannel.size > 1) {
      const rows = [...byChannel].map(([name, orders]) => ({ name, sum: total(orders), orders: orders.length })).sort((a, b) => b.sum - a.sum)
      lines.push(`Revenue by sales channel (30 days): ${rows.map(({ name, sum, orders }) => `${name} ${money(sum)} (${count(orders)} orders)`).join(', ')}`)
    }

    if (records.orders.value.length) lines.push(
      `Orders needing action (all listed in Sales Orders): ${count(due.toSend.value)} awaiting fulfilment, ${count(due.paymentDue.value)} with payment pending, ${count(due.returns.value)} return requests`,
    )

    // The same tally of order lines and the same 30 days as the dashboard's "Sales by product name" widget.
    if (last30.length) {
      const topSellers = productSales(last30).filter((row) => row.name !== OTHER_PRODUCTS).slice(0, 3)
      lines.push(`Top sellers (30 days): ${topSellers.map((row) => `${row.name} ${money(row.value)}`).join(', ')}`)
    }

    const activeProducts = records.products.value.filter((product) => product.status !== 'Archived')
    const lowStock = lowOnStock(records.products.value)
    const outOfStock = activeProducts.filter((product) => product.inventory === 0)
    // One count of each, by product. With the Inventory page's own counts beside them, by size and color, "16 SKUs out
    // of stock" was told as "16 products".
    const few = (products: typeof lowStock, name: (product: (typeof lowStock)[number]) => string) =>
      products.length ? `${count(products.length)}: ${products.slice(0, 3).map(name).join(', ')}${products.length > 3 ? ` +${products.length - 3} more` : ''}` : 'none'
    lines.push(
      `Catalog: ${count(activeProducts.length)} products; products low on stock (<${LOW_STOCK_THRESHOLD} units over all variants): ${few(lowStock, (product) => `${product.name} (${product.inventory})`)}; products out of stock: ${few(outOfStock, (product) => product.name)}. The Inventory page lists every size and color on its own, so it shows more lines than there are products. ${records.own.value ? 'No page splits revenue by product or category. The dashboard only counts products, orders, sales and contacts: it has no charts and no best sellers' : 'No page splits revenue by product or category; the dashboard\'s Sales by product name widget shows the best sellers'}`,
    )

    const subscribed = records.contacts.value.filter((contact) => contact.status === 'Subscribed').length
    const segmentNames = contacts.segments.slice(0, 3).map((segment) => `${segment.name} (${count(segment.count)})`)
    lines.push(`Contacts: ${count(records.contacts.value.length)} total, ${count(subscribed)} subscribed${contacts.segments.length ? `; ${count(contacts.segments.length)} segments incl. ${segmentNames.join(', ')}` : '; no segments yet'}`)
    const domain = `Sending domain: ${guide.completed['sending-domain'] ? 'verified' : 'NOT verified (emails may land in spam)'}`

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

    const scheduled = campaigns.campaigns.filter(({ status }) => isWaiting(status)).sort((a, b) => (a.sentDate ?? '').localeCompare(b.sentDate ?? ''))
    if (scheduled.length) lines.push(`Scheduled campaigns: ${count(scheduled.length)} (${scheduled.slice(0, 4).map(({ name, sentDate }) => `"${name}"${sentDate ? ` on ${sentDate}` : ''}`).join(', ')})`)

    const activeJourneys = campaigns.journeys.filter((journey) => journey.status === 'Active')
    const pausedJourneys = campaigns.journeys.filter((journey) => journey.status === 'Paused')
    lines.push(
      `Journeys: ${count(activeJourneys.length)} active of ${count(campaigns.journeys.length)}${
        activeJourneys.length ? ` (${activeJourneys.slice(0, 3).map((journey) => journey.name).join(', ')})` : ''
      }${pausedJourneys.length ? `; paused: ${pausedJourneys.slice(0, 3).map((journey) => journey.name).join(', ')}` : ''}`,
    )

    lines.push(domain)
    return lines
  })

  /** What a plan or a role leaves out is not told either: the advisor would pass it on. */
  const may = (permission: string) => rbac.effectivePermissions(rbac.currentUserId).has(permission)
  const shop = () => accountsStore.hasAnySubscription(['commerce', 'retail'])
  const HIDES: Array<{ line: RegExp; what: string; shown: () => boolean }> = [
    { line: /^Orders needing action/, what: 'orders', shown: () => shop() && may('commerce.orders.view') },
    { line: /^Catalog/, what: 'products or stock', shown: () => shop() && may('commerce.products.view') },
    // The dashboards show these to whoever may open a dashboard.
    { line: /^(?:Revenue|Top sellers)/, what: 'store revenue', shown: () => shop() && (may('commerce.orders.view') || may('platform.dashboards.view')) },
    { line: /^Contacts/, what: 'contacts', shown: () => may('marketing.audience.view') },
    { line: /^(?:Last campaign|Campaign average|Scheduled campaigns|Sending domain)/, what: 'campaigns', shown: () => may('marketing.campaigns.view') },
    { line: /^Journeys/, what: 'journeys', shown: () => may('marketing.journeys.view') },
  ]
  /** Subscriptions, applications and what companies owe, for whoever may see them. Without these the advisor guessed. */
  function businessLines(): string[] {
    const today = localDateKey(new Date())
    const lines: string[] = []
    if (shop() && may('commerce.orders.view') && records.subscriptions.value.length) {
      const states = statusCounts(records.subscriptions.value)
      lines.push(`Subscriptions: ${count(records.subscriptions.value.length)} (${STATUS_LABELS.filter((status) => states[status]).map((status) => `${count(states[status])} ${status.toLowerCase()}`).join(', ')}; listed in Subscribers)`)
    }
    if (!accountsStore.hasSubscription('commerce') || !may('commerce.wholesale.view')) return lines
    const pending = records.tradeApplications.value.filter(({ status }) => status === 'Pending').length
    if (pending) lines.push(`Applications for a business account that wait for an answer: ${count(pending)} (listed in Business Applications)`)
    const unpaid = records.tradeInvoices.value.filter(isUnpaid)
    if (records.tradeInvoices.value.length) {
      const owed = unpaid.map((invoice) => `${useTradeAccountsStore().companyById(invoice.companyId)?.name ?? invoice.number} owes ${formatMoney(owedOn(invoice))}${invoice.due < today ? ', overdue' : ''}`)
      lines.push(`Trade invoices that are not paid: ${unpaid.length ? `${count(unpaid.length)} (${owed.slice(0, 8).join('; ')}${owed.length > 8 ? '; and more' : ''})` : 'none'}. What a company has paid is in Invoices, and not in this block`)
    }
    return lines
  }
  const mayTell = (line: string) => !HIDES.some((part) => part.line.test(line) && !part.shown())

  const contextBlock = computed(() => {
    const account = accountsStore.activeAccount
    const lines: string[] = []

    lines.push(`Current page: ${humanizeRouteName(route.name)}`)
    // Its number alone: what a customer wrote is not told to the advisor.
    const ticketId = route.name === 'TicketDetail' ? route.params.id : route.name === 'Tickets' ? route.query.selected : undefined
    if (ticketId && /^\d+$/.test(String(ticketId))) lines.push(`Open on this page: support ticket #${String(ticketId)}`)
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

    const tickets = due.rows.value.find(({ id }) => id === 'toAnswer')
    // Without either there is nothing to call done.
    if (!due.counts.value) lines.push('Waiting today: this account has no orders and no tickets that this person sees, so nothing was counted. Never say that everything is clear, done or up to date')
    lines.push(...businessLines())
    if (tickets) lines.push(`Support tickets: ${count(tickets.count)} new or open (listed in Tickets), and ${count(due.unanswered.value)} of them wait for an answer`)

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
    lines.push(...storeSnapshot.value.filter(mayTell).map((line) => `- ${line}`))
    const hidden = HIDES.filter(({ shown }) => !shown())
    if (hidden.length) lines.push(`- This person cannot open ${hidden.map(({ what }) => what).join(', ')} in this account: say so when asked for them`)

    return lines.join('\n')
  })

  return { contextBlock }
}
