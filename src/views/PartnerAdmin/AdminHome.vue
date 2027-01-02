<script setup lang="ts">
// Where the partner team starts: what waits for it and for how long, then both funnels (MEI-581), apps from sent to
// live and customers from submitted to live, and what this month comes to.
import { computed } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFunnel from '@/components/partners/PartnerFunnel.vue'
import { sumOf } from '@/partners/earnings'
import { RATES_NOTE } from '@/partners/rates'
import { appFunnel, daysText, daysToWin, referralFunnel } from '@/partners/maropost'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { formatCurrency } from '@/utils/formatCurrency'

const admin = usePartnerAdmin()
const network = usePartnerNetwork()

/** What takes two people, then what is late, then what has waited longest. Partners rarely ask for an answer: they have a row only while one does. */
const queues = computed(() => admin.queues.filter((queue) => queue.key !== 'answer' || queue.count).sort((a, b) => Number(b.key === 'approvals' && !!b.count) - Number(a.key === 'approvals' && !!a.count)
  || Number(b.waits[0]?.late ?? false) - Number(a.waits[0]?.late ?? false) || (b.waits[0]?.days ?? -1) - (a.waits[0]?.days ?? -1)))
/** The latest by its own clock, or the one that has waited longest while none is late. What only others can approve is no work for who reads this. */
function longest({ waits, every }: (typeof admin.queues)[number]): string {
  const first = waits[0]?.late ? waits[0] : [...waits].sort((a, b) => b.days - a.days)[0]
  if (!first) return every.length ? `${every.length} ${every.length === 1 ? 'waits' : 'wait'} for somebody else` : 'Nothing at the moment'
  if (!first.days) return `New today: ${first.name}`
  return first.late ? `Late: ${first.name}, waiting ${daysText(first.days)}` : `Longest: ${first.name}, ${daysText(first.days)}`
}
const partnerRoute = (companyId: string) => ({ name: 'PartnerAdminPartner', params: { companyId } })
const raise = computed(() => admin.toRaise.map(({ company, tier }) => `${company.name} to ${tier}`))
const total = computed(() => admin.queues.reduce((sum, queue) => sum + queue.every.length, 0) + raise.value.length)
const referrals = computed(() => network.referrals.map((one) => one.referral))
const usual = computed(() => daysToWin(referrals.value))
const month = computed(() => admin.accounts.map((account) => account.statements[account.statements.length - 1]!))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Overview" :subtitle="total ? `${total} ${total === 1 ? 'thing waits' : 'things wait'} for the partner team` : 'Nothing waits for the partner team'" />

    <div class="pp-split">
      <div class="pp-split__main">
        <MpWidgetCard title="Waiting for you">
          <div>
            <MpListRow v-for="queue in queues" :key="queue.key" variant="divided" :title="queue.title" :to="queue.key === 'answer' && queue.count === 1 ? partnerRoute(queue.waits[0]!.id) : queue.to">
              <template #subtitle><span :class="{ 'is-late': queue.waits[0]?.late }">{{ longest(queue) }}</span></template>
              <template #lead><v-icon size="20" class="text-medium-emphasis">{{ queue.icon }}</v-icon></template>
              <template #trailing><span class="queue-count" :class="{ 'is-empty': !queue.count }">{{ queue.count }}</span><v-icon size="18" class="text-medium-emphasis">chevron-right</v-icon></template>
            </MpListRow>
            <MpListRow v-if="raise.length" variant="divided" title="Partners to raise" :subtitle="raise.join(', ')" :to="raise.length === 1 ? partnerRoute(admin.toRaise[0]!.company.id) : { name: 'PartnerAdminPartners' }">
              <template #lead><v-icon size="20" class="text-medium-emphasis">award</v-icon></template>
              <template #trailing><span class="queue-count">{{ raise.length }}</span><v-icon size="18" class="text-medium-emphasis">chevron-right</v-icon></template>
            </MpListRow>
          </div>
        </MpWidgetCard>
      </div>
      <div class="pp-split__side">
        <MpWidgetCard :title="month[0]?.month.label ?? ''">
          <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerAdminBilling' }">See billing</v-btn></template>
          <dl class="mp-label-value mp-label-value--inline month-money">
            <div><dt>Stores paid for apps</dt><dd class="pp-number">{{ formatCurrency(sumOf(month, 'sales')) }}</dd></div>
            <div><dt>Our share</dt><dd class="pp-number">{{ formatCurrency(sumOf(month, 'maropostShare')) }}</dd></div>
            <div><dt>Commission</dt><dd class="pp-number">{{ formatCurrency(sumOf(month, 'commission')) }}</dd></div>
            <div><dt>To pay out</dt><dd class="pp-number">{{ formatCurrency(sumOf(month, 'total')) }}</dd></div>
          </dl>
          <template #footer><p class="text-caption text-medium-emphasis mb-0">{{ RATES_NOTE }}</p></template>
        </MpWidgetCard>
      </div>
    </div>

    <div class="pp-two">
      <MpWidgetCard title="Apps, from sent to live" :subtitle="admin.figures.daysToApprove === null ? 'None approved yet' : `Usually ${admin.figures.daysToApprove} days from sent to approved`">
        <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerAdminApps' }">See apps</v-btn></template>
        <PartnerFunnel :steps="appFunnel(network.apps.map((one) => one.app))" first="All apps sent" />
      </MpWidgetCard>
      <MpWidgetCard title="Customers our partners sent" :subtitle="usual === null ? 'None won yet' : `Usually ${usual} days from submitted to won`">
        <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerAdminSubmissions' }">See submissions</v-btn></template>
        <PartnerFunnel :steps="referralFunnel(referrals)" first="All submissions" />
      </MpWidgetCard>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

/* Amounts line up by their last digit. */
.month-money dd {
  text-align: end;
}

.queue-count {
  font-size: var(--mp-fontSize-18);
  font-variant-numeric: tabular-nums;
  font-weight: var(--mp-fontWeight-semibold);
}

.queue-count.is-empty {
  color: var(--on-surface-muted);
  font-weight: var(--mp-fontWeight-regular);
}
</style>
