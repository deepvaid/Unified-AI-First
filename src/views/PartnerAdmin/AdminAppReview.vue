<script setup lang="ts">
// Reviewing one app: what the review agent found, the checks it left to a person, and the listing a store will
// read. Moved on from here: start testing, approve, or ask the partner for changes. Freezing it and putting it back are
// asked for here, and decided on Approvals. Once live, what it brings in. The rules are src/partners/maropost.ts and approvals.ts.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import TakeAwayDialog from './TakeAwayDialog.vue'
import { useNewButton } from './useNewButton'
import MpAlert from '@/components/MpAlert.vue'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpDialog from '@/components/MpDialog.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerAppListing from '@/components/partners/PartnerAppListing.vue'
import PartnerLeaveQuestion from '@/components/partners/PartnerLeaveQuestion.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerSayDialog from '@/components/partners/PartnerSayDialog.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { setPageTitle } from '@/composables/usePageTitle'
import { useToast } from '@/composables/useToast'
import { TOO_LATE, appTopic, approveBy, canFreeze, forStores } from '@/partners/approvals'
import { agentChecks, appSlug, payingAt, payingText, storesText, storesWith } from '@/partners/apps'
import { canApprove, checkState, reviewStart, suggestedRequests } from '@/partners/maropost'
import { typesText } from '@/partners/model'
import { soldBy } from '@/partners/earnings'
import { shareText, small } from '@/partners/rates'
import { searchBehind } from '@/partners/visitor'
import { salesOf } from '@/partners/reports'
import { appSteps } from '@/partners/steps'
import { shownStatus } from '@/partners/suspension'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

const route = useRoute()
const router = useRouter()
/** The list it was opened from, with its tab and month. */
const back = searchBehind(window.history.state?.back, '/partner-admin/apps') ?? { name: 'PartnerAdminApps' }
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const { xs } = useDisplay()

// A draft is the partner's own: nobody at Maropost reads it before it is sent.
const made = computed(() => {
  const one = admin.madeApp(String(route.params.appId))
  return one && one.app.status !== 'Draft' ? one : undefined
})
const app = computed(() => made.value?.app)
if (!app.value) setPageTitle('App not found')
const company = computed(() => made.value?.company)
const partnerRoute = computed(() => ({ name: 'PartnerAdminPartner', params: { companyId: company.value?.id } }))

/** What a person has to see comes first. */
const checks = computed(() => {
  const one = app.value
  return one ? agentChecks(one).map((check) => ({ ...check, state: checkState(one, check) })).sort((a, b) => Number(b.result === 'person') - Number(a.result === 'person')) : []
})
const passed = computed(() => checks.value.filter((check) => check.state === 'passed').length)
const testing = computed(() => app.value?.status === 'In review')
const left = computed(() => checks.value.filter((check) => check.state === 'waiting').length)
const steps = computed(() => (app.value ? appSteps(app.value, calendarDay, 'maropost', !!company.value?.suspended) : []))
const openToChanges = computed(() => app.value?.status === 'Submitted' || testing.value)

/** After a decision made here: on to the next that waits. */
const decided = ref(false)
const next = computed(() => admin.nextAfter('apps', app.value?.id ?? ''))
const { fresh, press } = useNewButton()
function begin() {
  if (!app.value) return
  admin.beginTesting(app.value.id)
  press()
  toast.success(`You are testing ${app.value.name}.`)
}
function approve() {
  if (!app.value) return
  admin.approve(app.value.id)
  decided.value = true
  press()
  toast.success(`${app.value.name} is approved. ${company.value?.name} chooses when it goes live.`)
}

/* ── Frozen, or on its way there ── */
const freezing = ref(false)
const request = computed(() => (app.value ? admin.openRequest(appTopic(app.value.id)) : undefined))
const froze = computed(() => (app.value?.frozen ? admin.takenAway(appTopic(app.value.id)) : undefined))
/** The last try to put it back, when a second person said no. */
const refused = computed(() => (app.value?.frozen ? admin.declinedAgain(appTopic(app.value.id))?.answer : undefined))
/** A request waits for a second person: what that means until then. */
const notice = computed(() => {
  if (!request.value || !company.value) return null
  const { id, what, urgent, by } = request.value
  const who = admin.nameOf(by, true)
  if (what === 'unfreeze') return { title: `${who} asked to unfreeze this app`, text: 'A second person has to approve it. Until then it stays frozen.' }
  const due = calendarDay(approveBy(request.value))
  if (urgent && admin.lateText('approvals', id)) return { tone: 'warning' as const, title: `${who} froze this app at once`, text: `No second person has approved it yet. It was due by ${due}.` }
  return urgent
    ? { title: `${who} froze this app at once`, text: `A second person still has to approve it, by ${due}.` }
    : { title: `${who} asked to freeze this app`, text: `A second person has to approve it. Until then nothing changes, and ${company.value.name} does not know.` }
})
const unfreezing = ref(false)
function unfreeze(why: string) {
  const asked = app.value && admin.askToUnfreeze(app.value.id, why)
  if (asked) void router.push({ name: 'PartnerAdminApprovals', query: { open: asked } })
  else toast.warning(TOO_LATE)
}
const sendingBack = ref(false)
function sendBack(fix: string) {
  if (!app.value) return
  if (!admin.sayNotFixed(app.value.id, fix)) return toast.warning(TOO_LATE)
  decided.value = true
  toast.success(`Sent to ${company.value?.name}.`)
}

/* ── What it brings in, once it was live ── */
const statements = computed(() => admin.accounts.find((account) => account.company.id === company.value?.id)?.statements ?? [])
const sales = computed(() => {
  const one = app.value
  const last = statements.value[statements.value.length - 1]
  if (!one || !last || !company.value || !one.events.some((event) => event.status === 'Live')) return null
  const [now, year] = [salesOf(one.id, [last]), salesOf(one.id, statements.value)]
  const stores = storesWith(one)
  const terms = network.termsIn(company.value.id)(last.month.key)
  const record = network.recordOf(company.value.id)
  return {
    value: formatCurrency(now.sales),
    caption: one.held ? `stopped for ${storesText(stores)}`
      : !stores ? 'no store has it yet'
        : payingAt(one) ? `paid by ${payingText(one)} in ${last.month.label}` : `from ${storesText(stores)}, ${stores === 1 ? '' : 'all '}on the free plan`,
    chart: year.sales ? statements.value.map((month) => ({ label: month.month.label, axis: month.month.short, value: salesOf(one.id, [month]).sales })) : [],
    note: `We keep ${small(shareText(terms))}${network.ownIn(company.value.id)?.share === undefined ? '' : ', by the partner’s own terms'}. All apps of ${company.value.name} have sold for ${formatCurrency(soldBy(record))} so far.`,
    stats: year.sales ? [
      { label: 'Our share', value: formatCurrency(now.share) },
      { label: 'To the partner', value: formatCurrency(now.sales - now.share) },
      { label: 'Last 12 months', value: formatCurrency(year.sales) },
    ] : [],
  }
})

/* ── Ask for changes ── */
const asking = ref(false)
const picked = ref<string[]>([])
const own = ref('')
watch(asking, (open) => {
  if (!open) return
  picked.value = []
  own.value = ''
})
const suggestions = computed(() => (app.value ? suggestedRequests(app.value) : []))
/** One thing a line. */
const texts = computed(() => [...picked.value, ...own.value.split('\n')].map((text) => text.trim()).filter(Boolean))
function ask() {
  if (!app.value) return
  admin.requestChanges(app.value.id, texts.value)
  asking.value = false
  decided.value = true
  toast.success(`Sent to ${company.value?.name}.`)
}
</script>

<template>
  <v-card v-if="!app || !company" flat border rounded="lg">
    <MpEmptyState icon="blocks" title="No app to review here" description="It may have been deleted, or the partner has not sent it yet." action-label="See all apps" @action="router.push({ name: 'PartnerAdminApps' })" />
  </v-card>

  <div v-else class="d-flex flex-column gap-5">
    <MpPageHeader :title="app.name" :subtitle="[company.name, `Sent ${calendarDay(reviewStart(app, network.today()))}`, admin.lateText('apps', app.id)].filter(Boolean).join(' · ')" :back-to="back">
      <template #title-append><MpStatusChip :status="shownStatus(app.status, company.suspended)" type="partner" /></template>
      <template #actions>
        <v-btn v-if="openToChanges" variant="outlined" class="text-none" @click="asking = true">Ask for changes</v-btn>
        <v-btn v-if="app.status === 'Submitted'" color="primary" variant="flat" class="text-none" @click="begin">Start testing</v-btn>
        <v-btn v-if="testing" color="primary" variant="flat" prepend-icon="check" class="text-none" :disabled="fresh || !canApprove(app)" @click="approve">Approve</v-btn>
        <v-btn v-if="app.status === 'Live' && !company.suspended" variant="outlined" prepend-icon="store" class="text-none" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }">See it in the app store</v-btn>
        <template v-if="app.frozen && !request">
          <v-btn v-if="app.frozen.told" variant="outlined" class="text-none" @click="sendingBack = true">Ask for changes</v-btn>
          <v-btn :color="app.frozen.told ? 'primary' : undefined" :variant="app.frozen.told ? 'flat' : 'outlined'" class="text-none" @click="unfreezing = true">Ask to unfreeze</v-btn>
        </template>
        <v-btn v-if="decided && next" color="primary" variant="flat" append-icon="arrow-right" class="text-none" :disabled="fresh" :to="{ name: 'PartnerAdminApp', params: { appId: next.id } }">Next: {{ next.name }}</v-btn>
        <v-btn v-else-if="decided" variant="outlined" class="text-none" :disabled="fresh" :to="{ name: 'PartnerAdminApps' }">Back to apps</v-btn>
        <MpRowActionsMenu v-if="canFreeze(app) && !request" ariaLabel="App actions" :itemLabel="app.name">
          <MpMenuItem title="Ask to freeze" icon="snowflake" @click="freezing = true" />
        </MpRowActionsMenu>
      </template>
    </MpPageHeader>

    <div class="pp-split">
      <div class="pp-split__main">
        <MpAlert v-if="company.suspended && app.status === 'Live'" live="off" :title="`${company.name} is suspended`">
          {{ app.held ? 'This app has stopped for its stores, and is out of the app store, until its partner is active again.' : 'This app is out of the app store until its partner is active again.' }}
          <template #actions><v-btn variant="outlined" class="text-none" :to="partnerRoute">See the partner</v-btn></template>
        </MpAlert>
        <MpAlert v-if="request && notice" :tone="notice.tone" live="off" :title="notice.title">
          {{ notice.text }}
          <template #actions><v-btn variant="outlined" class="text-none" :to="{ name: 'PartnerAdminApprovals', query: { open: request.id } }">See the request</v-btn></template>
        </MpAlert>
        <v-card v-if="app.frozen" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">Frozen since {{ calendarDay(app.frozen.on) }}</h2>
          <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
            <div><dt>Why</dt><dd>{{ app.frozen.why }}</dd></div>
            <div><dt>What has to change</dt><dd>{{ app.frozen.fix }}</dd></div>
            <div v-if="app.frozen.told"><dt>{{ company.name }} says</dt><dd>{{ app.frozen.told.note }}</dd></div>
            <div v-if="froze"><dt>Stores that have it</dt><dd>{{ forStores(froze, app, true, !!network.recordOf(company.id).suspended?.stops) }}</dd></div>
            <div v-if="froze?.answer">
              <dt>Who decided</dt>
              <dd>{{ admin.nameOf(froze.by, true) }} asked, {{ admin.nameOf(froze.answer.by) }} approved. <RouterLink :to="{ name: 'PartnerAdminApprovals', query: { open: froze.id } }" class="mp-link">See the request</RouterLink></dd>
            </div>
            <div v-if="refused"><dt>Asked to unfreeze</dt><dd>{{ admin.nameOf(refused.by, true) }} declined on {{ calendarDay(refused.on) }}: “{{ refused.note }}”</dd></div>
          </dl>
        </v-card>

        <MpWidgetCard v-if="sales" title="Sales" subtitle="Last 12 months" :value="sales.value" :value-caption="sales.caption" :stats="xs ? undefined : sales.stats">
          <template v-if="sales.chart.length">
            <MpColumnChart :columns="sales.chart" :format="formatCurrency" series-label="Stores paid" :ariaLabel="`What stores paid for ${app.name} each month, last 12 months`" />
            <p class="text-caption text-medium-emphasis mb-0">{{ sales.note }}</p>
          </template>
          <template v-if="xs && sales.stats.length" #footer>
            <dl class="mp-label-value mp-label-value--inline app-stats">
              <div v-for="stat in sales.stats" :key="stat.label"><dt>{{ stat.label }}</dt><dd class="pp-number">{{ stat.value }}</dd></div>
            </dl>
          </template>
        </MpWidgetCard>

        <v-card v-if="app.requests.length" flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">What we asked for</h2>
          <ul class="pp-history">
            <li v-for="request in app.requests" :key="request.id">
              <span>{{ request.text }}</span>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ request.done ? 'Done' : 'Not yet' }}</span>
            </li>
          </ul>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title">What the review agent found</h2>
          <p class="text-body-2 text-medium-emphasis mt-1 mb-0">
            It passed {{ passed }} of {{ checks.length }}.
            <template v-if="left && testing">Tick the {{ left === 1 ? 'other' : `other ${left}` }} when you have tested {{ left === 1 ? 'it' : 'them' }}, then approve.</template>
            <template v-else-if="left && app.status === 'Submitted'">{{ left === 1 ? 'One is' : `${left} are` }} for a person: start testing to go through {{ left === 1 ? 'it' : 'them' }}.</template>
            <template v-else-if="app.status === 'Submitted'">Nothing is left for a person.</template>
            <template v-else-if="passed < checks.length && !left">A person tested the {{ checks.length - passed === 1 ? 'other' : `other ${checks.length - passed}` }}.</template>
          </p>
          <ul class="review-checks">
            <li v-for="check in checks" :key="check.id">
              <v-checkbox-btn
                v-if="check.result === 'person' && testing"
                :model-value="check.state === 'seen'"
                :aria-label="`Tested: ${check.label}`"
                class="review-checks__tick"
                @update:model-value="(on: boolean) => admin.markSeen(app!.id, check.id, on)"
              />
              <v-icon v-else size="20" :class="check.state === 'waiting' ? 'text-medium-emphasis' : 'text-success'" aria-hidden="true">{{ check.state === 'waiting' ? 'user-round-search' : 'circle-check' }}</v-icon>
              <div>
                <div class="font-weight-medium">{{ check.label }}</div>
                <div class="text-medium-emphasis">{{ check.detail }}</div>
              </div>
              <span class="text-caption text-medium-emphasis">{{ check.state === 'passed' ? 'Passed' : check.state === 'seen' ? 'Tested' : 'For a person' }}</span>
            </li>
          </ul>
        </v-card>

        <v-card flat border rounded="lg" class="mp-card-inset">
          <div class="review-listing__head">
            <PartnerMark :look="app.look" />
            <div>
              <h2 class="mp-section-title">The listing</h2>
              <p class="text-body-2 mb-0">{{ app.summary }}</p>
              <p class="text-caption text-medium-emphasis mb-0">{{ app.category }}</p>
            </div>
          </div>
          <PartnerAppListing :app="app" />
        </v-card>
      </div>

      <div class="pp-split__side">
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-4">Where it stands</h2>
          <PartnerSteps :steps="steps" />
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-3">Made by</h2>
          <div class="d-flex align-center gap-3">
            <PartnerMark :look="company.look" size="sm" />
            <div class="text-body-2 min-width-0 pp-breaks">
              <RouterLink :to="partnerRoute" class="mp-link">{{ company.name }}</RouterLink>
              <div class="text-caption text-medium-emphasis">{{ typesText(company) }} since {{ company.since }}. Tier: {{ company.tier }}</div>
            </div>
          </div>
        </v-card>
        <v-card flat border rounded="lg" class="mp-card-inset">
          <h2 class="mp-section-title mb-2">History</h2>
          <ul class="pp-history">
            <li v-for="(event, index) in app.events" :key="index">
              <span>{{ event.note ?? event.status }}</span>
              <span class="text-caption text-medium-emphasis text-no-wrap">{{ calendarDay(event.date) }}</span>
            </li>
          </ul>
        </v-card>
      </div>
    </div>

    <TakeAwayDialog v-model="freezing" :company="company" :app="app" />
    <PartnerSayDialog v-model="unfreezing" :title="`Ask to unfreeze ${app.name}`" subtitle="A second person has to approve it" label="Why?" example="Tried it with two sandbox stores" :hint="`${company.name} does not read this`" send="Ask for approval" @say="unfreeze" />
    <PartnerSayDialog v-model="sendingBack" :title="`Ask ${company.name} for changes`" :subtitle="`${app.name} stays frozen`" label="What still has to change?" example="Do the same for orders with two parcels" :hint="`${company.name} reads this`" send="Send to the partner" @say="sendBack" />
    <MpDialog v-model="asking" :persistent="!!texts.length" :title="`Ask ${company.name} for changes`" :subtitle="`${app.name} goes back to them until every one is done`">
      <div v-if="suggestions.length">
        <h3 class="mp-section-title mb-1">Suggested by the review agent</h3>
        <v-checkbox v-for="text in suggestions" :key="text" v-model="picked" :value="text" :label="text" hide-details class="review-suggestion ms-n2" />
      </div>
      <v-textarea v-model="own" label="In your own words" rows="3" auto-grow placeholder="The size window cannot be closed with the keyboard" hint="One thing a line. The partner ticks each off." persistent-hint />
      <template #footer>
        <v-btn variant="text" class="text-none" @click="asking = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" :disabled="!texts.length" @click="ask">Send {{ texts.length > 1 ? `${texts.length} changes` : 'it' }} to the partner</v-btn>
      </template>
    </MpDialog>
    <PartnerLeaveQuestion :typed="asking && !!texts.length" />
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.review-checks {
  margin: var(--mp-space-12) 0 0;
  padding: 0;
  font-size: var(--mp-fontSize-14);
  list-style: none;
}

.review-checks li {
  display: grid;
  grid-template-columns: var(--mp-space-24) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--mp-space-12);
  padding-block: var(--mp-space-12);
}

.review-checks li + li {
  border-top: 1px solid var(--border-subtle);
}

.review-checks li:last-child {
  padding-bottom: 0;
}

/* Vuetify names a grid area for the box; here it takes the first column, its middle where the other rows' icon is. */
.review-checks__tick {
  grid-area: auto;
  justify-self: center;
}

/* On a phone the figures under the chart stand one under the other, by their last digit. */
.app-stats {
  flex: 1 1 auto;
}

.app-stats dd {
  text-align: end;
}

.review-listing__head {
  display: flex;
  gap: var(--mp-space-14);
  margin-bottom: var(--mp-space-20);
}

.review-suggestion :deep(.v-label) {
  opacity: 1;
  white-space: normal;
}
</style>
