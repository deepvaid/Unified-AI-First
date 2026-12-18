<script setup lang="ts">
// The footer editor's builder (live: a third-party editor in an iframe), the same drag-and-drop
// builder as the email content editor's, holding the footer: a dark bar with Preview and Show
// Structure, then the canvas (desktop / phone toggle over the footer) and the side panel: Content
// (the tiles), Rows (row layouts) and Settings (Design settings), with the round button on its
// edge that folds it away and back. Preview and Show Structure were not used during capture: they
// keep their look and do nothing; tiles and row layouts are dragged live, so they do nothing here.
import { ref } from 'vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { PALETTE, PANEL_TABS, ROW_LAYOUTS } from '../../../contents/drag_and_drop_beta/[contentId]/data'
import FooterContent from '../FooterContent.vue'
import DesignSettings from './DesignSettings.vue'

const device = ref<string | null>('desktop')
const DEVICES = [
  { value: 'desktop', icon: 'monitor', label: 'Desktop view' },
  { value: 'mobile', icon: 'smartphone', label: 'Mobile view' },
]

const panelTab = ref('content')
const collapsed = ref(false)

const rowType = ref('Empty')
const ROW_TYPES: string[] = ['Empty']
</script>

<template>
  <v-card flat border rounded="lg" class="fb">
    <div class="fb__bar">
      <v-btn variant="text" class="fb__bar-btn font-weight-bold">Preview</v-btn>
      <v-btn variant="text" prepend-icon="eye" class="fb__bar-btn">Show Structure</v-btn>
    </div>

    <div class="fb__body">
      <div class="fb__canvas">
        <MpSegmentedControl v-model="device" :items="DEVICES" size="sm" ariaLabel="Preview device" class="fb__device" />
        <div class="fb__footer" :class="{ 'fb__footer--mobile': device === 'mobile' }">
          <FooterContent />
        </div>
      </div>

      <aside class="fb__panel" :class="{ 'fb__panel--collapsed': collapsed }" aria-label="Editor panel">
        <v-btn
          :icon="collapsed ? 'chevron-left' : 'chevron-right'"
          size="small"
          color="primary"
          variant="flat"
          class="fb__fold"
          :aria-label="collapsed ? 'Show panel' : 'Hide panel'"
          :aria-expanded="!collapsed"
          @click="collapsed = !collapsed"
        />
        <template v-if="!collapsed">
          <div data-tabs="panel" class="fb__panel-tabs">
            <MpFilterTabs v-model="panelTab" :tabs="PANEL_TABS" ariaLabel="Editor panel" />
          </div>

          <div v-if="panelTab === 'content'" class="fb__tiles">
            <v-card v-for="tile in PALETTE" :key="tile.label" flat border rounded="lg" class="fb__tile" :data-tile="tile.label">
              <v-icon :icon="tile.icon" size="x-large" />
              <span class="text-body-2">{{ tile.label }}</span>
            </v-card>
          </div>

          <div v-else-if="panelTab === 'rows'" class="fb__rows">
            <!-- The panel's own filter: no label, no message line, as live. -->
            <v-select v-model="rowType" :items="ROW_TYPES" aria-label="Rows" hide-details />
            <v-card v-for="(layout, i) in ROW_LAYOUTS" :key="i" flat border rounded="lg" class="fb__layout">
              <div v-for="(share, j) in layout" :key="j" class="fb__column" :style="{ flexGrow: share }" />
            </v-card>
          </div>

          <DesignSettings v-else />
        </template>
      </aside>
    </div>
  </v-card>
</template>

<style scoped>
.fb {
  overflow: hidden;
}

.fb__bar {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-8) var(--mp-space-12);
  background: var(--ink-panel-bg);
  color: var(--ink-panel-fg);
}

.fb__bar-btn {
  color: var(--ink-panel-fg);
}

.fb__body {
  display: flex;
  align-items: stretch;
}

.fb__canvas {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-space-12) var(--mp-space-32) var(--mp-space-40);
  background: var(--surface-primary);
}

.fb__device {
  align-self: flex-start;
}

.fb__footer {
  width: 100%;
  max-width: calc(var(--mp-space-80) * 8);
  margin-inline: auto;
}

.fb__footer--mobile {
  max-width: var(--mp-layout-previewPanelWidth);
}

.fb__panel {
  position: relative;
  flex: 0 0 var(--mp-layout-previewPanelWidth);
  min-width: 0;
  border-left: 1px solid var(--border-subtle);
  background: var(--surface-primary);
}

.fb__panel--collapsed {
  flex-basis: 0;
}

/* The round button on the panel's edge, level with its tabs; folded, it stays inside the card.
   Its own width, since a folded panel is too narrow to give it one. */
.fb__fold {
  position: absolute;
  top: var(--mp-space-8);
  left: 0;
  z-index: 1;
  min-width: var(--mp-component-control-height);
  transform: translateX(-50%);
}

.fb__panel--collapsed .fb__fold {
  transform: translateX(calc(-100% - var(--mp-space-8)));
}

.fb__panel-tabs {
  padding-inline: var(--mp-space-24) var(--mp-space-8);
}

.fb__tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-12);
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}

.fb__tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-8);
  aspect-ratio: 1;
  cursor: grab;
}

.fb__rows {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}

.fb__layout {
  display: flex;
  gap: var(--mp-space-12);
  padding: var(--mp-space-16);
  cursor: grab;
}

.fb__column {
  flex: 1 1 0;
  height: var(--mp-space-20);
  background: var(--border-default);
}
</style>
