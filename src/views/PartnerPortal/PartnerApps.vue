<script setup lang="ts">
// My apps: every app the partner makes, whatever its state, with its ID. An app can be added with just
// a name and filled in later (MEI-581).
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpDataTableToolbar from '@/components/MpDataTableToolbar.vue'
import PartnerFormDrawer from '@/components/partners/PartnerFormDrawer.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useNewForm } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { PartnerApp } from '@/partners/apps'
import { APP_CATEGORIES, SUMMARY_MAX, installsText, storesAt } from '@/partners/apps'
import { withMaropost } from '@/partners/maropost'
import { ratesNote } from '@/partners/rates'
import { ratingOf } from '@/partners/model'
import { shownStatus } from '@/partners/suspension'
import { appNext } from '@/partners/tasks'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'
import { inControlCell } from '@/utils/rowClick'

const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()

const isLive = (app: PartnerApp) => app.status === 'Live' && !portal.suspended
const GROUPS: { key: string; label: string; holds: (app: PartnerApp) => boolean }[] = [
  { key: 'all', label: 'All', holds: () => true },
  // Nothing of a suspended partner is live: it is the partner's to fix.
  { key: 'yours', label: 'With you', holds: (app) => !isLive(app) && !withMaropost(app) },
  { key: 'maropost', label: 'With Maropost', holds: withMaropost },
  { key: 'live', label: 'Live', holds: isLive },
]
const inGroup = (app: PartnerApp, key: string) => GROUPS.find((group) => group.key === key)!.holds(app)
const tab = ref('all')
const tabs = computed(() => GROUPS.map(({ key, label }) => ({ key, label, count: portal.apps.filter((app) => inGroup(app, key)).length })))

const revenue = computed(() => new Map(portal.statements[portal.statements.length - 1]!.lines.map((line) => [line.id, line.earned])))
const rows = computed(() => portal.apps.filter((app) => inGroup(app, tab.value)).map((app) => ({
  id: app.id,
  app,
  name: app.name,
  category: app.category,
  status: shownStatus(app.status, !!portal.suspended),
  stores: storesAt(app),
  rating: ratingOf(app.reviews)?.average ?? 0,
  revenue: revenue.value.get(app.id) ?? 0,
  next: appNext(app, !!portal.suspended),
})))
type Row = (typeof rows.value)[number]

const summary = computed(() => {
  if (!portal.apps.length) return 'Everything you build for Maropost stores, from first idea to live'
  const stores = portal.apps.reduce((total, app) => total + storesAt(app), 0)
  const month = portal.statements[portal.statements.length - 1]!
  return [`${portal.apps.length} ${portal.apps.length === 1 ? 'app' : 'apps'}`, stores && installsText(stores), month.apps && `${formatCurrency(month.apps)} in ${month.month.label}`].filter(Boolean).join(' · ')
})

const HEADERS = [
  { title: 'App', key: 'name', minWidth: '200px' },
  { title: 'Status', key: 'status', hideBelow: 'sm' as const },
  { title: 'What is next', key: 'next', hideBelow: 'md' as const },
  { title: 'App ID', key: 'id', hideBelow: 'lg' as const },
  { title: 'Stores', key: 'stores', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Rating', key: 'rating', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'Revenue this month', key: 'revenue', align: 'end' as const, hideBelow: 'md' as const },
  { title: '', key: 'actions', sortable: false, align: 'end' as const, width: '56px' },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const shown = computed(() => matchingRows(rows.value, [...HEADERS, { key: 'category' }], search.value))
const appRoute = (id: string) => ({ name: 'PartnerApp', params: { appId: id } })
const openRow = (event: Event, { item }: { item: Row }) => { if (!inControlCell(event)) void router.push(appRoute(item.id)) }

/* ── Add app ── */
const adding = ref(false)
const tried = ref(false)
const blank = () => ({ name: '', category: '', summary: '' })
const form = ref(blank())
const typed = computed(() => !!(form.value.name || form.value.category || form.value.summary))
const nameField = ref<HTMLInputElement | null>(null)
const nameProblem = computed(() => (tried.value ? portal.nameProblem(form.value.name) : ''))
async function openAdd() {
  form.value = blank()
  tried.value = false
  adding.value = true
  // Once the drawer has slid in: it takes the focus itself first.
  await nextTick()
  setTimeout(() => nameField.value?.focus(), 250)
}
useNewForm(openAdd)
function add() {
  tried.value = true
  if (nameProblem.value) return
  const app = portal.addApp(form.value.name, form.value.category, form.value.summary)
  adding.value = false
  toast.success(`${app.name} added. Its app ID is ${app.id}.`)
  void router.push(appRoute(app.id))
}

/* ── Delete a draft ── */
const deleting = ref<PartnerApp | null>(null)
const confirmDelete = computed({ get: () => !!deleting.value, set: (open) => { if (!open) deleting.value = null } })
function deleteDraft() {
  if (!deleting.value) return
  portal.deleteDraft(deleting.value.id)
  toast.success(`${deleting.value.name} deleted.`)
}
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="My apps" :subtitle="summary">
      <template #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="openAdd">Add app</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter apps by who has them" />
      </template>
    </MpPageHeader>

    <v-card flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-if="portal.apps.length" v-model:search="search" search-placeholder="Search apps" :total-count="shown.length" />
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
        @click:row="openRow"
      >
        <template #item.name="{ item }">
          <div class="d-flex align-center gap-3">
            <PartnerMark :look="item.app.look" size="sm" />
            <div class="min-width-0">
              <RouterLink :to="appRoute(item.id)" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
              <div class="text-caption text-medium-emphasis">{{ isVisible('next') ? item.category || 'No category yet' : item.next }}</div>
              <MpStatusChip v-if="!isVisible('status')" :status="item.status" type="partner" size="sm" class="mt-1" />
            </div>
          </div>
        </template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="partner" size="sm" /></template>
        <template #item.id="{ item }"><span class="pp-number">{{ item.id }}</span></template>
        <template #item.stores="{ item }"><span class="pp-number">{{ item.stores ? item.stores.toLocaleString('en-US') : '—' }}</span></template>
        <template #item.rating="{ item }"><span class="pp-number">{{ item.rating ? item.rating.toFixed(1) : '—' }}</span></template>
        <template #item.revenue="{ item }"><span class="pp-number">{{ item.revenue ? formatCurrency(item.revenue) : '—' }}</span></template>
        <template #item.next="{ item }"><span class="text-medium-emphasis">{{ item.next }}</span></template>
        <template #item.actions="{ item }">
          <div @click.stop>
            <MpRowActionsMenu ariaLabel="App actions" :itemLabel="item.name">
              <MpMenuItem title="Open" icon="arrow-right" :to="appRoute(item.id)" />
              <MpMenuItem title="Keys" icon="key-round" :to="{ ...appRoute(item.id), query: { tab: 'keys' } }" />
              <template v-if="item.status === 'Draft'">
                <v-divider class="my-1" />
                <MpMenuItem title="Delete draft" icon="trash-2" danger @click="deleting = item.app" />
              </template>
            </MpRowActionsMenu>
          </div>
        </template>
        <template #no-data>
          <MpEmptyState
            v-if="!portal.apps.length"
            icon="blocks"
            title="No apps yet"
            description="A name is enough to start. You can fill in the rest while you build."
            action-label="Add app"
            action-icon="plus"
            @action="openAdd"
          />
          <MpEmptyState v-else icon="search" title="No apps here" description="Try another tab or search." />
        </template>
      </v-data-table>
    </v-card>
    <p v-if="revenue.size" class="text-caption text-medium-emphasis mb-0">{{ ratesNote(portal.company, portal.ownTerms, 'apps') }}</p>

    <PartnerFormDrawer v-model="adding" :typed="typed" title="Add app" subtitle="You can change all of this later">
      <MpFormGrid>
        <v-text-field ref="nameField" v-model="form.name" label="Name *" placeholder="Slotwise Delivery" :error-messages="nameProblem" @keydown.enter="add" />
        <v-select :model-value="form.category || null" label="Category" placeholder="Choose" :items="APP_CATEGORIES" @update:model-value="(category: string) => { form.category = category }" />
        <v-text-field v-model="form.summary" label="One-line summary" placeholder="Let shoppers pick a delivery day and time" :maxlength="SUMMARY_MAX" :counter="SUMMARY_MAX" />
      </MpFormGrid>
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="add">Add app</v-btn>
      </template>
    </PartnerFormDrawer>

    <MpConfirmDialog
      v-model="confirmDelete"
      title="Delete this draft?"
      :message="`${deleting?.name} and its sandbox key are removed. This cannot be undone.`"
      confirm-label="Delete draft"
      danger
      @confirm="deleteDraft"
    />
  </div>
</template>

<style scoped lang="scss">
@use './portal';
</style>
