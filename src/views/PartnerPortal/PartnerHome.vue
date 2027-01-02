<script setup lang="ts">
// The portal's first page: what the partner earned, what it should do next, its tier, and what happened lately.
// Every figure and row comes from the other pages' own data. "Today's pages" leaves out what is new.
// While the partner is suspended it starts with why, what has to change and what that means.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpAlert from '@/components/MpAlert.vue'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import type { Figure } from '@/components/partners/PartnerFigures.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerSayDialog from '@/components/partners/PartnerSayDialog.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import PartnerTierSteps from '@/components/partners/PartnerTierSteps.vue'
import { useToast } from '@/composables/useToast'
import type { PortalPlace } from '@/partners/activity'
import { TOO_LATE } from '@/partners/approvals'
import { installsText, storesWith } from '@/partners/apps'
import { dueFor, dueOf } from '@/partners/earnings'
import { ratesNote } from '@/partners/rates'
import { refersCustomers, sellsApps, typesText } from '@/partners/model'
import { isCustomer, isOpen } from '@/partners/referrals'
import { partnerSteps } from '@/partners/steps'
import { isPartnerNotFixed, wasSeen, yourApps } from '@/partners/suspension'
import { TASK_GROUPS } from '@/partners/tasks'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'
import { usePayoutFigure } from './usePayoutFigure'

const router = useRouter()
const toast = useToast()
const network = usePartnerNetwork()
const portal = usePartnerPortal()
const { width, xs } = useDisplay()
/** A narrow top bar has no room for the tier. */
const tierHere = computed(() => width.value <= 760 && !portal.todayOnly)
const company = computed(() => portal.company)
const hasApps = computed(() => sellsApps(company.value) && !portal.todayOnly)
const refers = computed(() => refersCustomers(company.value))

const now = computed(() => portal.statements[portal.statements.length - 1]!)
const last = computed(() => portal.statements[portal.statements.length - 2]!)
const change = (value: number, before: number): Pick<Figure, 'trend' | 'trendPositive'> => {
  if (!before) return {}
  const percent = Math.round(((value - before) / before) * 100)
  if (!percent) return {}
  return { trend: `${percent > 0 ? '+' : '−'}${Math.abs(percent)}% on ${last.value.month.label.split(' ')[0]}`, trendPositive: percent > 0 }
}

const payout = usePayoutFigure(true)
const customers = computed(() => portal.referrals.filter(isCustomer).length)
const earned = computed((): Figure[] => {
  const month = now.value.month.label
  const [stores, stopped] = [portal.apps, portal.apps.filter((app) => app.held)].map((apps) => apps.reduce((total, app) => total + storesWith(app), 0)) as [number, number]
  const installs = `${installsText(stores)}${!stopped ? '' : stopped === stores ? ', stopped' : `, ${stopped.toLocaleString('en-US')} stopped`}`
  return [
    ...(hasApps.value ? [{ label: 'App revenue', icon: 'blocks', period: month, value: formatCurrency(now.value.apps), subStat: installs, ...(!stopped && change(now.value.apps, last.value.apps)) }] : []),
    ...(refers.value ? [{ label: 'Commission', icon: 'handshake', period: month, value: formatCurrency(now.value.commission), subStat: `${portal.customers} active ${portal.customers === 1 ? 'customer' : 'customers'}`, ...change(now.value.commission, last.value.commission) }] : []),
    payout.value,
    { label: 'Earned this year', icon: 'wallet', period: now.value.month.key.slice(0, 4), value: formatCurrency(portal.thisYear) },
  ]
})
/** What today's portal counts. */
const referred = computed((): Figure[] => {
  const decided = portal.referrals.filter((referral) => !isOpen(referral)).length
  return [
    { label: 'Referrals', icon: 'handshake', value: String(portal.referrals.length), subStat: 'Sent so far' },
    { label: 'In progress', icon: 'timer', value: String(portal.referrals.filter(isOpen).length), subStat: 'With our sales team' },
    { label: 'Customers', icon: 'circle-check', value: String(customers.value), subStat: 'From your referrals' },
    { label: 'Success rate', icon: 'percent', value: decided ? `${Math.round((customers.value / decided) * 100)}%` : '—', subStat: 'Of the referrals decided so far' },
  ]
})
const figures = computed(() => {
  if (portal.todayOnly) return portal.referrals.length ? referred.value : []
  return portal.apps.length || portal.referrals.length ? earned.value : []
})

const groups = computed(() => TASK_GROUPS.map((group) => ({ ...group, tasks: portal.tasks.filter((task) => task.group === group.id) })).filter((group) => group.tasks.length))
const setUp = computed(() => portal.steps.filter((step) => step.done).length)
/** A partner that earns has started: what is left then is among its tasks. */
const starting = computed(() => !portal.thisYear && setUp.value < portal.steps.length)

const chart = computed(() => portal.statements.slice(-6).map((one) => ({ label: one.month.label, axis: one.month.short, value: one.total })))
const place = (to: PortalPlace) => { const { path, query } = router.resolve(to); return `${path}?${query.open ?? ''}` }
/** What happened that is not a task beside it already. The bell has everything. */
const latest = computed(() => {
  const tasks = new Set(portal.tasks.map((task) => place(task.to)))
  // Terms that were taken back are news, also where another version waits on the same page.
  return portal.activity.filter((news) => news.id.startsWith('offer-') || !tasks.has(place(news.to))).slice(0, 4)
})
/** The first step still to do has the button. */
const nextStep = computed(() => portal.steps.find((step) => !step.done))

/* ── Suspended by Maropost ── */
/** What it reads at the top: that it is suspended, that the fix is being looked at, or that it was not enough. */
const held = computed(() => {
  const { suspended } = portal
  if (!suspended) return null
  const { on, stops, told } = suspended
  const record = network.recordOf(company.value.id)
  const due = dueOf(portal.statements, true)
  // Its apps earn nothing while they are stopped: of a partner that is both, the commission goes on.
  const earns = !stops ? ' You go on earning meanwhile.' : portal.customers ? ' Your commission goes on meanwhile.' : ''
  return {
    ...(told
      ? { tone: 'info' as const, title: 'Maropost is checking your fix', text: `You told us on ${calendarDay(told.on)}. You stay suspended until we are done.` }
      : {
          tone: 'error' as const,
          title: isPartnerNotFixed(record) ? 'Maropost checked it: it is not fixed yet' : `Maropost suspended ${company.value.name} on ${calendarDay(on)}`,
          text: `${wasSeen(record) ? 'Merchants do not see you at the moment, and nothing' : 'Nothing'} can be sent to Maropost. You can still prepare everything.`,
        }),
    // Today's portal has neither apps nor payouts.
    apps: portal.todayOnly ? '' : yourApps(record),
    payouts: portal.todayOnly || !portal.statements.some((one) => one.total)
      ? ''
      : `${due ? `${formatCurrency(due)} ${dueFor(portal.statements, true)} waits, and goes out on the first payout day after you are active again.` : 'They wait until you are active again.'}${earns}`,
    steps: partnerSteps(suspended, calendarDay),
  }
})
const telling = ref(false)
function tell(note: string) {
  if (portal.sayFixed(note)) toast.success('Sent to Maropost.')
  else toast.warning(TOO_LATE)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Home" :subtitle="`${typesText(company)} since ${company.since}${tierHere ? ` · Tier: ${company.tier}` : ''}`">
      <template v-if="portal.suspended" #actions>
        <v-btn v-if="!portal.suspended.told" color="primary" variant="flat" prepend-icon="send" class="text-none" :block="xs" @click="telling = true">Tell Maropost it is fixed</v-btn>
      </template>
      <template v-else #actions>
        <v-btn v-if="refers" :variant="hasApps || starting ? 'outlined' : 'flat'" :color="hasApps || starting ? undefined : 'primary'" prepend-icon="user-plus" class="text-none" :disabled="portal.locked" :to="{ name: 'PartnerReferrals', query: { new: '1' } }">Refer a customer</v-btn>
        <v-btn v-if="hasApps" :color="starting ? undefined : 'primary'" :variant="starting ? 'outlined' : 'flat'" prepend-icon="plus" class="text-none" :to="{ name: 'PartnerApps', query: { new: '1' } }">Add app</v-btn>
      </template>
    </MpPageHeader>

    <template v-if="held && portal.suspended">
      <MpAlert :tone="held.tone" live="off" :title="held.title">{{ held.text }}</MpAlert>
      <div class="pp-split">
        <div class="pp-split__main">
          <v-card flat border rounded="lg" class="mp-card-inset">
            <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
              <div><dt>Why</dt><dd>{{ portal.suspended.why }}</dd></div>
              <div><dt>What has to change</dt><dd>{{ portal.suspended.fix }}</dd></div>
              <div v-if="portal.suspended.told"><dt>What you changed</dt><dd>{{ portal.suspended.told.note }}</dd></div>
              <div v-if="held.apps"><dt>Your apps</dt><dd>{{ held.apps }}</dd></div>
              <div v-if="held.payouts"><dt>Your payouts</dt><dd>{{ held.payouts }}</dd></div>
            </dl>
          </v-card>
        </div>
        <div class="pp-split__side">
          <MpWidgetCard title="Where it stands"><PartnerSteps :steps="held.steps" /></MpWidgetCard>
        </div>
      </div>
    </template>

    <PartnerFigures v-if="figures.length" :figures="figures" />

    <div class="pp-split">
      <div class="pp-split__main">
        <MpWidgetCard v-if="starting" title="Getting started" :subtitle="`${setUp} of ${portal.steps.length} done`">
          <div>
            <MpListRow v-for="step in portal.steps" :key="step.id" variant="divided" :title="step.title" :subtitle="step.done ? undefined : step.detail" :to="step.done || step === nextStep ? undefined : step.to">
              <template #lead><v-icon size="20" role="img" :class="step.done ? 'text-success' : 'text-medium-emphasis'" :aria-label="step.done ? 'Done' : 'To do'">{{ step.done ? 'circle-check' : 'circle' }}</v-icon></template>
              <template v-if="!step.done" #trailing>
                <v-btn v-if="step === nextStep" color="primary" variant="flat" size="small" class="text-none" :to="step.to">{{ step.button }}</v-btn>
                <v-icon v-else size="18" class="text-medium-emphasis">chevron-right</v-icon>
              </template>
            </MpListRow>
          </div>
        </MpWidgetCard>

        <MpWidgetCard v-if="portal.tasks.length || !starting" title="What to do next">
          <div v-if="portal.tasks.length" class="pp-tasks">
            <section v-for="group in groups" :key="group.id" :aria-labelledby="`tasks-${group.id}`">
              <h3 :id="`tasks-${group.id}`" class="pp-tasks__when">{{ group.label }}</h3>
              <MpListRow v-for="task in group.tasks" :key="task.id" variant="divided" :title="task.title" :subtitle="task.detail" :to="task.to">
                <template #lead><PartnerMark :look="task.look ?? { hue: 'slate', icon: task.icon }" size="sm" /></template>
                <template #trailing><v-icon size="18" class="text-medium-emphasis">chevron-right</v-icon></template>
              </MpListRow>
            </section>
          </div>
          <p v-else class="text-body-2 text-medium-emphasis mb-0">Nothing {{ portal.suspended ? 'else ' : '' }}is waiting for you.</p>
        </MpWidgetCard>

        <MpWidgetCard v-if="figures.length && !portal.todayOnly" title="Earnings" subtitle="Last 6 months">
          <template #actions>
            <v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerEarnings' }">See earnings</v-btn>
          </template>
          <MpColumnChart :columns="chart" :format="formatCurrency" series-label="Earned" ariaLabel="Earned each month, last 6 months" />
          <template #footer><p class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company, portal.ownTerms) }}</p></template>
        </MpWidgetCard>
      </div>

      <div class="pp-split__side">
        <MpWidgetCard v-if="!portal.todayOnly" title="Your tier">
          <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerTier' }">See benefits</v-btn></template>
          <PartnerTierSteps :tier="company.tier" />
          <p class="text-body-2 text-medium-emphasis mt-4 mb-0">{{ portal.tierStanding }}</p>
        </MpWidgetCard>

        <MpWidgetCard v-if="latest.length" title="Latest activity">
          <div>
            <MpListRow v-for="news in latest" :key="news.id" variant="divided" :title="news.text" :subtitle="calendarDay(news.date)" :to="news.to">
              <template #lead><PartnerMark :look="news.look ?? { hue: 'slate', icon: news.icon }" size="sm" /></template>
            </MpListRow>
          </div>
        </MpWidgetCard>
      </div>
    </div>

    <PartnerSayDialog v-model="telling" title="Tell Maropost it is fixed" subtitle="We check it before you are active again" label="What did you change?" example="Both merchants have the owner’s login since today" send="Send to Maropost" @say="tell" />
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.pp-tasks {
  display: grid;
  gap: var(--mp-space-20);
}

.pp-tasks__when {
  margin-bottom: var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
}
</style>
