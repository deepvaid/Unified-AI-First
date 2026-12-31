<script setup lang="ts">
// Every app by the stage it is at, from the day a partner sends it to the day it is live. A card opens the app's
// review, where it is moved on. The review agent takes the first look at each.
import { computed, ref } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import PartnerFigures from '@/components/partners/PartnerFigures.vue'
import PartnerMark from '@/components/partners/PartnerMark.vue'
import { useToast } from '@/composables/useToast'
import { LATE_AFTER } from '@/partners/maropost'
import { usePartnerAdmin } from '@/stores/usePartnerAdmin'

const admin = usePartnerAdmin()
const toast = useToast()

/** The Live column shows the newest few: it only grows. */
const SHOWN = 4
const allLive = ref(false)
const columns = computed(() => admin.stages.map((stage) => {
  const cards = stage.status === 'Live' && !allLive.value ? stage.cards.slice(0, SHOWN) : stage.cards
  return { ...stage, cards, count: stage.cards.length, more: stage.cards.length - cards.length }
}))
const live = computed(() => admin.stages.find((stage) => stage.status === 'Live')?.cards.length ?? 0)

function letAgent(on: boolean) {
  const approved = admin.letAgentApprove(on)
  if (approved.length) toast.success(`The review agent approved ${approved.join(' and ')}.`)
}

const days = (count: number) => (count === 0 ? 'Today' : `${count} ${count === 1 ? 'day' : 'days'}`)
const NOTHING: Record<string, string> = { Submitted: 'Nothing new', 'In review': 'Nothing being tested', 'Changes requested': 'Nothing with partners', Approved: 'Nothing waiting to go live', Live: 'Nothing live yet' }
const figures = computed(() => [
  { label: 'With us now', icon: 'inbox', value: admin.figures.withUs, subStat: admin.figures.withUs ? `The longest for ${days(admin.figures.longest).toLowerCase()}` : 'Nothing is waiting' },
  { label: 'Usual time to approve', icon: 'timer', value: admin.figures.daysToApprove === null ? '—' : days(admin.figures.daysToApprove), subStat: 'From sent to approved' },
  { label: 'Approved', icon: 'circle-check', value: admin.figures.approved, subStat: 'In the last 90 days' },
  { label: 'Live', icon: 'store', value: live.value, subStat: 'In the app store' },
])
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader title="Apps" subtitle="From the day a partner sends an app to the day it is live" />

    <PartnerFigures :figures="figures" />

    <v-card flat border rounded="lg" class="mp-card-inset agent">
      <v-icon size="24" color="primary" aria-hidden="true">bot</v-icon>
      <div class="agent__body">
        <div class="font-weight-medium">The review agent checks every app the moment it arrives</div>
        <div class="agent__muted">It passes what a rule can settle and leaves changes to store data and personal data to a person.</div>
      </div>
      <v-switch :model-value="admin.agentApproves" label="Let it approve apps that leave nothing to a person" hide-details class="agent__switch" @update:model-value="(on) => letAgent(!!on)" />
    </v-card>

    <div class="board" tabindex="0" role="group" aria-label="Apps by stage">
      <section v-for="column in columns" :key="column.status" class="board__stage" :aria-label="`${column.status}: ${column.count}`">
        <header class="board__head">
          <MpStatusChip :status="column.status" type="partner" size="sm" />
          <span class="board__count">{{ column.count }}</span>
        </header>
        <ul class="board__cards">
          <li v-for="{ app, company, days: spent, withUs, waiting } in column.cards" :key="app.id">
            <RouterLink :to="{ name: 'PartnerAdminApp', params: { appId: app.id } }" class="board__card">
              <span class="board__who">
                <PartnerMark :look="app.look" size="sm" />
                <span class="min-width-0">
                  <span class="board__name">{{ app.name }}</span>
                  <span class="board__muted">{{ company.name }}</span>
                </span>
              </span>
              <span class="board__foot">
                <span :class="{ 'is-late': withUs >= LATE_AFTER }">{{ withUs >= LATE_AFTER ? `Late, ${days(withUs)}` : days(spent) }}</span>
                <span v-if="column.status === 'Submitted' || column.status === 'In review'">{{ waiting ? `${waiting} for a person` : 'Agent passed all' }}</span>
              </span>
            </RouterLink>
          </li>
        </ul>
        <p v-if="!column.count" class="board__muted ma-0">{{ NOTHING[column.status] }}</p>
        <v-btn v-if="column.more" variant="text" size="small" class="text-none" @click="allLive = true">Show {{ column.more }} more</v-btn>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '../PartnerPortal/portal';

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

/* The stages side by side; where they do not fit, the board scrolls and the page does not. */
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

.board__stage {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-10);
  padding: var(--mp-space-12);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-secondary);
  color: var(--on-surface);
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
  justify-content: space-between;
  gap: var(--mp-space-8);
}
</style>
