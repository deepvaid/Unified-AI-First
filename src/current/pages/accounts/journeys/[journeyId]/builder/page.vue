<script setup lang="ts">
// Journey Builder — live /accounts/:accountId/journeys/:journeyId/builder
// (docs/current-app/specs/journey-builder.md). A full-bleed canvas inside the app shell: the journey
// name centred at the top, the palette at the left, a search button at the top right and the action
// bar at the bottom right. A journey with items shows live's three steps (Abandoned Cart → Email 1 →
// End); the first journey is an empty draft. Steps are added from the palette, moved, connected,
// copied, removed and edited in memory only: nothing saves, publishes or activates.
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { cur } from '../../../../../paths'
import { journeyRows } from '../../data'
import BuilderCanvas from './BuilderCanvas.vue'
import StepSettingsDialog from './StepSettingsDialog.vue'
import {
  PALETTE, addStep, connect, copyStep, detachStep, removeStep, sampleGraph,
  type JourneyGraph, type JourneyStep, type StepValues,
} from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const journeyId = String(route.params.journeyId)
const journey = journeyRows.find((row) => String(row.id) === journeyId) ?? journeyRows[0]!

const graph = reactive<JourneyGraph>(sampleGraph(journey))
const selectedId = ref<number | null>(null)

const dragging = ref(false)
const searchOpen = ref(false)
const query = ref('')

function paletteDragStart(event: DragEvent, item: string) {
  event.dataTransfer?.setData('text/plain', item)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}

function moveStep(id: number, x: number, y: number) {
  const step = graph.steps.find((s) => s.id === id)
  if (step) Object.assign(step, { x, y })
}

function remove(id: number) {
  removeStep(graph, id)
  if (selectedId.value === id) selectedId.value = null
}

// ── Settings ──
const settingsOpen = ref(false)
const settingsStep = ref<JourneyStep | null>(null)

function openSettings(id: number) {
  settingsStep.value = graph.steps.find((s) => s.id === id) ?? null
  settingsOpen.value = settingsStep.value !== null
}

function saveSettings(values: StepValues) {
  if (settingsStep.value) settingsStep.value.values = values
}

function detachSettings() {
  if (settingsStep.value) detachStep(graph, settingsStep.value.id)
  settingsOpen.value = false
}

function removeSettings() {
  if (settingsStep.value) remove(settingsStep.value.id)
  settingsOpen.value = false
}

// ── Exit ──
const exitOpen = ref(false)
</script>

<template>
  <div class="mp-frame-fill cur-builder">
    <aside class="cur-builder__palette" aria-label="Journey items">
      <v-switch v-model="dragging" label="Drag" density="compact" class="cur-builder__drag" />
      <section v-for="group in PALETTE" :key="group.title" :data-palette-group="group.title" class="cur-builder__group">
        <h2 class="cur-builder__group-title">{{ group.title }}</h2>
        <v-btn
          v-for="item in group.items"
          :key="item"
          block
          variant="flat"
          draggable="true"
          :class="['cur-builder__item', `cur-builder__item--${group.tone}`]"
          @dragstart="paletteDragStart($event, item)"
        >{{ item }}</v-btn>
      </section>
    </aside>

    <BuilderCanvas
      v-model:selected="selectedId"
      :graph="graph"
      class="cur-builder__canvas"
      @open="openSettings"
      @add="(type, x, y) => addStep(graph, type, x, y)"
      @move="moveStep"
      @connect="(from, to) => connect(graph, from, to)"
      @copy="(id) => copyStep(graph, id)"
      @remove="remove"
    >
      <h1 class="cur-builder__title">{{ journey.name }}</h1>

      <div class="cur-builder__search">
        <template v-if="searchOpen">
          <v-text-field
            v-model="query"
            aria-label="Search contacts"
            placeholder="Email, Phone Number or Contact ID"
            hide-details
            class="cur-builder__search-field"
          />
          <v-btn color="primary" variant="flat" icon="search" aria-label="Find contact" />
        </template>
        <v-btn
          v-else
          color="secondary"
          variant="flat"
          icon="search"
          aria-label="Search contacts"
          @click="searchOpen = true"
        />
      </div>

      <div class="cur-builder__actions">
        <v-btn color="secondary" variant="flat" prepend-icon="save">Save as Draft</v-btn>
        <v-btn color="secondary" variant="flat" prepend-icon="save">Save</v-btn>
        <v-btn color="secondary" variant="flat" prepend-icon="eraser">Clear</v-btn>
        <v-btn color="secondary" variant="flat" prepend-icon="log-out" @click="exitOpen = true">Exit</v-btn>
      </div>
    </BuilderCanvas>

    <StepSettingsDialog
      v-model="settingsOpen"
      :step="settingsStep"
      :accountId="accountId"
      :journeyId="journeyId"
      @save="saveSettings"
      @detach="detachSettings"
      @remove="removeSettings"
    />

    <MpConfirmDialog
      v-model="exitOpen"
      title="Exit journey"
      message="Changes which are not saved will be lost. Do you wish to continue?"
      confirmLabel="Ok"
      @confirm="router.push(cur(`/accounts/${accountId}/journeys`))"
    />
  </div>
</template>

<style scoped>
.cur-builder {
  display: flex;
  background: rgb(var(--v-theme-surface));
}

.cur-builder__palette {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) * 2 + var(--mp-space-32));
  padding: var(--mp-space-8) var(--mp-space-12);
  overflow-y: auto;
  background: rgb(var(--v-theme-surface));
  border-right: 1px solid rgb(var(--v-theme-on-surface), 0.12);
}

.cur-builder__drag {
  display: flex;
  justify-content: flex-end;
}

/* live puts the word before the toggle */
.cur-builder__drag :deep(.v-selection-control) {
  flex-direction: row-reverse;
  gap: var(--mp-space-8);
}

.cur-builder__group {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  margin-bottom: var(--mp-space-16);
}

.cur-builder__group-title {
  margin: 0;
  font-size: var(--mp-fontSize-12);
  font-weight: 400;
  text-align: center;
  color: rgb(var(--v-theme-on-surface), 0.6);
}

.cur-builder__item {
  font-size: var(--mp-fontSize-12);
}

.cur-builder__item--sky { background: var(--tag-sky-container); color: var(--tag-sky-on-container); }
.cur-builder__item--green { background: var(--tag-green-container); color: var(--tag-green-on-container); }
.cur-builder__item--blue { background: var(--tag-blue-container); color: var(--tag-blue-on-container); }
.cur-builder__item--violet { background: var(--tag-violet-container); color: var(--tag-violet-on-container); }
.cur-builder__item--red { background: var(--tag-red-container); color: var(--tag-red-on-container); }

.cur-builder__canvas {
  flex: 1 1 auto;
  min-width: 0;
}

/* Over the canvas, but a drop or a click on the name lands on the canvas. */
.cur-builder__title {
  margin: 0;
  padding-top: var(--mp-space-12);
  text-align: center;
  font-size: var(--mp-fontSize-20);
  font-weight: 500;
  pointer-events: none;
}

.cur-builder__search {
  position: absolute;
  top: var(--mp-space-12);
  right: var(--mp-space-12);
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.cur-builder__search-field {
  width: calc(var(--mp-space-80) * 3);
}

.cur-builder__actions {
  position: absolute;
  right: var(--mp-space-12);
  bottom: var(--mp-space-12);
  display: flex;
  gap: var(--mp-space-8);
}
</style>
