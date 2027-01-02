<script setup lang="ts">
// Referrals: what the partner's customers bring it, its link to bring the next one, and every customer it sent with how
// far that has got. The stage and its day are shown, never the deal's notes or price.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMaySend } from './useMaySend'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import PartnerReferralLinks from '@/components/partners/PartnerReferralLinks.vue'
import PartnerStagePath from '@/components/partners/PartnerStagePath.vue'
import PartnerSteps from '@/components/partners/PartnerSteps.vue'
import { useNewForm, useOpenRecord } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { EARLIER, commissionOf } from '@/partners/earnings'
import { shopPicture } from '@/partners/pictures'
import { percent, ratesNote, termsOf } from '@/partners/rates'
import { MAROPOST_PRODUCTS } from '@/partners/profile'
import type { Referral, ReferralForm } from '@/partners/referrals'
import { LINK, REFERRAL_STAGES, blankReferral, isCustomer, isOpen, referralProblems, stageDate } from '@/partners/referrals'
import { referralSteps } from '@/partners/steps'
import { LINK_WHILE_SUSPENDED } from '@/partners/suspension'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { calendarDay } from '@/utils/displayDate'
import { downloadCsv } from '@/utils/exportCsv'
import { formatCurrency, formatCurrencyCents } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const toast = useToast()
const router = useRouter()
const portal = usePartnerPortal()
const maySend = useMaySend()
const { today } = usePartnerNetwork()

const GROUPS: { key: string; label: string; holds: (referral: Referral) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  { key: 'open', label: 'In progress', holds: isOpen },
  { key: 'customers', label: 'Customers', holds: isCustomer },
  { key: 'lost', label: 'Not won', holds: (referral) => referral.stage === 'Not won' },
]
const tab = ref('all')
const tabs = computed(() => GROUPS.map(({ key, label, holds }) => ({ key, label, count: portal.referrals.filter(holds).length })))
const rows = computed(() => portal.referrals.filter(GROUPS.find((group) => group.key === tab.value)!.holds).map((referral) => ({
  id: referral.id,
  referral,
  company: referral.company,
  website: referral.website,
  products: referral.products.join(', ') || 'Products not chosen yet',
  via: referral.via || 'You',
  stage: referral.stage,
  since: stageDate(referral),
  commission: commissionOf(referral, portal.terms, today()),
  // A store of its own shows what it sells; who is not a customer yet has none here.
  shop: isCustomer(referral) ? shopPicture(referral.company) : undefined,
  /** It earned for as many months as the terms say. */
  over: referral.monthly > 0 && !commissionOf(referral, portal.terms, today()),
})))
type Row = (typeof rows.value)[number]

const STAGES: readonly string[] = ['Not won', ...REFERRAL_STAGES]
const HEADERS = [
  { title: 'Customer', key: 'company', minWidth: '220px' },
  { title: 'Stage', key: 'stage', sort: (a: string, b: string) => STAGES.indexOf(a) - STAGES.indexOf(b), hideBelow: 'sm' as const },
  { title: 'Came from', key: 'via', hideBelow: 'lg' as const },
  { title: 'Brings you a month', key: 'commission', align: 'end' as const, hideBelow: 'sm' as const },
]
const { visibleHeaders: fitting, isVisible } = useResponsiveTableHeaders(HEADERS)
// Today's portal does not say what a referral earns.
const visibleHeaders = computed(() => fitting.value.filter((header) => !portal.todayOnly || header.key !== 'commission'))
const search = ref('')
const shown = computed(() => matchingRows(rows.value, [...HEADERS, { key: 'website' }, { key: 'products' }], search.value))

/* ── What it comes to ── */
const now = computed(() => portal.statements[portal.statements.length - 1]!)
const signed = computed(() => portal.referrals.filter(isCustomer).length)
/** Customers from before the portal: many in one line, so they are not in the table. */
const earlier = computed(() => ({ customers: portal.customers - signed.value, monthly: now.value.lines.find((line) => line.id === EARLIER)?.earned ?? 0 }))
/** Those that earn now: some terms end after a number of months. */
const earning = computed(() => now.value.lines.reduce((sum, line) => sum + (line.kind !== 'referral' ? 0 : line.id === EARLIER ? earlier.value.customers : 1), 0))
const own = computed(() => portal.firstOffer ?? portal.ownTerms)
const headline = computed(() => {
  if (portal.todayOnly) return portal.referrals.length ? `${signed.value} of the ${portal.referrals.length} you sent became ${signed.value === 1 ? 'a customer' : 'customers'}` : 'Bring Maropost its next customer'
  if (!now.value.commission) return `Earn ${percent(termsOf(portal.company, own.value).commission)} of what a customer pays`
  return `Your ${earning.value === 1 ? 'customer brings' : `${earning.value} customers bring`} you ${formatCurrency(now.value.commission)} a month`
})
const explained = computed(() => {
  if (portal.todayOnly) return 'Share your link, or tell us who to talk to. Our sales team does the rest, and you follow it here.'
  const rate = ratesNote(portal.company, own.value, 'customers')
  return now.value.commission && earning.value > 1 ? `${rate} That is ${formatCurrency(now.value.commission / earning.value)} each on average.` : rate
})
const showsEarlier = computed(() => !portal.todayOnly && earlier.value.customers > 0 && !search.value && (tab.value === 'all' || tab.value === 'customers'))
const exportRows = () => downloadCsv('maropost-referrals', shown.value, [
  { title: 'Customer', value: 'company' }, { title: 'Website', value: 'website' }, { title: 'Interested in', value: 'products' }, { title: 'Came from', value: 'via' }, { title: 'Stage', value: 'stage' }, { title: 'Since', value: 'since' },
  ...(portal.todayOnly ? [] : [{ title: 'Commission a month', value: (row: Row) => row.commission.toFixed(2) }]),
])

/* ── One referral: `?open=` ── */
const { shown: shownOne, drawer, open } = useOpenRecord((id) => portal.referrals.find((referral) => referral.id === id))
const steps = computed(() => (shownOne.value ? referralSteps(shownOne.value, calendarDay) : []))

/* ── Refer a customer ── */
const adding = ref(false)
const tried = ref(false)
const form = ref<ReferralForm>(blankReferral())
const problems = computed(() => (tried.value ? referralProblems(form.value, portal.referrals) : {}))
function openForm() {
  form.value = blankReferral()
  tried.value = false
  adding.value = true
}
useNewForm(() => { if (!portal.locked) openForm() })
function send() {
  tried.value = true
  if (Object.keys(problems.value).length || !maySend()) return
  tried.value = false
  const referral = portal.refer(form.value)
  adding.value = false
  tab.value = 'all'
  toast.success(`${referral.company} sent to Maropost.`, { action: { label: 'See it', onClick: () => void router.push({ name: 'PartnerReferrals', query: { open: referral.id } }) } })
}
</script>

<template>
  <div class="pp-page d-flex flex-column gap-5">
    <MpPageHeader title="Referrals" subtitle="The customers you bring to Maropost">
      <template #actions>
        <v-btn v-if="portal.referrals.length" variant="outlined" prepend-icon="download" class="text-none" @click="exportRows">Export</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="user-plus" class="text-none" :disabled="portal.locked" @click="openForm">Refer a customer</v-btn>
      </template>
    </MpPageHeader>

    <section class="pp-lead" aria-labelledby="ref-lead">
      <div class="pp-lead__words">
        <h2 id="ref-lead">{{ headline }}</h2>
        <p>{{ explained }}</p>
      </div>
      <div v-if="portal.locked">
        <h3 class="mp-section-title mb-1">Your referral link</h3>
        <p class="mb-0 text-medium-emphasis">{{ portal.suspended ? LINK_WHILE_SUSPENDED : portal.sendNote }}</p>
      </div>
      <PartnerReferralLinks v-else :code="portal.code" :campaigns="portal.campaigns" @add="portal.addCampaign" @remove="portal.removeCampaign" />
    </section>

    <MpFilterTabs v-if="portal.referrals.length" v-model="tab" :tabs="tabs" aria-label="Filter referrals by how far they are" />
    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-if="portal.referrals.length" v-model:search="search" search-placeholder="Search referrals" :total-count="shown.length" />
      <v-data-table
        :key="tab"
        :headers="visibleHeaders"
        :items="shown"
        item-value="id"
        no-filter
        hover
        density="comfortable"
        :items-per-page="25"
        :hide-default-footer="shown.length <= 25"
        @click:row="(_: Event, { item }: { item: Row }) => open(item.id)"
      >
        <template #item.company="{ item }">
          <div class="ref-cell">
            <img v-if="item.shop" :src="item.shop" alt="" width="160" height="160" loading="lazy">
            <PartnerMark v-else :look="{ hue: 'slate', initials: item.company.slice(0, 1) }" />
            <div class="ref-cell__words">
              <button type="button" class="mp-link pp-open" @click.stop="open(item.id)">{{ item.company }}</button>
              <div class="text-caption text-medium-emphasis">{{ item.products }}</div>
              <template v-if="!isVisible('stage')">
                <PartnerStagePath :referral="item.referral" class="mt-2" />
                <div v-if="item.commission && !portal.todayOnly" class="ref-cell__brings">{{ formatCurrencyCents(item.commission) }} a month</div>
              </template>
            </div>
          </div>
        </template>
        <template #item.stage="{ item }"><PartnerStagePath :referral="item.referral" class="py-1" /></template>
        <template #item.via="{ item }"><span class="text-medium-emphasis">{{ item.via }}</span></template>
        <template #item.commission="{ item }">
          <span class="pp-number" :class="{ 'font-weight-medium': item.commission }">{{ item.commission ? formatCurrencyCents(item.commission) : '—' }}</span>
          <div v-if="item.over" class="text-caption text-medium-emphasis">{{ portal.terms.months }} months are over</div>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="!portal.referrals.length"
            icon="handshake"
            title="No referrals yet"
            :description="`Tell us who to talk to. You can follow each one here${portal.todayOnly ? '' : ', and earn a commission when they become a customer'}.`"
            :action-label="portal.locked ? undefined : 'Refer a customer'"
            action-icon="user-plus"
            @action="openForm"
          />
          <MpEmptyState v-else icon="search" title="No referrals here" description="Try another tab or search." />
        </template>
      </v-data-table>
      <p v-if="showsEarlier" class="ref-earlier">
        <span>{{ earlier.customers }} more {{ earlier.customers === 1 ? 'customer' : 'customers' }} from before this portal</span>
        <span v-if="earlier.monthly" class="pp-number text-no-wrap">{{ formatCurrencyCents(earlier.monthly) }}{{ isVisible('commission') ? '' : ' a month' }}</span>
      </p>
    </v-card>

    <MpDrawerWrapper v-model="drawer" :title="shownOne?.company ?? ''" :subtitle="shownOne ? `${shownOne.id} · ${shownOne.website}` : ''">
      <template v-if="shownOne">
        <PartnerSteps :steps="steps" />
        <v-divider />
        <dl class="mp-label-value mp-label-value--inline">
          <div><dt>Interested in</dt><dd>{{ shownOne.products.join(', ') || 'Not said yet' }}</dd></div>
          <div v-if="shownOne.via"><dt>Came from</dt><dd>{{ shownOne.via === LINK ? 'Your referral link' : `Your ${shownOne.via} link` }}</dd></div>
          <div><dt>Contact</dt><dd>{{ shownOne.contact }}<br>{{ shownOne.email }}</dd></div>
          <div v-if="commissionOf(shownOne, portal.terms, today()) && !portal.todayOnly"><dt>Your commission</dt><dd>{{ formatCurrencyCents(commissionOf(shownOne, portal.terms, today())) }} a month</dd></div>
          <div v-if="shownOne.note"><dt>{{ shownOne.via ? 'What they said' : 'Your note' }}</dt><dd>{{ shownOne.note }}</dd></div>
        </dl>
      </template>
    </MpDrawerWrapper>

    <PartnerFormDrawer v-model="adding" :typed="JSON.stringify(form) !== JSON.stringify(blankReferral())" title="Refer a customer" subtitle="Maropost’s sales team contacts them, and you follow it here">
      <MpFormGrid>
        <MpFormSection title="The company" />
        <v-text-field v-model="form.company" label="Company *" placeholder="Harbour Lane Books" :error-messages="problems.company" />
        <v-text-field v-model="form.website" label="Website *" placeholder="harbourlanebooks.com" :error-messages="problems.website" />
        <v-select v-model="form.products" label="Interested in *" :items="MAROPOST_PRODUCTS" multiple chips closable-chips placeholder="Choose" :error-messages="problems.products" />
        <MpFormSection title="Who to talk to" />
        <v-text-field v-model="form.contact" label="Name *" placeholder="Maya Osei" :error-messages="problems.contact" />
        <v-text-field v-model="form.email" label="Email *" type="email" placeholder="maya@harbourlanebooks.com" :error-messages="problems.email" />
        <v-textarea v-model="form.note" label="What should we know?" rows="3" placeholder="They want to move before spring" />
      </MpFormGrid>
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="send">Send referral</v-btn>
      </template>
    </PartnerFormDrawer>
  </div>
</template>

<style scoped lang="scss">
@use './portal';

.ref-cell {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-12);
  padding-block: var(--mp-space-4);

  img {
    flex: none;
    width: var(--mp-component-appMark-size-md);
    height: var(--mp-component-appMark-size-md);
    border-radius: var(--mp-component-appMark-radius-md);
    object-fit: cover;
  }
}

.ref-cell__words {
  flex: 1;
  min-width: 0;
}

.ref-cell__brings {
  margin-top: var(--mp-space-4);
  font-weight: var(--mp-fontWeight-medium);
  font-variant-numeric: tabular-nums;
}

/* The last line of the table's sum: its amount stands under the others. */
.ref-earlier {
  display: flex;
  justify-content: space-between;
  gap: var(--mp-space-16);
  margin: 0;
  padding: var(--mp-component-table-cellPaddingBlock) var(--mp-component-table-cellPaddingInline);
  border-top: 1px solid var(--border-subtle);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

/* The table's own inset on a phone (global.scss). */
@media (max-width: 599.98px) {
  .ref-earlier {
    padding-inline: var(--mp-component-table-cellPaddingInlineCompact);
  }
}
</style>
