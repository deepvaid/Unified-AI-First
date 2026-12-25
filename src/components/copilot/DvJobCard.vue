<script setup lang="ts">
import { computed } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import type { JobAct, JobCardProps } from '@/davinci/jobs/card'

/**
 * DvJobCard — a job Da Vinci does in the account, before and after: what it found or what will change, and
 * the one button. "Confirm" jobs happen when it is pressed, and can be undone here where the app can undo;
 * the others open the page that finishes them, with the form filled in. Nothing happens before the press.
 */
const props = defineProps<JobCardProps>()

const emit = defineEmits<{
  /** Do what the card says. */
  confirm: []
  /** Go to the page that shows or finishes it. */
  open: [act: JobAct]
  undo: []
}>()

const CLOSED = 'This was not confirmed. Ask again for up-to-date details.'
const outcome = computed(() => (props.state === 'closed' ? CLOSED : props.result))

// Undo comes up where Confirm was: the second click of a double-click took back what the first had just done.
const SECOND_CLICK_MS = 700
let confirmedAt = -SECOND_CLICK_MS

function press() {
  if (props.button?.does === 'open') return emit('open', props.button.act)
  confirmedAt = performance.now()
  emit('confirm')
}

function undoIt() {
  if (performance.now() - confirmedAt >= SECOND_CLICK_MS) emit('undo')
}
</script>

<template>
  <v-card flat border rounded="lg" class="dv-job-card" role="group" :aria-label="title">
    <MpListRow emphasis="prominent" :title="title" :subtitle="subtitle" class="dv-job-card__head">
      <template #lead>
        <v-avatar size="32" color="primary" variant="tonal">
          <v-icon size="18">{{ state === 'done' ? 'check' : icon }}</v-icon>
        </v-avatar>
      </template>
    </MpListRow>

    <div v-if="statuses?.length" class="dv-job-card__statuses">
      <MpStatusChip v-for="entry in statuses" :key="entry.type" :status="entry.status" :type="entry.type" size="sm" />
    </div>

    <dl v-if="rows?.length" class="mp-label-value mp-label-value--inline dv-job-card__rows">
      <div v-for="row in rows" :key="row.label">
        <dt>{{ row.label }}</dt>
        <dd>
          <template v-if="row.was"><s class="dv-job-card__was">{{ row.was }}</s> {{ row.value }}</template>
          <template v-else>{{ row.value }}</template>
        </dd>
      </div>
    </dl>

    <MpListRow v-for="item in items" :key="item.id" variant="divided" :subtitle="item.subtitle" class="dv-job-card__item">
      <template #title>
        <span class="dv-job-card__item-title">
          {{ item.title }}
          <MpStatusChip v-for="entry in item.statuses" :key="entry.type" :status="entry.status" :type="entry.type" size="sm" />
        </span>
      </template>
      <template #trailing>
        <v-btn variant="outlined" size="small" class="text-none" :aria-label="`Open ${item.title}`" @click="emit('open', item.act)">Open</v-btn>
      </template>
    </MpListRow>

    <div v-if="outcome || button" class="dv-job-card__foot">
      <p v-if="outcome" class="dv-job-card__outcome" role="status">{{ outcome }}</p>
      <v-btn v-if="state === 'done' && undo" variant="text" size="small" prepend-icon="undo-2" class="text-none" @click="undoIt">Undo</v-btn>
      <v-btn v-if="state === 'open' && button" color="primary" variant="flat" size="small" class="text-none" @click="press">{{ button.label }}</v-btn>
    </div>
  </v-card>
</template>

<style scoped>
.v-card.dv-job-card {
  border-radius: var(--mp-radius-12) !important;
}

.dv-job-card__head,
.dv-job-card__item {
  padding-inline: var(--mp-component-card-paddingCompact);
}

/* Under the title, past the 32px disc and the row's gap. */
.dv-job-card__statuses,
.dv-job-card__rows {
  padding-inline: calc(var(--mp-component-card-paddingCompact) + var(--mp-space-32) + var(--mp-component-listItem-gap)) var(--mp-component-card-paddingCompact);
}

.dv-job-card__statuses {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-6);
}

.dv-job-card__rows {
  padding-block: var(--mp-space-10) 0;
  row-gap: var(--mp-space-6);
}

.dv-job-card__was {
  color: var(--on-surface-muted);
}

.dv-job-card__item-title {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
}

.dv-job-card__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--mp-space-8);
  padding: var(--mp-component-card-paddingCompact);
}

.dv-job-card__outcome {
  flex: 1 1 var(--mp-component-toolbar-titleMinWidth);
  margin: 0;
  font-size: var(--mp-text-body-fontSize);
  color: var(--on-surface);
}
</style>
