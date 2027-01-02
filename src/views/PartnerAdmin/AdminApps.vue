<script setup lang="ts">
// Every app by the stage it is at, from the day a partner sends it to the day it is live. A card opens the app's
// review, where it is moved on. The review agent takes the first look at each. `?tab=sales` is what each app brings in.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminAppSales from './AdminAppSales.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useToast } from '@/composables/useToast'
import { appTopic } from '@/partners/approvals'
import type { PartnerApp } from '@/partners/apps'
import { monthsTo } from '@/partners/earnings'
import { daysText } from '@/partners/maropost'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'
import { usePartnerNetwork } from '@/stores/usePartnerNetwork'

const route = useRoute()
const router = useRouter()
const admin = usePartnerAdmin()
const network = usePartnerNetwork()
const toast = useToast()

const TABS = [{ key: 'review', label: 'Review' }, { key: 'sales', label: 'Sales' }]
const tab = computed({
  get: () => (route.query.tab === 'sales' ? 'sales' : 'review'),
  set: (key) => void router.replace({ query: key === 'sales' ? { tab: key } : {} }),
})
/** In the address too, so that Back from an app finds it again. */
const months = monthsTo(network.now).reverse()
const month = computed({
  get: () => months.find((one) => one.key === route.query.month)?.key ?? months[0]!.key,
  set: (key) => void router.replace({ query: { tab: 'sales', ...(key !== months[0]!.key && { month: key }) } }),
})
const sales = ref<InstanceType<typeof AdminAppSales> | null>(null)

/** The Live column shows the newest few: it only grows. */
const SHOWN = 4
const allLive = ref(false)
const stages = computed(() => admin.stages.map((stage) => {
  const cards = stage.status === 'Live' && !allLive.value ? stage.cards.slice(0, SHOWN) : stage.cards
  return { ...stage, cards, count: stage.cards.length, more: stage.cards.length - cards.length }
}))
/** Left to right. Frozen apps, when there are any, stand over the live ones they were among: a sixth column is off the screen. */
const columns = computed(() => [...stages.value.slice(0, -2).map((stage) => [stage]), stages.value.slice(-2).filter((stage) => stage.status === 'Live' || stage.count)])
/** Whose turn it is with a frozen app. */
function turn(app: PartnerApp): string {
  const request = admin.openRequest(appTopic(app.id))
  if (request) return request.what === 'freeze' ? 'Freeze to approve' : 'Unfreeze to approve'
  return app.frozen?.told ? 'Says it is fixed' : 'With the partner'
}
/** Late with whoever looks at it, or with the second person. */
const late = (id: string) => admin.lateText('apps', id) || admin.lateText('approvals', admin.openRequest(appTopic(id))?.id ?? '')

function letAgent(on: boolean) {
  const approved = admin.letAgentApprove(on)
  if (approved.length) toast.success(`The review agent approved ${approved.map((app) => app.name).join(' and ')}.`, { action: { label: 'Undo', onClick: () => admin.undoAgent(approved) } })
}

const days = (count: number) => (count ? daysText(count) : 'Today')
const NOTHING: Record<string, string> = { Submitted: 'Nothing new', 'In review': 'Nothing being tested', 'Changes requested': 'Nothing with partners', Approved: 'Nothing waiting to go live', Live: 'Nothing live yet' }
const summary = computed(() => {
  const { withUs, longest, daysToApprove } = admin.figures
  return [withUs ? `${withUs} with us${longest ? `, the longest for ${daysText(longest)}` : ''}` : 'Nothing is with us', daysToApprove && `Usually approved in ${daysText(daysToApprove)}`].filter(Boolean).join(' · ')
})
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Apps" :subtitle="tab === 'sales' ? 'What stores paid for each app, and our share of it' : summary">
      <template v-if="tab === 'sales'" #actions>
        <v-select v-model="month" :items="months" item-title="label" item-value="key" aria-label="Month" hide-details class="sales-month" />
        <v-btn variant="outlined" prepend-icon="download" class="text-none" :disabled="!sales?.count" @click="sales?.download()">Download CSV</v-btn>
      </template>
      <template #tabs><MpFilterTabs v-model="tab" :tabs="TABS" aria-label="Review or sales" /></template>
    </MpPageHeader>

    <AdminAppSales v-if="tab === 'sales'" ref="sales" :month="month" />
    <template v-else>
      <div class="board-room"><div class="board" tabindex="0" role="group" aria-label="Apps by stage">
        <div v-for="column in columns" :key="column[column.length - 1]!.status" class="board__column">
          <section v-for="stage in column" :key="stage.status" class="board__stage" :aria-label="`${stage.status}: ${stage.count}`">
            <header class="board__head">
              <MpStatusChip :status="stage.status" type="partner" size="sm" />
              <span class="board__count">{{ stage.count }}</span>
            </header>
            <ul class="board__cards">
              <li v-for="{ app, company, days: spent, waiting } in stage.cards" :key="app.id">
                <RouterLink :to="{ name: 'PartnerAdminApp', params: { appId: app.id } }" class="board__card">
                  <span class="board__who">
                    <PartnerMark :look="app.look" size="sm" />
                    <span class="min-width-0">
                      <span class="board__name">{{ app.name }}</span>
                      <span class="board__muted">{{ company.name }}</span>
                    </span>
                  </span>
                  <span class="board__foot">
                    <span v-if="late(app.id)" class="is-late">{{ late(app.id) }}</span>
                    <span v-if="company.suspended">Partner suspended</span>
                    <span v-else-if="!late(app.id)">{{ days(spent) }}</span>
                    <span v-if="stage.status === 'Submitted' || stage.status === 'In review'">{{ waiting ? `${waiting} for a person` : 'Agent passed all' }}</span>
                    <span v-else-if="stage.status === 'Frozen'">{{ turn(app) }}</span>
                  </span>
                </RouterLink>
              </li>
            </ul>
            <p v-if="!stage.count" class="board__muted ma-0">{{ NOTHING[stage.status] }}</p>
            <v-btn v-if="stage.more" variant="text" size="small" class="text-none" @click="allLive = true">Show {{ stage.more }} more</v-btn>
          </section>
        </div>
      </div></div>

      <v-card flat border rounded="lg" class="mp-card-inset agent">
        <v-icon size="24" color="primary" aria-hidden="true">bot</v-icon>
        <div class="agent__body">
          <div class="font-weight-medium">The review agent checks every app the moment it arrives</div>
          <div class="agent__muted">It passes what a rule can settle and leaves changes to store data and personal data to a person.</div>
        </div>
        <v-switch :model-value="admin.agentApproves" label="Let it approve apps that leave nothing to a person" hide-details class="agent__switch" @update:model-value="(on) => letAgent(!!on)" />
      </v-card>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

.sales-month {
  width: var(--mp-component-menu-minWidth);
}

.agent {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8) var(--mp-space-16);
  font-size: var(--mp-fontSize-14);
}

.agent__body {
  flex: 1 1 320px;
}

.agent__muted {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.agent__switch {
  flex: 0 1 auto;
}

/* The stages side by side; where they do not fit, the board scrolls and the page does not. On a phone one is under the other. */
.board {
  display: grid;
  grid-auto-columns: minmax(210px, 1fr);
  grid-auto-flow: column;
  gap: var(--mp-space-12);
  overflow-x: auto;
  border-radius: var(--mp-component-card-radius);
}

.board:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.board__column {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.board__stage {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-10);
  padding: var(--mp-space-12);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

/* As long as the longest column. */
.board__stage:last-child {
  flex: 1 1 auto;
}

.board__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--mp-space-24);
}

.board__count,
.board__muted,
.board__foot {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.board__cards {
  display: grid;
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  list-style: none;
}

.board__card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-space-12);
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-radius-12);
  background: var(--surface-primary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-14);
  text-decoration: none;
}

.board__card:hover {
  border-color: var(--border-hover);
}

.board__card:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.board__who {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
}

.board__name,
.board__who .board__muted {
  display: block;
}

.board__name {
  font-weight: var(--mp-fontWeight-medium);
}

.board__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0 var(--mp-space-8);
  white-space: nowrap;
}

/* On a smaller laptop the five still stand side by side: less air, and the mark over the name. What is late is in the last one. */
.board-room {
  container-type: inline-size;
}

@container (max-width: 1097px) {
  .board {
    grid-auto-columns: minmax(172px, 1fr);
    gap: var(--mp-space-8);
  }

  .board__stage {
    padding: var(--mp-space-8);
  }

  .board__who {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 760px) {
  .board {
    grid-auto-columns: auto;
    grid-auto-flow: row;
  }

  .board__who {
    flex-direction: row;
    align-items: center;
  }
}
</style>
