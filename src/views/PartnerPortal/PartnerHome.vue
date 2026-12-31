<script setup lang="ts">
// The portal's first page: what the partner earned, what it should do next, its tier, and what happened lately.
// Every figure and row comes from the other pages' own data. "Today's pages" leaves out what is new.
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import type { Figure } from '@/components/partners/PartnerFigures.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerTierSteps from '@/components/partners/PartnerTierSteps.vue'
import type { PortalPlace } from '@/partners/activity'
import { installsText, storesAt } from '@/partners/apps'
import { ratesNote } from '@/partners/rates'
import { refersCustomers, sellsApps, typesText } from '@/partners/model'
import { isCustomer, isOpen } from '@/partners/referrals'
import { TASK_GROUPS } from '@/partners/tasks'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'
import { usePayoutFigure } from './usePayoutFigure'

const router = useRouter()
const portal = usePartnerPortal()
const { width } = useDisplay()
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

const payout = usePayoutFigure()
const customers = computed(() => portal.referrals.filter(isCustomer).length)
const earned = computed((): Figure[] => {
  const month = now.value.month.label
  const stores = portal.apps.reduce((total, app) => total + storesAt(app), 0)
  return [
    ...(hasApps.value ? [{ label: 'App revenue', icon: 'blocks', period: month, value: formatCurrency(now.value.apps), subStat: installsText(stores), ...change(now.value.apps, last.value.apps) }] : []),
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
    { label: 'Customers', icon: 'circle-check', value: String(customers.value), subStat: 'Signed with Maropost' },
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
  return portal.activity.filter((news) => !tasks.has(place(news.to))).slice(0, 4)
})
/** The first step still to do has the button. */
const nextStep = computed(() => portal.steps.find((step) => !step.done))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Home" :subtitle="`${typesText(company)} since ${company.since}${tierHere ? ` · Tier: ${company.tier}` : ''}`">
      <template #actions>
        <v-btn v-if="refers" :variant="hasApps || starting ? 'outlined' : 'flat'" :color="hasApps || starting ? undefined : 'primary'" prepend-icon="user-plus" class="text-none" :disabled="portal.locked" :to="{ name: 'PartnerReferrals', query: { new: '1' } }">Refer a customer</v-btn>
        <v-btn v-if="hasApps" :color="starting ? undefined : 'primary'" :variant="starting ? 'outlined' : 'flat'" prepend-icon="plus" class="text-none" :to="{ name: 'PartnerApps', query: { new: '1' } }">Add app</v-btn>
      </template>
    </MpPageHeader>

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
          <p v-else class="text-body-2 text-medium-emphasis mb-0">Nothing is waiting for you.</p>
        </MpWidgetCard>

        <MpWidgetCard v-if="figures.length && !portal.todayOnly" title="Earnings" subtitle="Last 6 months">
          <template #actions>
            <v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerEarnings' }">See earnings</v-btn>
          </template>
          <MpColumnChart :columns="chart" :format="formatCurrency" series-label="Earned" ariaLabel="Earned each month, last 6 months" />
          <template #footer><p class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company) }}</p></template>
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
