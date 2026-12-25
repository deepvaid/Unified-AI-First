<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DvPromptCard from '@/components/copilot/DvPromptCard.vue'
import ModuleLandingPage, { type ChildPage } from '@/components/ModuleLandingPage.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import MpSplitButton from '@/components/MpSplitButton.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { averageRate, clickRate, formatRate, openRate } from '@/marketing/campaignRates'
import { hasResults, isWaiting } from '@/marketing/campaignRules'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCampaignsStore, type Campaign } from '@/stores/useCampaigns'
import { useCdpEntitiesStore } from '@/stores/useCdpEntities'
import { useContactsStore } from '@/stores/useContacts'
import { useContentStore } from '@/stores/useContent'
import { useDataJourneysStore } from '@/stores/useDataJourneys'
import { useFormsStore } from '@/stores/useForms'
import { useLandingPagesStore } from '@/stores/useLandingPages'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { shortDate } from '@/utils/displayDate'
import { parseLocalDateKey } from '@/utils/localDate'

const route = useRoute()
const base = computed(() => `/accounts/${route.params.accountId as string}`)

const accounts = useAccountsStore()
const campaigns = useCampaignsStore()
const lists = useCdpEntitiesStore()
const onboarding = useOnboardingStore()
const contacts = useContactsStore()
const forms = useFormsStore()
const landingPages = useLandingPagesStore()
const content = useContentStore()
const dataJourneys = useDataJourneysStore()

const number = (value: number) => value.toLocaleString('en-US')
const money = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`
const plural = (count: number, one: string) => `${number(count)} ${one}${count === 1 ? '' : 's'}`

const createItems = computed(() => [
  { key: 'journey', title: 'Journey', icon: 'route', to: `${base.value}/journeys/new` },
  { key: 'form', title: 'Form', icon: 'clipboard-list', to: `${base.value}/acquisition/forms/select` },
  { key: 'landing-page', title: 'Landing page', icon: 'layout-panel-top', to: `${base.value}/landing_pages/create` },
])

/* ── What went out, and how it did ────────────────────────────── */
const sent = computed(() => campaigns.campaigns.filter((c) => c.status === 'Sent' && hasResults(c)).sort((a, b) => (b.sentDate ?? '').localeCompare(a.sentDate ?? '')))
const results = computed(() => sent.value.slice(0, 6).map((c) => ({ ...c, open: openRate(c.metrics), click: clickRate(c.metrics) })))
const average = computed(() => averageRate(sent.value.map((c) => c.metrics), openRate))
const noResults = computed(() => campaigns.campaigns.some((c) => c.status === 'Sent' || c.status === 'Sending')
  ? { title: 'No results yet', description: 'Opens, clicks and revenue show here once they come in.' }
  : { title: 'Nothing sent yet', description: 'Your first campaign’s results show here.' })

/* ── What goes out next ───────────────────────────────────────── */
const audience = (listName: string) => lists.lists.find((list) => list.name === listName)?.count
/** "Repeats Mon, Thu at 09:00", for a campaign that has no one date. */
function repeats(campaign: Campaign): string | undefined {
  const schedule = campaign.status === 'Recurring' ? campaign.config?.recurring : undefined
  if (campaign.status !== 'Recurring') return undefined
  const when = schedule?.mode === 'repeat-every' ? `every ${schedule.interval.toLowerCase()}` : schedule?.days.join(', ')
  return [when ? `Repeats ${when}` : 'Repeats', schedule?.time && `at ${schedule.time}`].filter(Boolean).join(' ')
}
const upcoming = computed(() => campaigns.campaigns
  .filter((c) => c.status === 'Sending' || isWaiting(c.status))
  .sort((a, b) => Number(isWaiting(a.status)) - Number(isWaiting(b.status)) || (a.sentDate ?? '~').localeCompare(b.sentDate ?? '~'))
  .slice(0, 5)
  .map((c) => {
    const at = c.sentDate ? parseLocalDateKey(c.sentDate) : null
    const people = audience(c.listName)
    return {
      id: c.id,
      name: c.name,
      sending: c.status === 'Sending',
      month: at?.toLocaleDateString('en-US', { month: 'short' }),
      day: at?.getDate(),
      note: repeats(c) ?? (c.status === 'Sending' && c.metrics.sent ? `${number(c.metrics.sent)} sent so far` : `${c.listName}${people ? `, ${number(people)} contacts` : ''}`),
    }
  }))
const drafts = computed(() => campaigns.campaigns.filter((c) => c.status === 'Draft').length)

/* ── Journeys, by how many people are in them now ─────────────── */
const running = computed(() => {
  const rows = campaigns.journeys.filter((j) => j.status === 'Active').map((j) => ({ ...j, now: Math.max(0, j.enrolled - j.completed) })).sort((a, b) => b.now - a.now)
  const most = Math.max(1, ...rows.map((j) => j.now))
  return rows.slice(0, 5).map((j) => ({ ...j, share: `${(j.now / most) * 100}%` }))
})

// With nothing sent, there are no buyers to win back and no campaign to compare.
const prompts = computed(() => sent.value.length
  ? ['Draft a flash sale campaign for my VIP customers', 'Win back customers who haven’t bought in 90 days', 'Which campaign earned the most this month?']
  : ['Draft a welcome email campaign for new customers', 'Create a welcome journey for new subscribers', 'Write five subject lines for a welcome email'])

/** A page's fact, or that there is nothing in it yet. */
const factOf = (count: number, fact: string) => (count ? fact : 'None yet')

const pages = computed<ChildPage[]>(() => [
  { icon: 'mail', title: 'Email campaigns', fact: factOf(campaigns.campaigns.length, `${plural(campaigns.campaigns.length, 'campaign')}, ${plural(drafts.value, 'draft')}`), to: `${base.value}/campaigns` },
  { icon: 'route', title: 'Journeys', fact: factOf(campaigns.journeys.length, `${campaigns.journeys.filter((j) => j.status === 'Active').length} running of ${campaigns.journeys.length}`), to: `${base.value}/journeys` },
  { icon: 'clipboard-list', title: 'Forms', fact: factOf(forms.forms.length, `${forms.forms.filter((f) => f.enabled).length} live of ${forms.forms.length}`), to: `${base.value}/acquisition/forms` },
  { icon: 'layout-panel-top', title: 'Landing pages', fact: factOf(landingPages.pages.length, plural(landingPages.pages.length, 'page')), to: `${base.value}/landing_pages` },
  { icon: 'file-text', title: 'Email content', fact: factOf(content.activeItems.length, plural(content.activeItems.length, 'email')), to: `${base.value}/contents` },
  { icon: 'database', title: 'Data journeys', fact: factOf(dataJourneys.dataJourneys.length, plural(dataJourneys.dataJourneys.length, 'journey')), to: `${base.value}/data_journeys` },
  { icon: 'bar-chart-3', title: 'Campaign reports', fact: factOf(sent.value.length, `${sent.value.length} with results`), to: `${base.value}/reports` },
])

/* ── Setup, until it is done ──────────────────────────────────── */
const setup = computed(() => {
  const steps = [
    { title: 'Verify your sending domain', done: !!onboarding.completed['sending-domain'], to: `${base.value}/settings/dns-setup` },
    { title: 'Add a contact list', done: contacts.lists.length > 0, to: `${base.value}/lists` },
    { title: 'Send your first campaign', done: campaigns.campaigns.some((c) => c.status === 'Sent'), to: `${base.value}/campaigns/new` },
    { title: 'Start a welcome journey', done: campaigns.journeys.some((j) => j.status === 'Active' && /welcome/i.test(j.name)), to: `${base.value}/journeys` },
  ]
  return { done: steps.filter((step) => step.done).length, total: steps.length, next: steps.find((step) => !step.done) }
})
</script>

<template>
  <ModuleLandingPage title="Marketing" description="What went out, how it did, and what goes out next." pages-title="Everything in Marketing" :child-pages="pages">
    <template #actions>
      <MpSplitButton label="Create" icon="plus" :items="createItems" menu-label="Create a journey, form or landing page" />
      <v-btn color="primary" variant="flat" prepend-icon="send" :to="`${base}/campaigns/new`">New Campaign</v-btn>
    </template>

    <MpProgressCard v-if="setup.next" title="Finish setting up Marketing" :caption="`Next: ${setup.next.title}`" :done="setup.done" :total="setup.total" action-label="Do this step" :to="setup.next.to" />

    <div class="mp-landing-row">
      <MpWidgetCard title="Latest sends" :subtitle="sent.length ? `Your average open rate is ${formatRate(average)}` : undefined">
        <template #actions><v-btn variant="text" color="primary" size="small" :to="`${base}/campaigns`">All campaigns</v-btn></template>
        <table v-if="results.length" class="mp-figure-table">
          <thead>
            <tr>
              <th scope="col">Campaign</th>
              <th scope="col" class="mp-figure-table__bar-cell"><span class="d-sr-only">Open rate, drawn</span></th>
              <th scope="col" class="mp-figure-table__num">Opened</th>
              <th scope="col" class="mp-figure-table__num mp-figure-table__extra">Clicked</th>
              <th scope="col" class="mp-figure-table__num">Revenue</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in results" :key="c.id">
              <th scope="row">
                <RouterLink :to="`${base}/campaigns/${c.id}/report`" class="mp-link mp-figure-table__name">{{ c.name }}</RouterLink>
                <span class="mp-figure-table__note">{{ shortDate(c.sentDate!) }} · {{ number(c.metrics.sent) }} sent</span>
              </th>
              <td class="mp-figure-table__bar-cell" aria-hidden="true">
                <span class="marketing-rate"><span class="mp-figure-table__bar" :style="{ width: `${c.open}%` }" /><span class="marketing-rate__average" :style="{ insetInlineStart: `${average}%` }" /></span>
              </td>
              <td class="mp-figure-table__num">{{ formatRate(c.open) }}</td>
              <td class="mp-figure-table__num mp-figure-table__extra">{{ formatRate(c.click) }}</td>
              <td class="mp-figure-table__num"><strong>{{ money(c.metrics.revenue) }}</strong></td>
            </tr>
          </tbody>
        </table>
        <MpEmptyState v-else icon="mail" :title="noResults.title" :description="noResults.description" />
      </MpWidgetCard>

      <MpWidgetCard title="Going out next">
        <MpListRow v-for="c in upcoming" :key="c.id" variant="divided" :to="`${base}/campaigns`" :title="c.name" :subtitle="c.note">
          <template #lead>
            <span class="marketing-date">
              <v-icon v-if="c.sending" size="18" color="primary">send</v-icon>
              <v-icon v-else-if="!c.day" size="18">repeat</v-icon>
              <template v-else><span class="marketing-date__month">{{ c.month }}</span><span class="marketing-date__day">{{ c.day }}</span></template>
            </span>
          </template>
          <template v-if="c.sending" #trailing><MpStatusChip status="Sending" type="campaign" size="sm" /></template>
        </MpListRow>
        <p v-if="!upcoming.length" class="text-body-2 text-medium-emphasis mb-0">Nothing is scheduled.</p>
        <template v-if="drafts" #footer>
          <RouterLink :to="`${base}/campaigns`" class="mp-link text-body-2">{{ plural(drafts, 'draft') }} to finish</RouterLink>
        </template>
      </MpWidgetCard>
    </div>

    <div class="mp-landing-row">
      <MpWidgetCard title="Journeys running" :subtitle="running.length ? 'By how many people are in them now' : undefined">
        <template #actions><v-btn variant="text" color="primary" size="small" :to="`${base}/journeys`">All journeys</v-btn></template>
        <table v-if="running.length" class="mp-figure-table">
          <thead>
            <tr>
              <th scope="col">Journey</th>
              <th scope="col" class="mp-figure-table__bar-cell"><span class="d-sr-only">People in it now, drawn</span></th>
              <th scope="col" class="mp-figure-table__num">In it now</th>
              <th scope="col" class="mp-figure-table__num mp-figure-table__extra">Finished</th>
              <th scope="col" class="mp-figure-table__num">Revenue</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="j in running" :key="j.id">
              <th scope="row">
                <RouterLink :to="`${base}/journeys/${j.id}/journey-builder`" class="mp-link mp-figure-table__name">{{ j.name }}</RouterLink>
                <span class="mp-figure-table__note">Starts on: {{ j.trigger }}</span>
              </th>
              <td class="mp-figure-table__bar-cell" aria-hidden="true"><span class="mp-figure-table__bar" :style="{ width: j.share }" /></td>
              <td class="mp-figure-table__num">{{ number(j.now) }}</td>
              <td class="mp-figure-table__num mp-figure-table__extra">{{ number(j.completed) }}</td>
              <td class="mp-figure-table__num"><strong>{{ money(j.revenue) }}</strong></td>
            </tr>
          </tbody>
        </table>
        <MpEmptyState v-else icon="route" title="No journey is running" description="Switch one on and the people in it show here." />
      </MpWidgetCard>

      <DvPromptCard v-if="accounts.hasSubscription('davinci')" :prompts="prompts" />
    </div>
  </ModuleLandingPage>
</template>

<style scoped>
/* A send's open rate on a track, with a tick where the average sits. */
.marketing-rate {
  position: relative;
  display: block;
  border-radius: var(--mp-radius-4);
  background: var(--surface-secondary);
}

.marketing-rate__average {
  position: absolute;
  inset-block: calc(-1 * var(--mp-space-4));
  width: var(--mp-space-2);
  background: var(--on-surface);
}

/* The day a campaign goes out, as a calendar leaf. */
.marketing-date {
  display: grid;
  place-items: center;
  align-content: center;
  width: var(--mp-space-40);
  height: var(--mp-space-40);
  border: 1px solid var(--border-default);
  border-radius: var(--mp-radius-8);
  line-height: 1.1;
}

.marketing-date__month {
  font-size: var(--mp-fontSize-10);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--neg-ink);
}

.marketing-date__day {
  font-size: var(--mp-fontSize-15);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
