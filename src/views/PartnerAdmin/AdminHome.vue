<script setup lang="ts">
// Where the partner team starts: what waits for it and for how long, then both funnels (MEI-581), apps from sent to
// live and customers from submitted to live, and what this month comes to.
import { computed } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import PartnerFunnel from '@/components/partners/PartnerFunnel.vue'
import { RATES_NOTE, sumOf } from '@/partners/earnings'
import { LATE_AFTER, appFunnel, daysToWin, referralFunnel } from '@/partners/maropost'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { formatCurrency } from '@/utils/formatCurrency'

const admin = usePartnerAdmin()
const network = usePartnerNetwork()

const total = computed(() => admin.queues.reduce((sum, queue) => sum + queue.count, 0))
const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`
const referrals = computed(() => network.referrals.map((one) => one.referral))
const usual = computed(() => daysToWin(referrals.value))
const month = computed(() => admin.accounts.map((account) => account.statements[account.statements.length - 1]!))
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Overview" :subtitle="total ? `${total} things wait for the partner team` : 'Nothing waits for the partner team'" />

    <div class="pp-split">
      <div class="pp-split__main">
        <MpWidgetCard title="Waiting for you">
          <div>
            <MpListRow v-for="queue in admin.queues" :key="queue.title" variant="divided" :title="queue.title" :to="queue.to">
              <template #subtitle><span :class="{ 'is-late': queue.oldest >= LATE_AFTER }">{{ !queue.count ? 'Nothing at the moment' : `${queue.oldest >= LATE_AFTER ? 'Late: the' : 'The'} oldest ${queue.oldest ? `for ${days(queue.oldest)}` : 'came today'}` }}</span></template>
              <template #lead><v-icon size="20" class="text-medium-emphasis">{{ queue.icon }}</v-icon></template>
              <template #trailing><span class="queue-count" :class="{ 'is-empty': !queue.count }">{{ queue.count }}</span><v-icon size="18" class="text-medium-emphasis">chevron-right</v-icon></template>
            </MpListRow>
          </div>
        </MpWidgetCard>
      </div>
      <div class="pp-split__side">
        <MpWidgetCard :title="month[0]?.month.label ?? ''">
          <template #actions><v-btn variant="text" color="primary" class="text-none" :to="{ name: 'PartnerAdminBilling' }">See billing</v-btn></template>
          <dl class="mp-label-value mp-label-value--inline">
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
