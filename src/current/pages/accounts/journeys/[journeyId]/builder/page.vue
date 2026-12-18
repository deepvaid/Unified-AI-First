<script setup lang="ts">
// Journey Builder — live /accounts/:accountId/journeys/:journeyId/builder
// (docs/current-app/specs/journey-builder.md). A full-bleed canvas inside the app shell: the journey
// name centred at the top, the palette at the left, a search button at the top right and the action
// bar at the bottom right. A journey with items shows live's three steps (Abandoned Cart → Email 1 →
// End); the first journey is an empty draft. Steps are added from the palette, moved, connected,
// copied, removed and edited on a working copy. Only a canvas save replaces the visit's graph.
import { nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import { cur } from '../../../../../paths'
import { copyGraph, journeysFor, saveCanvas } from '../../visit'
import BuilderCanvas from './BuilderCanvas.vue'
import StepSettingsDialog from './StepSettingsDialog.vue'
import {
  PALETTE, TILE, addStep, connect, copyStep, detachStep, removeStep, hasCompletePath,
  type JourneyGraph, type JourneyStep, type StepValues,
} from './data'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const journeyId = String(route.params.journeyId)
const listPath = cur(`/accounts/${accountId}/journeys`)
const journey = journeysFor(accountId).find(journeyId)
if (!journey) void router.replace(listPath)

const graph = reactive<JourneyGraph>(journey ? copyGraph(journey.graph) : { steps: [], connections: [] })
const canvas = ref<InstanceType<typeof BuilderCanvas>>()
const selectedId = ref<number | null>(null)
const saveStatus = ref<'saved' | 'draft' | 'incomplete' | null>(null)
watch(graph, () => { saveStatus.value = null })

const dragging = ref(false)
const searchOpen = ref(false)
const query = ref('')

function paletteDragStart(event: DragEvent, item: string) {
  event.dataTransfer?.setData('text/plain', item)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}

// A keyboard or tap on a palette item places it after the existing steps.
function place(item: string) {
  const x = Math.max(TILE, ...graph.steps.map(s => s.x + TILE * 2.5))
  addStep(graph, item, x, TILE * 2)
  const id = graph.steps[graph.steps.length - 1]!.id
  selectedId.value = id
  void nextTick(() => canvas.value?.focusStep(id))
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

function save(draft: boolean) {
  if (!journey) return
  if (!draft && !hasCompletePath(graph)) {
    saveStatus.value = 'incomplete'
    return
  }
  saveCanvas(journey, graph, draft)
  saveStatus.value = draft ? 'draft' : 'saved'
}

function clear() {
  selectedId.value = null
  graph.steps = []
  graph.connections = []
}

const clearOpen = ref(false)
const exitOpen = ref(false)
</script>

<template>
  <div v-if="journey" class="mp-frame-fill cur-builder">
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
          @click="place(item)"
        >{{ item }}</v-btn>
      </section>
    </aside>

    <div class="cur-builder__workspace">
      <div class="cur-builder__search">
        <h1 class="cur-builder__title">{{ journey.name }}</h1>
        <template v-if="searchOpen">
          <v-text-field
            v-model="query"
            autofocus
            aria-label="Search contacts"
            placeholder="Email, Phone Number or Contact ID"
            hide-details
            class="cur-builder__search-field"
            @keydown.esc="searchOpen = false"
          />
          <v-btn color="primary" variant="flat" icon="search" aria-label="Find contact" @click="searchOpen = false" />
        </template>
        <v-btn
          v-else
          variant="outlined"
          icon="search"
          aria-label="Search contacts"
          @click="searchOpen = true"
        />
      </div>

      <BuilderCanvas
        ref="canvas"
        v-model:selected="selectedId"
        :graph="graph"
        :dragging="dragging"
        class="cur-builder__canvas"
        @open="openSettings"
        @add="(type, x, y) => addStep(graph, type, x, y)"
        @move="moveStep"
        @connect="(from, to) => connect(graph, from, to)"
        @copy="(id) => copyStep(graph, id)"
        @remove="remove"
      />

      <div class="cur-builder__actions">
        <span v-if="saveStatus === 'incomplete'" role="alert" class="text-body-2 text-error">
          <strong>Cannot save journey</strong> <span>Journey is incomplete.</span>
        </span>
        <span v-else-if="saveStatus" role="status" class="text-body-2 text-medium-emphasis">
          {{ saveStatus === 'draft' ? 'Journey saved as draft.' : 'Journey saved.' }}
        </span>
        <v-btn variant="outlined" prepend-icon="save" @click="save(true)">Save as Draft</v-btn>
        <v-btn color="primary" variant="flat" prepend-icon="save" @click="save(false)">Save</v-btn>
        <v-btn variant="text" prepend-icon="eraser" @click="clearOpen = true">Clear</v-btn>
        <v-btn variant="text" prepend-icon="log-out" @click="exitOpen = true">Exit</v-btn>
      </div>
    </div>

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
      v-model="clearOpen"
      title="Confirm Delete"
      message="All items will be immediately removed. Do you wish to continue?"
      confirmLabel="Delete"
      danger
      @confirm="clear"
    />
    <MpConfirmDialog
      v-model="exitOpen"
      title="Exit journey"
      message="Changes which are not saved will be lost. Do you wish to continue?"
      confirmLabel="Ok"
      @confirm="router.push(listPath)"
    />
  </div>
</template>

<style scoped lang="scss">
.cur-builder {
  display: flex;
  background: rgb(var(--v-theme-surface));
  color: var(--on-surface);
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

.cur-builder__workspace {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
}

.cur-builder__canvas {
  flex: 1;
  min-height: 0;
}

.cur-builder__title {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  margin: 0;
  text-align: center;
  font-size: var(--mp-fontSize-20);
  font-weight: 600;
}

.cur-builder__search {
  padding: var(--mp-space-12);
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.cur-builder__search-field {
  flex: 0 1 var(--mp-component-toolbar-searchWidth);
  min-width: 0;
}

.cur-builder__actions {
  padding: var(--mp-space-12);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--mp-space-8);
}

@mixin horizontal-palette {
  .cur-builder { flex-direction: column; }
  .cur-builder__palette {
    display: flex;
    gap: var(--mp-space-16);
    width: 100%;
    overflow-x: auto;
  }
  .cur-builder__drag {
    flex: none;
    white-space: nowrap;
  }
  .cur-builder__group {
    flex-direction: row;
    align-items: center;
    margin: 0;
  }
  .cur-builder__item { min-width: max-content; flex: none; }
}

/* Leave the canvas room beside Co-pilot without changing saved step positions. */
@container docked-page (max-width: #{$mp-layout-tableColumnsLg}) {
  @include horizontal-palette;
}

@media (max-width: $mp-layout-breakpointCompact) {
  @include horizontal-palette;
  .cur-builder__search { flex-wrap: wrap; }
  .cur-builder__title { flex-basis: 70%; font-size: var(--mp-fontSize-16); }
  .cur-builder__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .cur-builder__actions > span { grid-column: 1 / -1; }
}
</style>
