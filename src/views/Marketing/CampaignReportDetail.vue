<script setup lang="ts">
import { averageRate, clickRate as clickRateOf, clickToOpenRate, delivered as deliveredOf, deliveryRate as deliveryRateOf, formatRate, openRate as openRateOf } from '@/marketing/campaignRates'
import { providerRows, shareOut } from '@/marketing/campaignShares'
import { hasResults as countsInRates, sentence } from '@/marketing/campaignRules'
import type { EmailBlock } from '@/marketing/emailBlocks'
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useCommerceStore } from '@/stores/useCommerce'
import { useContentStore } from '@/stores/useContent'
import EmailThumb from '@/components/marketing/EmailThumb.vue'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { useToast } from '@/composables/useToast'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrencyCents } from '@/utils/formatCurrency'

const route = useRoute()
const store = useCampaignsStore()
const content = useContentStore()
const commerce = useCommerceStore()
const toast = useToast()

const accountId = computed(() => route.params.accountId as string)
const campaignId = computed(() => Number(route.params.id))
const campaign = computed(() => store.campaigns.find(c => c.id === campaignId.value))

const tab = ref<'dashboard' | 'overlay' | 'isp' | 'details'>('dashboard')

const backTo = computed(() => ({ name: 'CampaignReports', params: { accountId: accountId.value } }))

function pct(part: number, whole: number): number {
  if (!whole) return 0
  return Math.round((part / whole) * 1000) / 10
}
function fmt(n: number): string {
  return n.toLocaleString('en-US')
}
function money(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

// Delivered and the rates come from the one definition every page uses (src/marketing/campaignRates.ts).
const delivered = computed(() => (campaign.value ? deliveredOf(campaign.value.metrics.sent) : 0))

const openRate = computed(() => (campaign.value ? openRateOf(campaign.value.metrics) : 0))
const clickRate = computed(() => (campaign.value ? clickRateOf(campaign.value.metrics) : 0))
const ctor = computed(() => (campaign.value ? clickToOpenRate(campaign.value.metrics) : 0))
const unsubRate = computed(() => (campaign.value ? pct(campaign.value.metrics.unsubscribes, delivered.value) : 0))

// A campaign read on its own says little: its open rate stands beside the average the Email Campaigns list shows.
const averageOpenRate = computed(() => averageRate(store.campaigns.filter(countsInRates).map(c => c.metrics), openRateOf))
const revenuePerEmail = computed(() => (campaign.value && delivered.value ? campaign.value.metrics.revenue / delivered.value : 0))

// How many people were left at each step. The counts live here, the rates in the cards above.
const funnel = computed(() => {
  const c = campaign.value
  if (!c) return []
  return [
    { label: 'Sent', value: c.metrics.sent },
    { label: 'Delivered', value: delivered.value },
    { label: 'Opened', value: c.metrics.opens },
    { label: 'Clicked', value: c.metrics.clicks },
    { label: 'Unsubscribed', value: c.metrics.unsubscribes },
  ]
})

// ── The email it sent: one, or one for each split group's own ──
const emails = computed(() => {
  const c = campaign.value
  if (!c) return []
  const groups = c.config?.splitGroups ?? []
  return content.emailsOf(c).map(item => ({
    id: item.id,
    blocks: item.blocks,
    label: groups.filter(g => g.contentId === item.id).map(g => g.name).join(', '),
    to: { name: 'EmailContentPreview', params: { accountId: accountId.value, id: String(item.id) } },
  }))
})

// 12-hour engagement curve — fixed hourly weights applied to this campaign's totals.
const HOUR_WEIGHTS = [0.02, 0.03, 0.05, 0.09, 0.14, 0.16, 0.13, 0.11, 0.09, 0.07, 0.06, 0.05]
const HOUR_LABELS = ['0h', '2h', '4h', '6h', '8h', '10h', '12h', '14h', '16h', '18h', '20h', '22h']
const timeline = computed(() => {
  const c = campaign.value
  if (!c) return []
  const opens = shareOut(c.metrics.opens, HOUR_WEIGHTS)
  const clicks = shareOut(c.metrics.clicks, HOUR_WEIGHTS)
  return HOUR_LABELS.map((label, i) => ({ label, opens: opens[i]!, clicks: clicks[i]! }))
})
const timelineColumns = computed(() => timeline.value.map(t => ({ label: t.label, value: t.opens, compare: t.clicks })))

// Click overlay: the campaign's clicks shared out over the links its email has. The sample data counts
// clicks and not which link they were on, so a link's share follows from what kind of link it is.
const SAMPLE_LINKS = [
  { label: 'Main button', share: 0.62 },
  { label: 'Products', share: 0.21 },
]
const EVERY_EMAIL = [
  { label: 'View in browser', share: 0.11 },
  { label: 'Unsubscribe', share: 0.06 },
]
const productName = (id: string) => commerce.products.find(p => p.id === Number(id))?.name
function linksIn(blocks: EmailBlock[]) {
  const buttons = blocks.filter(b => b.type === 'button').map(b => `Button: ${b.label}`)
  const products = blocks.flatMap(b => (b.type === 'products' ? b.items.flatMap(id => productName(id) ?? []) : []))
  // What comes first in an email is clicked most.
  const falling = (labels: string[], share: number) => labels.map((label, i) => ({ label, share: share / (i + 1) }))
  return [...falling(buttons, 0.58), ...falling(products, 0.14)]
}
const linkMix = computed(() => {
  const own = emails.value.length === 1 ? linksIn(emails.value[0]!.blocks) : []
  return [...(own.length ? own : SAMPLE_LINKS), ...EVERY_EMAIL].sort((a, b) => b.share - a.share)
})
const links = computed(() => {
  const total = campaign.value?.metrics.clicks ?? 0
  const clicks = shareOut(total, linkMix.value.map(l => l.share))
  return linkMix.value.map((l, i) => ({ label: l.label, clicks: clicks[i]!, share: pct(clicks[i]!, total) }))
})

// ISP delivery split — the campaign's own deliveries and opens, shared out by mailbox provider.
const ispRows = computed(() => (campaign.value ? providerRows(campaign.value.metrics) : []))

const ispHeaders = [
  { title: 'Mailbox provider', key: 'isp' },
  { title: 'Delivered', key: 'delivered', align: 'end' as const },
  { title: 'Share', key: 'deliveredShare', align: 'end' as const },
  { title: 'Opened', key: 'opened', align: 'end' as const },
  { title: 'Open rate', key: 'openRate', align: 'end' as const },
]

/** The report's headline figures as a file. */
function exportCsv() {
  const c = campaign.value
  if (!c) return
  downloadCsv(`campaign-report-${c.id}`, [
    { metric: 'Sent', value: c.metrics.sent },
    { metric: 'Delivered', value: delivered.value },
    { metric: 'Opens', value: c.metrics.opens },
    { metric: 'Open rate', value: `${openRate.value}%` },
    { metric: 'Clicks', value: c.metrics.clicks },
    { metric: 'Click rate', value: `${clickRate.value}%` },
    { metric: 'Unsubscribes', value: c.metrics.unsubscribes },
    { metric: 'Revenue', value: c.metrics.revenue },
  ], [
    { title: 'Metric', value: 'metric' },
    { title: c.name, value: 'value' },
  ])
  toast.success('Campaign report exported')
}

// Nothing has been delivered yet: there is a campaign, but no figures.
const hasResults = computed(() => (campaign.value?.metrics.sent ?? 0) > 0)
const noResults = computed(() => {
  const c = campaign.value
  if (c?.status === 'Sending') return `This campaign started sending on ${c.sentDate}. Deliveries, opens and clicks show here once they come in.`
  if (c?.status === 'Sent') return `This campaign was sent on ${c.sentDate}. Deliveries, opens and clicks show here once they come in.`
  return c?.status === 'Scheduled' ? `This campaign is scheduled for ${c.sentDate}.` : 'This campaign hasn’t been sent yet.'
})

const details = computed(() => {
  const c = campaign.value
  if (!c) return []
  // A sample has no configuration of its own; it was sent with the store's usual details.
  const config = c.config
  const groups = config?.splitGroups ?? []
  const perGroup = (value: (group: (typeof groups)[number]) => string) => groups.map(g => `${g.name}: ${value(g)}`).join(' · ')
  return [
    { label: 'Campaign name', value: c.name },
    { label: 'Audience / list', value: config?.audienceNames?.join(', ') || c.listName },
    ...(config?.audienceContacts ? [{ label: 'Contacts', value: sentence(config.audienceContacts) }] : []),
    { label: 'Sent date', value: c.sentDate ?? 'Not sent yet' },
    { label: 'From name', value: perGroup(g => g.fromName) || (config?.senderName ?? 'Maropost Store') },
    { label: 'From address', value: config?.senderEmail ?? 'hello@maropoststore.com' },
    { label: 'Reply-to', value: config?.replyTo ?? 'support@maropoststore.com' },
    { label: 'Subject line', value: perGroup(g => g.subject) || (config ? config.subject || 'None yet' : c.name) },
  ]
})
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <template v-if="campaign">
      <MpPageHeader :title="campaign.name" :subtitle="`Campaign report · ${campaign.listName}`" :back-to="backTo">
        <template #actions>
          <MpStatusChip :status="campaign.status" type="campaign" size="md" />
          <v-btn variant="flat" color="surface" prepend-icon="download" class="text-none" :disabled="!hasResults" @click="exportCsv">Export</v-btn>
        </template>
        <template #tabs>
          <v-tabs v-model="tab" color="primary" density="comfortable" class="mt-2">
            <v-tab value="dashboard" class="text-none">Dashboard</v-tab>
            <v-tab value="overlay" class="text-none">Click overlay</v-tab>
            <v-tab value="isp" class="text-none">ISP</v-tab>
            <v-tab value="details" class="text-none">Details</v-tab>
          </v-tabs>
        </template>
      </MpPageHeader>

      <div class="flex-grow-1 overflow-y-auto">
        <v-card v-if="!hasResults && tab !== 'details'" flat border rounded="lg">
          <MpEmptyState emphasis="prominent" illustration="empty-reports" title="No results yet" :description="noResults" />
        </v-card>

        <!-- Dashboard -->
        <div v-else-if="tab === 'dashboard'" class="d-flex flex-column gap-5">
          <v-row dense>
            <v-col cols="12" sm="6" md="3">
              <MpKpiCard label="Delivery rate" :value="formatRate(deliveryRateOf(campaign.metrics.sent))"
                :sub-stat="`${unsubRate}% unsubscribed`" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <MpKpiCard label="Open rate" :value="formatRate(openRate)" :sub-stat="`Your average is ${formatRate(averageOpenRate)}`" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <MpKpiCard label="Click rate" :value="formatRate(clickRate)" :sub-stat="`${formatRate(ctor)} of those who opened it`" />
            </v-col>
            <v-col cols="12" sm="6" md="3">
              <MpKpiCard label="Revenue" :value="money(campaign.metrics.revenue)" :sub-stat="`${formatCurrencyCents(revenuePerEmail)} for each email delivered`" />
            </v-col>
          </v-row>

          <div class="crd-body" :class="{ 'crd-body--no-email': !emails.length }">
            <MpWidgetCard class="crd-body__chart" title="Engagement over time" subtitle="Opens and clicks in the 24 hours after it was sent">
              <MpColumnChart :columns="timelineColumns" series-label="Opens" compare-label="Clicks" ariaLabel="Opens and clicks by hours after it was sent" />
            </MpWidgetCard>

            <MpWidgetCard class="crd-body__funnel" title="People at each step">
              <table class="mp-figure-table">
                <thead class="d-sr-only">
                  <tr>
                    <th scope="col">Step</th>
                    <td />
                    <th scope="col">People</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="stage in funnel" :key="stage.label">
                    <th scope="row"><span class="mp-figure-table__name">{{ stage.label }}</span></th>
                    <td class="crd-funnel__bar" aria-hidden="true"><span class="mp-figure-table__bar" :style="{ width: `${pct(stage.value, campaign.metrics.sent)}%` }" /></td>
                    <td class="mp-figure-table__num">{{ fmt(stage.value) }}</td>
                  </tr>
                </tbody>
              </table>
            </MpWidgetCard>

            <MpWidgetCard class="crd-body__email" :title="emails.length > 1 ? 'The emails' : 'The email'">
              <template v-if="emails.length === 1" #actions>
                <v-btn variant="text" color="primary" size="small" class="text-none" :to="emails[0]!.to">Open email</v-btn>
              </template>
              <div v-if="emails.length" class="d-flex flex-column ga-4">
                <div v-for="email in emails" :key="email.id">
                  <div v-if="emails.length > 1" class="d-flex align-center justify-space-between mb-2">
                    <span class="text-body-2 font-weight-medium">{{ email.label }}</span>
                    <v-btn variant="text" color="primary" size="small" class="text-none" :aria-label="`Open the email of ${email.label}`" :to="email.to">Open email</v-btn>
                  </div>
                  <EmailThumb :blocks="email.blocks" size="lg" />
                </div>
              </div>
              <p v-else class="text-body-2 text-medium-emphasis mb-0">Its email is no longer in Email content.</p>
            </MpWidgetCard>
          </div>
        </div>

        <!-- Click overlay -->
        <v-card v-else-if="tab === 'overlay'" flat border rounded="lg" class="pa-5">
          <div class="text-subtitle-2 font-weight-bold mb-1">Link performance</div>
          <div class="text-caption text-medium-emphasis mb-4">Share of total clicks by link</div>
          <div class="d-flex flex-column ga-4">
            <div v-for="link in links" :key="link.label">
              <div class="d-flex justify-space-between text-body-2 mb-1">
                <span class="min-width-0 text-truncate">{{ link.label }}</span>
                <span class="font-weight-medium flex-shrink-0 ml-3">{{ fmt(link.clicks) }} · {{ link.share }}%</span>
              </div>
              <v-progress-linear :aria-label="`${link.label}: ${link.share}% of clicks`" :model-value="link.share" color="primary" height="8" rounded />
            </div>
          </div>
        </v-card>

        <!-- ISP -->
        <v-card v-else-if="tab === 'isp'" flat border rounded="lg" class="overflow-hidden">
          <v-data-table :headers="ispHeaders" :items="ispRows" density="comfortable" hide-default-footer :items-per-page="-1">
            <template #item.delivered="{ item }">{{ fmt(item.delivered) }}</template>
            <template #item.deliveredShare="{ item }">{{ item.deliveredShare }}%</template>
            <template #item.opened="{ item }">{{ fmt(item.opened) }}</template>
            <template #item.openRate="{ item }">
              <span class="font-weight-medium">{{ item.openRate }}%</span>
            </template>
          </v-data-table>
        </v-card>

        <!-- Details -->
        <v-card v-else flat border rounded="lg" class="pa-5">
          <div class="text-subtitle-2 font-weight-bold mb-4">Campaign details</div>
          <v-row>
            <v-col v-for="d in details" :key="d.label" cols="12" sm="6">
              <div class="text-caption text-uppercase text-medium-emphasis font-weight-medium mb-1">{{ d.label }}</div>
              <div class="text-body-2">{{ d.value }}</div>
            </v-col>
          </v-row>
        </v-card>
      </div>
    </template>

    <MpEmptyState
      v-else
      emphasis="prominent"
      illustration="not-found"
      title="Campaign not found"
      description="This campaign report doesn’t exist or hasn’t been sent yet."
      action-label="Back to Campaign Reports"
      action-icon="arrow-left"
      class="my-auto"
      @action="$router.push(backTo)"
    />
  </div>
</template>

<style scoped lang="scss">
/* The email stands beside the results, from the first of them to the last. */
.crd-body {
  display: grid;
  grid-template: 'chart email' auto 'funnel email' 1fr / minmax(0, 1fr) minmax(0, var(--mp-layout-previewPanelWidth));
  gap: var(--mp-space-20);
}

.crd-body__chart { grid-area: chart; }
.crd-body__funnel { grid-area: funnel; }
.crd-body__email { grid-area: email; }

@mixin one-column {
  grid-template: 'chart' auto 'funnel' auto 'email' auto / minmax(0, 1fr);
}

.crd-body--no-email { @include one-column; }

@media (max-width: $mp-layout-breakpointSplit) {
  .crd-body { @include one-column; }
}

/* The bar is the point of this table, so a phone keeps it. */
.crd-funnel__bar {
  width: 60%;
}
</style>
