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
import PartnerAppTile from '@/components/partners/PartnerAppTile.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useNewForm } from '@/composables/useOpenRecord'
import { useResponsiveTableHeaders } from '@/composables/useResponsiveTableHeaders'
import { useToast } from '@/composables/useToast'
import type { PartnerApp } from '@/partners/apps'
import { everyApp, findApps } from '@/partners/appStore'
import { APP_CATEGORIES, SUMMARY_MAX, appSlug, installsText, storesAt } from '@/partners/apps'
import { withMaropost } from '@/partners/maropost'
import { storePicture } from '@/partners/pictures'
import { ratesNote } from '@/partners/rates'
import { ratingOf } from '@/partners/model'
import { shownStatus } from '@/partners/suspension'
import { appNext } from '@/partners/tasks'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'
import { usePartnerPortal } from '@/stores/usePartnerPortal'
import { formatCurrency } from '@/utils/formatCurrency'
import { matchingRows } from '@/utils/matchingCount'
import { inControlCell } from '@/utils/rowClick'

const router = useRouter()
const toast = useToast()
const portal = usePartnerPortal()
const network = usePartnerNetwork()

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
  /** Where what is next is done; absent while nothing waits for the partner. */
  nextAt: withMaropost(app) ? undefined : portal.tasks.find((task) => task.to.params?.appId === app.id)?.to,
})))
type Row = (typeof rows.value)[number]

const most = computed(() => findApps(network.apps, everyApp()).slice(0, 3))
const summary = computed(() => {
  if (!portal.apps.length) return 'Everything you build for Maropost stores, from first idea to live'
  const stores = portal.apps.reduce((total, app) => total + storesAt(app), 0)
  const month = portal.statements[portal.statements.length - 1]!
  return [`${portal.apps.length} ${portal.apps.length === 1 ? 'app' : 'apps'}`, stores && installsText(stores), month.apps && `${formatCurrency(month.apps)} in ${month.month.label}`].filter(Boolean).join(' · ')
})

const HEADERS = [
  { title: 'App', key: 'name', minWidth: '240px' },
  { title: 'Status', key: 'status', hideBelow: 'sm' as const },
  { title: 'What is next', key: 'next', hideBelow: 'md' as const },
  { title: 'Stores', key: 'stores', align: 'end' as const, hideBelow: 'md' as const },
  { title: 'Rating', key: 'rating', align: 'end' as const, hideBelow: 'lg' as const },
  { title: 'This month', key: 'revenue', align: 'end' as const, hideBelow: 'md' as const },
  { title: '', key: 'actions', sortable: false, align: 'end' as const, width: '56px' },
]
const { visibleHeaders, isVisible } = useResponsiveTableHeaders(HEADERS)
const search = ref('')
const shown = computed(() => matchingRows(rows.value, [...HEADERS, { key: 'category' }, { key: 'id' }], search.value))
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
      <template v-if="portal.apps.length" #actions>
        <v-btn color="primary" variant="flat" prepend-icon="plus" class="text-none" @click="openAdd">Add app</v-btn>
      </template>
      <template v-if="portal.apps.length" #tabs>
        <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Filter apps by who has them" />
      </template>
    </MpPageHeader>

    <v-card v-if="!portal.apps.length" flat border rounded="lg">
      <MpEmptyState icon="blocks" title="No apps yet" description="A name is enough to start. You can fill in the rest while you build." action-label="Add app" action-icon="plus" @action="openAdd" />
    </v-card>

    <v-card v-else flat border rounded="lg" class="overflow-hidden">
      <MpDataTableToolbar v-model:search="search" search-placeholder="Search apps" :total-count="shown.length" />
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
          <div class="app-cell">
            <span class="app-cell__picture">
              <img v-if="storePicture(item.app)" :src="storePicture(item.app)" alt="" width="640" height="400" loading="lazy">
              <PartnerMark :look="item.app.look" size="sm" />
            </span>
            <div class="min-width-0" :class="{ 'app-cell__words': !isVisible('next') }">
              <RouterLink :to="appRoute(item.id)" class="mp-link" @click.stop>{{ item.name }}</RouterLink>
              <div v-if="isVisible('next')" class="text-caption text-medium-emphasis">ID {{ item.id }}</div>
              <div v-else class="app-cell__next"><RouterLink v-if="item.nextAt" :to="item.nextAt" class="mp-link" @click.stop>{{ item.next }}</RouterLink><template v-else>{{ item.next }}</template></div>
              <MpStatusChip v-if="!isVisible('status')" :status="item.status" type="partner" size="sm" class="mt-1" />
            </div>
          </div>
        </template>
        <template #item.status="{ item }"><MpStatusChip :status="item.status" type="partner" size="sm" /></template>
        <template #item.stores="{ item }"><span class="pp-number">{{ item.stores ? item.stores.toLocaleString('en-US') : '—' }}</span></template>
        <template #item.rating="{ item }"><span class="pp-number">{{ item.rating ? item.rating.toFixed(1) : '—' }}</span></template>
        <template #item.revenue="{ item }"><span class="pp-number">{{ item.revenue ? formatCurrency(item.revenue) : '—' }}</span></template>
        <template #item.next="{ item }"><RouterLink v-if="item.nextAt" :to="item.nextAt" class="mp-link" @click.stop>{{ item.next }}</RouterLink><span v-else class="text-medium-emphasis">{{ item.next }}</span></template>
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
          <MpEmptyState icon="search" title="No apps here" description="Try another tab or search." />
        </template>
      </v-data-table>
    </v-card>
    <!-- Nothing of its own yet: what others made, and how it looks in the store. -->
    <section v-if="!portal.apps.length" class="app-others" aria-labelledby="app-others">
      <h2 id="app-others">What stores install most</h2>
      <ul>
        <li v-for="{ app } in most" :key="app.id"><PartnerAppTile :app="app" density="compact" :to="{ name: 'PartnerAppPage', params: { slug: appSlug(app) } }" /></li>
      </ul>
    </section>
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
@use '@/design-tokens/generated/variables' as *;
@use './portal';

.app-cell {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
}

/* The app at work, with its logo on the corner that none of the apps' screens reach. One without a picture yet is its logo
   on an empty frame. */
.app-cell__picture {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: var(--mp-space-80);
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-radius-10);
  background: var(--surface-secondary);

  img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    object-fit: cover;
  }

  img + :deep(.partner-mark) {
    position: absolute;
    inset: calc(-1 * var(--mp-space-6)) auto auto calc(-1 * var(--mp-space-6));
    width: var(--mp-space-24);
    height: var(--mp-space-24);
    border-radius: var(--mp-radius-8);
    box-shadow: 0 0 0 2px var(--surface-primary);
  }
}

.app-cell__next {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

/* Name and what is next in one cell: the name leads, and a thumb hits the one it means. */
.app-cell__words {
  > a {
    color: var(--on-surface);
  }

  a {
    display: inline-block;
    padding-block: var(--mp-space-4);
  }
}

.app-others {
  margin-top: var(--mp-space-16);

  h2 {
    margin: 0 0 var(--mp-space-16);
    font-size: var(--mp-fontSize-20);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-snug);
  }

  ul {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--mp-space-24);
    margin: 0;
    padding: 0;
    list-style: none;
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .app-others ul {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
