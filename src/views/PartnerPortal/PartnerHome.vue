<script setup lang="ts">
// The portal's first page: what the partner earned, what it should do next, its tier, and what happened lately.
// Every figure and row comes from the other pages' own data. "Today's pages" leaves out what is new.
import { computed } from 'vue'
import MpColumnChart from '@/components/MpColumnChart.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import type { Figure } from '@/components/partners/PartnerFigures.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { storesAt } from '@/partners/apps'
import { RATES_NOTE } from '@/partners/earnings'
import { PARTNER_TIERS, refersCustomers, sellsApps, typesText } from '@/partners/model'
import { isCustomer, isOpen } from '@/partners/referrals'
import { TASK_GROUPS } from '@/partners/tasks'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { formatCurrency } from '@/utils/formatCurrency'

const portal = usePartnerPortal()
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

const customers = computed(() => portal.referrals.filter(isCustomer).length)
const earned = computed((): Figure[] => {
  const month = now.value.month.label
  const stores = portal.apps.reduce((total, app) => total + storesAt(app), 0)
  return [
    ...(hasApps.value ? [{ label: 'App revenue', icon: 'blocks', period: month, value: formatCurrency(now.value.apps), subStat: `${stores.toLocaleString('en-US')} stores use your apps`, ...change(now.value.apps, last.value.apps) }] : []),
    ...(refers.value ? [{ label: 'Commission', icon: 'handshake', period: month, value: formatCurrency(now.value.commission), subStat: `${customers.value} ${customers.value === 1 ? 'customer' : 'customers'} you referred`, ...change(now.value.commission, last.value.commission) }] : []),
    { label: 'Next payout', icon: 'landmark', period: portal.payout ? calendarDay(portal.payout.paidOn) : undefined, value: formatCurrency(portal.payout?.total ?? 0), subStat: portal.payout ? `For ${portal.payout.month.label}` : 'Nothing to pay out yet' },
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

const chart = computed(() => portal.statements.slice(-6).map((one) => ({ label: one.month.label, axis: one.month.short, value: one.total })))
const tierAt = computed(() => PARTNER_TIERS.indexOf(company.value.tier))
const latest = computed(() => portal.activity.slice(0, 7))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Home" :subtitle="`${typesText(company)} since ${company.since}`">
      <template #actions>
        <v-btn v-if="refers" :variant="hasApps ? 'outlined' : 'flat'" :color="hasApps ? undefined : 'primary'" prepend-icon="user-plus" class="text-none" :disabled="portal.locked" :to="{ name: 'PartnerReferrals', query: { new: '1' } }">Refer a customer</v-btn>
        <v-btn v-if="hasApps" color="primary" variant="flat" prepend-icon="plus" class="text-none" :to="{ name: 'PartnerApps', query: { new: '1' } }">Add app</v-btn>
      </template>
    </MpPageHeader>

    <PartnerFigures v-if="figures.length" :figures="figures" />

    <div class="pp-split">
      <div class="pp-split__main">
        <MpWidgetCard v-if="setUp < portal.steps.length" title="Getting started" :subtitle="`${setUp} of ${portal.steps.length} done`">
          <div>
            <MpListRow v-for="step in portal.steps" :key="step.id" variant="divided" :title="step.title" :subtitle="step.done ? undefined : step.detail" :to="step.done ? undefined : step.to">
              <template #lead><v-icon size="20" role="img" :class="step.done ? 'text-success' : 'text-medium-emphasis'" :aria-label="step.done ? 'Done' : 'To do'">{{ step.done ? 'circle-check' : 'circle' }}</v-icon></template>
              <template v-if="!step.done" #trailing><v-icon size="18" class="text-medium-emphasis">chevron-right</v-icon></template>
            </MpListRow>
          </div>
        </MpWidgetCard>

        <MpWidgetCard v-if="portal.tasks.length || setUp === portal.steps.length" title="What to do next">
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
          <template #footer><p class="text-caption text-medium-emphasis mb-0">{{ RATES_NOTE }}</p></template>
        </MpWidgetCard>
      </div>

      <div class="pp-split__side">
        <MpWidgetCard v-if="!portal.todayOnly" title="Your tier">
          <ol class="pp-tiers" :aria-label="`${company.tier}, tier ${tierAt + 1} of ${PARTNER_TIERS.length}`">
            <li v-for="(tier, index) in PARTNER_TIERS" :key="tier" class="pp-tiers__step" :class="{ 'is-reached': index <= tierAt, 'is-current': index === tierAt }" :aria-current="index === tierAt ? 'step' : undefined">
              {{ tier }}
            </li>
          </ol>
          <p class="text-body-2 text-medium-emphasis mt-4 mb-0">Maropost’s partner team sets your tier.</p>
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

.pp-tiers {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pp-tiers__step {
  padding-top: var(--mp-space-8);
  border-top: var(--mp-space-4) solid var(--border-default);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.pp-tiers__step.is-reached {
  border-top-color: var(--accent-default);
}

.pp-tiers__step.is-current {
  color: var(--on-surface);
  font-weight: var(--mp-fontWeight-semibold);
}
</style>
