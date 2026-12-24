<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type ComponentPublicInstance } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpKpiCard from '@/components/MpKpiCard.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import MpLoader from '@/components/MpLoader.vue'
import { makeRecords } from './placeholder'

// LOADER TEMPLATE — MpLoader in the four places a wait shows, each with its hand-over: the loader
// fades where it stands and the content rises into the same place. A demo: the app's own skeletons
// and spinners stay as they are.

const place = ref('page')
const tabs = [
  { label: 'Whole page', key: 'page' },
  { label: 'In a card', key: 'card' },
  { label: 'In a button', key: 'button' },
  { label: 'With progress', key: 'progress' },
]

const records = makeRecords(6)

/* Two laps of the ring, so the loop can be judged before the content arrives. */
const WAIT = 3800
const loading = ref(true)
const progress = ref(0)
const replayButton = ref<ComponentPublicInstance | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

/** Uneven on purpose: a real import does not move in equal steps. */
function advance() {
  progress.value = Math.min(100, progress.value + 4 + ((progress.value * 7) % 13))
  timer = setTimeout(progress.value < 100 ? advance : finish, progress.value < 100 ? 320 : 700)
}

function finish() {
  loading.value = false
}

/** The keyboard still reaches a button that is saving; the wait it started goes on. */
function save() {
  if (!loading.value) replay()
}

/** Import again goes with the content it stands in, so the focus moves to Replay. */
function importAgain() {
  replayButton.value?.$el.focus()
  replay()
}

function replay() {
  clearTimeout(timer)
  loading.value = true
  progress.value = 0
  timer = setTimeout(place.value === 'progress' ? advance : finish, place.value === 'progress' ? 600 : WAIT)
}

watch(place, replay, { immediate: true })
onBeforeUnmount(() => clearTimeout(timer))

const buttonStatus = computed(() => (loading.value ? 'Saving…' : 'Saved'))

/* One live region for the page, there from the start, so the end of a wait is announced as well as its beginning. */
const announced: Record<string, [string, string]> = {
  page: ['Loading records', 'Records loaded'],
  card: ['Loading recent records', 'Recent records loaded'],
  button: ['Saving', 'Saved'],
  progress: ['Importing records', 'Records imported'],
}
const announcement = computed(() => announced[place.value]![loading.value ? 0 : 1])
</script>

<template>
  <div class="h-100 d-flex flex-column gap-5">
    <MpPageHeader
      eyebrow="Section · Loader"
      title="Loader"
      subtitle="Da Vinci’s ring of dots while something is on its way, and how it hands over to the content"
    >
      <template #actions>
        <v-btn ref="replayButton" color="primary" variant="flat" prepend-icon="rotate-ccw" class="text-none" @click="replay">Replay</v-btn>
      </template>
      <template #tabs>
        <MpFilterTabs v-model="place" :tabs="tabs" aria-label="Choose where the loader shows" />
      </template>
    </MpPageHeader>
    <div role="status" class="d-sr-only">{{ announcement }}</div>

    <!-- Whole page: lg, named, centred where the content will be -->
    <v-card v-if="place === 'page'" variant="flat" border rounded="lg" class="tpl-handover tpl-handover--page flex-grow-1">
      <Transition name="tpl-handover">
        <div v-if="loading" key="wait" class="tpl-handover__centred"><MpLoader silent size="lg" label="Loading records" /></div>
        <div v-else key="content" class="tpl-handover__content mp-card-inset">
          <MpSectionHeader title="Records" :heading-level="2" />
          <MpListRow
            v-for="record in records"
            :key="record.id"
            variant="divided"
            :title="record.name"
            :subtitle="record.category"
          >
            <template #trailing><MpStatusChip :status="record.status" size="sm" /></template>
          </MpListRow>
        </div>
      </Transition>
    </v-card>

    <!-- In a card: md. The cards beside it are already here, and nothing moves when it arrives.
         On a narrow screen it comes first, where it can be seen -->
    <v-row v-else-if="place === 'card'" class="flex-grow-0">
      <v-col cols="12" md="4"><MpKpiCard label="Figure A" value="Value 01" icon="chart-line" /></v-col>
      <v-col cols="12" md="4"><MpKpiCard label="Figure B" value="Value 02" icon="chart-line" /></v-col>
      <v-col cols="12" md="4"><MpKpiCard label="Figure C" value="Value 03" icon="chart-line" /></v-col>
      <v-col cols="12" order="first" order-md="last">
        <v-card variant="flat" border rounded="lg" class="mp-card-inset">
          <MpSectionHeader title="Recent records" :heading-level="2" />
          <div class="tpl-handover tpl-handover--card">
            <Transition name="tpl-handover">
              <div v-if="loading" key="wait" class="tpl-handover__centred"><MpLoader silent label="Loading recent records" /></div>
              <div v-else key="content" class="tpl-handover__content">
                <MpListRow
                  v-for="record in records.slice(0, 4)"
                  :key="record.id"
                  variant="divided"
                  :title="record.name"
                  :meta="record.updated"
                />
              </div>
            </Transition>
          </div>
        </v-card>
      </v-col>
    </v-row>

    <!-- In a button: sm, in the button's own ink; the button keeps its width -->
    <v-card v-else-if="place === 'button'" variant="flat" border rounded="lg" class="mp-card-inset">
      <MpSectionHeader title="Saving" :heading-level="2" />
      <div class="d-flex flex-wrap align-center gap-3">
        <v-btn color="primary" variant="flat" class="text-none" :loading="loading" @click="save">
          Save changes
          <template #loader><MpLoader silent size="sm" /></template>
        </v-btn>
        <v-btn variant="outlined" class="text-none" :loading="loading" @click="save">
          Save as draft
          <template #loader><MpLoader silent size="sm" /></template>
        </v-btn>
        <div class="tpl-inline-wait">
          <MpLoader v-if="loading" silent size="sm" />
          <v-icon v-else color="success" :size="20">circle-check</v-icon>
          <span class="text-body-2 text-medium-emphasis">{{ buttonStatus }}</span>
        </div>
      </div>
    </v-card>

    <!-- With progress: the dots fill round the ring -->
    <v-card v-else variant="flat" border rounded="lg" class="tpl-handover tpl-handover--page flex-grow-1">
      <Transition name="tpl-handover">
        <div v-if="loading" key="wait" class="tpl-handover__centred">
          <MpLoader silent size="lg" label="Importing records" :value="progress" />
        </div>
        <div v-else key="content" class="tpl-handover__centred">
          <MpEmptyState
            emphasis="prominent"
            illustration="start-here"
            title="Records imported"
            description="Every record is in its list and ready to use."
            action-label="Import again"
            action-icon="rotate-ccw"
            @action="importAgain"
          />
        </div>
      </Transition>
    </v-card>
  </div>
</template>

<style scoped>
/* The loader and the content share one grid cell, so the place never collapses between them. */
.tpl-handover {
  display: grid;
}

.tpl-handover--page {
  flex-shrink: 0;
  min-height: var(--mp-component-state-minHeightProminent);
}

.tpl-handover--card {
  min-height: var(--mp-component-state-minHeight);
}

.tpl-handover__centred,
.tpl-handover__content {
  grid-area: 1 / 1;
  min-width: 0;
}

.tpl-handover__centred {
  display: grid;
  place-items: center;
}

/* The loader lets go first; the content comes up under it, a beat behind. */
.tpl-handover-leave-active {
  transition: opacity var(--dur-base) var(--ease-exit), transform var(--dur-base) var(--ease-exit);
}

.tpl-handover-enter-active {
  transition: opacity var(--dur-entrance) var(--ease) var(--dur-fast), transform var(--dur-entrance) var(--ease) var(--dur-fast);
}

.tpl-handover-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

.tpl-handover-enter-from {
  opacity: 0;
  transform: translateY(var(--mp-space-16));
}

@media (prefers-reduced-motion: reduce) {
  .tpl-handover-enter-active,
  .tpl-handover-leave-active {
    transition: none;
  }
}

.tpl-inline-wait {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
}
</style>
