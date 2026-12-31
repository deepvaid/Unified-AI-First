<script setup lang="ts">
// Every partner, with its tier, which Maropost sets by hand here (MEI-581), and what it brings in.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import AdminApplications from './AdminApplications.vue'
import { useFindInList } from '@/composables/useOpenRecord'
import { useQuickFilter } from '@/composables/useQuickFilter'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import { earnedThisYear } from '@/partners/earnings'
import { PORTAL_HOME } from '@/partners/menu'
import type { PartnerCompany, PartnerTier, PartnerType } from '@/partners/model'
import { PARTNER_TIERS, PARTNER_TYPE_LABELS, isAgency, typesText } from '@/partners/model'
import { activeCustomers } from '@/partners/referrals'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const portal = usePartnerPortal()

const TYPES: PartnerType[] = ['app', 'agency', 'advisor']
/** `?tab=applied` is who asked to become a partner. */
const tab = computed({
  get: () => String(route.query.tab ?? 'all'),
  set: (key) => void router.replace({ query: key === 'all' ? {} : { tab: key } }),
})
const inTab = (company: PartnerCompany, key: string) => key === 'all' || company.types.includes(key as PartnerType)
const tabs = computed(() => [{ key: 'all', label: 'All' }, ...TYPES.map((type) => ({ key: type, label: `${PARTNER_TYPE_LABELS[type]}s` }))]
  .map((one) => ({ ...one, count: network.companies.filter((company) => inTab(company, one.key)).length }))
  .concat({ key: 'applied', label: 'Applied', count: admin.waiting.partners ?? 0 }))

const raise = computed(() => new Map(admin.toRaise.map(({ company, tier }) => [company.id, tier])))
const rows = computed(() => admin.accounts.filter(({ company }) => inTab(company, tab.value)).map(({ company, statements }) => {
  const record = network.recordOf(company.id)
  return {
    id: company.id,
    company,
    name: company.name,
    types: typesText(company),
    tier: PARTNER_TIERS.indexOf(company.tier),
    ready: raise.value.get(company.id),
    apps: record.apps.filter((app) => app.status === 'Live').length,
    customers: activeCustomers(record),
    earned: earnedThisYear(statements, network.now),
    since: company.since,
  }
}).sort((a, b) => Number(!!b.ready) - Number(!!a.ready)))

const HEADERS = [
  { title: 'Partner', key: 'name', minWidth: '220px' },
  { title: 'Tier', key: 'tier', width: '170px' },
  { title: 'Live apps', key: 'apps', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Customers', key: 'customers', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Earned this year', key: 'earned', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Since', key: 'since', align: 'end' as const, hideBelow: 'lg' as const },
  { title: '', key: 'actions', sortable: false, align: 'end' as const, width: '56px' },
]
const { visibleHeaders } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const { chosen: tiers, kept, toolbar, clear } = useQuickFilter('Tier', rows, (row) => [row.company.tier], PARTNER_TIERS)
useFindInList((name) => {
  clear()
  search.value = name
})
const shown = computed(() => matchingRows(kept.value, [...HEADERS, { key: 'types' }], search.value))

const summary = computed(() => {
  const applied = admin.waiting.partners
  return [`${network.companies.length} partners`, raise.value.size && `${raise.value.size} ready for the next tier`, applied ? `${applied} applied and ${applied === 1 ? 'waits' : 'wait'} for an answer` : 'Nobody waits for an answer'].filter(Boolean).join(' · ')
})

function setTier(company: PartnerCompany, tier: PartnerTier) {
  const before = company.tier
  if (tier === before) return
  admin.setTier(company.id, tier)
  toast.success(`${company.name} is now ${tier}. It shows at the top of their portal.`, { action: { label: 'Undo', onClick: () => admin.setTier(company.id, before) } })
}
const canOpen = (id: string) => portal.companies.some((one) => one.id === id)
function openAs(id: string) {
  portal.openCompany(id)
  void router.push(PORTAL_HOME)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Partners" :subtitle="summary">
      <template #actions><v-btn variant="outlined" append-icon="external-link" class="text-none" :to="{ name: 'PartnerApply' }">See the application form</v-btn></template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter partners by type" /></template>
    </MpPageHeader>

    <AdminApplications v-if="tab === 'applied'" />
    <v-card v-else flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-model:search="search" v-model:quick-filter-value="tiers" v-bind="toolbar" search-placeholder="Search partners" :total-count="shown.length" @remove-filter="clear" @clear-filters="clear" />
      <v-data-table :key="tab" :headers="visibleHeaders" :items="shown" item-value="id" no-filter density="comfortable" :items-per-page="25" :hide-default-footer="shown.length <= 25">
        <template #item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <!-- Not on a phone, where the names need its room. -->
            <PartnerMark :look="item.company.look" size="sm" class="d-none d-sm-flex" />
            <div class="min-width-0">
              <div class="font-weight-medium">{{ item.name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.types }}</div>
            </div>
          </div>
        </template>
        <template #item.tier="{ item }">
          <!-- hide-details: a control in a table cell, with no message of its own. -->
          <v-select :model-value="item.company.tier" :items="[...PARTNER_TIERS]" density="compact" hide-details :aria-label="`Tier of ${item.name}`" class="partner-tier" @update:model-value="(tier: PartnerTier) => setTier(item.company, tier)" />
          <v-btn v-if="item.ready" variant="text" size="small" color="primary" class="text-none partner-raise" @click="setTier(item.company, item.ready)">Raise to {{ item.ready }}</v-btn>
        </template>
        <template #item.apps="{ item }"><span class="pp-number">{{ item.apps || '—' }}</span></template>
        <template #item.customers="{ item }"><span class="pp-number">{{ item.customers || '—' }}</span></template>
        <template #item.earned="{ item }"><span class="pp-number">{{ item.earned ? formatCurrency(item.earned) : '—' }}</span></template>
        <template #item.since="{ item }"><span class="pp-number text-medium-emphasis">{{ item.since }}</span></template>
        <template #item.actions="{ item }">
          <MpRowActionsMenu v-if="canOpen(item.id) || isAgency(item.company)" ariaLabel="Partner actions" :itemLabel="item.name">
            <MpMenuItem v-if="isAgency(item.company)" title="Agency profile" icon="store" :to="{ name: 'PartnerAdminProfile', params: { companyId: item.id } }" />
            <MpMenuItem v-if="canOpen(item.id)" title="See their portal" icon="eye" @click="openAs(item.id)" />
          </MpRowActionsMenu>
        </template>
        <template #no-data><MpEmptyState icon="search" title="No partners here" description="Try another tab, filter or search." /></template>
      </v-data-table>
    </v-card>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.partner-raise {
  margin-inline-start: calc(-1 * var(--mp-space-8));
}

.partner-tier {
  min-width: 124px;
  max-width: 160px;
}
</style>
