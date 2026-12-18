<script setup lang="ts">
// The editor's Content tab (live: a third-party editor in an iframe). A dark bar with Save as
// Template and Show Structure, then the canvas (desktop / mobile toggle over the sample email) and
// the side panel: Content (the tiles), Rows (row layouts) and Settings (Design settings). A
// selected row or HTML block swaps the panel for its properties until it is closed. The bar's two
// buttons were not used during capture: they keep their look and do nothing; tiles and row layouts
// are dragged live, so they do nothing here.
import { computed, ref } from 'vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import ColorField from './ColorField.vue'
import EmailCanvas from './EmailCanvas.vue'
import HtmlProperties from './HtmlProperties.vue'
import RowProperties from './RowProperties.vue'
import SettingRow from './SettingRow.vue'
import { EMAIL_BLOCKS, PALETTE, PANEL_TABS, ROW_LAYOUTS } from './data'

const device = ref<string | null>('desktop')
const DEVICES = [
  { value: 'desktop', icon: 'monitor', label: 'Desktop view' },
  { value: 'mobile', icon: 'smartphone', label: 'Mobile view' },
]

const selected = ref<string | null>(null)
const block = computed(() => EMAIL_BLOCKS.find((b) => b.id === selected.value))
const panelTab = ref('content')

const rowType = ref('Empty')
const ROW_TYPES: string[] = ['Empty']

const settingsOpen = ref([0])
const width = ref(600)
const alignment = ref<string | null>('center')
const ALIGNMENTS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
]
const backgroundImage = ref(false)
const font = ref('Arial')
const FONTS: string[] = ['Arial']
</script>

<template>
  <v-card flat border rounded="lg" class="dnd">
    <div class="dnd__bar">
      <v-btn variant="text" class="dnd__bar-btn font-weight-bold">Save as Template</v-btn>
      <v-btn variant="text" prepend-icon="eye" class="dnd__bar-btn">Show Structure</v-btn>
    </div>

    <div class="dnd__body">
      <div class="dnd__canvas">
        <MpSegmentedControl v-model="device" :items="DEVICES" size="sm" ariaLabel="Preview device" class="dnd__device" />
        <EmailCanvas v-model="selected" :mobile="device === 'mobile'" />
      </div>

      <aside class="dnd__panel" aria-label="Editor panel">
        <RowProperties v-if="selected === 'row'" @close="selected = null" />
        <HtmlProperties v-else-if="block" :code="block.code" @close="selected = null" />
        <template v-else>
          <div data-tabs="panel" class="dnd__panel-tabs">
            <MpFilterTabs v-model="panelTab" :tabs="PANEL_TABS" ariaLabel="Editor panel" />
          </div>

          <div v-if="panelTab === 'content'" class="dnd__tiles">
            <v-card v-for="tile in PALETTE" :key="tile.label" flat border rounded="lg" class="dnd__tile" :data-tile="tile.label">
              <v-icon :icon="tile.icon" size="x-large" />
              <span class="text-body-2">{{ tile.label }}</span>
            </v-card>
          </div>

          <div v-else-if="panelTab === 'rows'" class="dnd__rows">
            <!-- The panel's own filter: no label, no message line, as live. -->
            <v-select v-model="rowType" :items="ROW_TYPES" aria-label="Rows" hide-details />
            <v-card v-for="(layout, i) in ROW_LAYOUTS" :key="i" flat border rounded="lg" class="dnd__layout">
              <div v-for="(share, j) in layout" :key="j" class="dnd__column" :style="{ flexGrow: share }" />
            </v-card>
          </div>

          <v-expansion-panels v-else v-model="settingsOpen" multiple flat variant="accordion">
            <v-expansion-panel>
              <v-expansion-panel-title>Design settings</v-expansion-panel-title>
              <v-expansion-panel-text>
                <!-- Each setting is named by its row, so the controls carry no label and no message line. -->
                <SettingRow label="Content area width">
                  <v-slider v-model="width" :min="480" :max="900" :step="10" thumb-label="always" aria-label="Content area width" hide-details class="dnd__slider">
                    <template #thumb-label="{ modelValue }">{{ modelValue }}px</template>
                  </v-slider>
                </SettingRow>
                <SettingRow label="Content area alignment">
                  <MpSegmentedControl v-model="alignment" :items="ALIGNMENTS" size="sm" ariaLabel="Content area alignment" />
                </SettingRow>
                <SettingRow label="Background color">
                  <ColorField ariaLabel="Background color" value="#ffffff" swatch="white" />
                </SettingRow>
                <SettingRow label="Content area background color">
                  <ColorField ariaLabel="Content area background color" value="transparent" />
                </SettingRow>
                <SettingRow label="Background image">
                  <v-switch v-model="backgroundImage" aria-label="Background image" hide-details />
                </SettingRow>
                <SettingRow label="Default font">
                  <v-select v-model="font" :items="FONTS" aria-label="Default font" hide-details class="dnd__select" />
                </SettingRow>
                <SettingRow label="Link color" data-setting="link-color">
                  <ColorField ariaLabel="Link color" value="#0071a8" swatch="primary" />
                </SettingRow>
              </v-expansion-panel-text>
            </v-expansion-panel>
          </v-expansion-panels>
        </template>
      </aside>
    </div>
  </v-card>
</template>

<style scoped>
.dnd {
  overflow: hidden;
}

.dnd__bar {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-8) var(--mp-space-12);
  background: var(--ink-panel-bg);
  color: var(--ink-panel-fg);
}

.dnd__bar-btn {
  color: var(--ink-panel-fg);
}

.dnd__body {
  display: flex;
  align-items: stretch;
}

.dnd__canvas {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-space-12) var(--mp-space-32) var(--mp-space-40);
  background: var(--surface-primary);
}

.dnd__device {
  align-self: flex-start;
}

.dnd__panel {
  flex: 0 0 var(--mp-layout-previewPanelWidth);
  min-width: 0;
  border-left: 1px solid var(--border-subtle);
  background: var(--surface-primary);
}

.dnd__panel-tabs {
  padding-inline: var(--mp-space-8);
}

.dnd__tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--mp-space-12);
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}

.dnd__tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--mp-space-8);
  aspect-ratio: 1;
  cursor: grab;
}

.dnd__rows {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}

.dnd__layout {
  display: flex;
  gap: var(--mp-space-12);
  padding: var(--mp-space-16);
  cursor: grab;
}

.dnd__column {
  flex: 1 1 0;
  height: var(--mp-space-20);
  background: var(--border-default);
}

.dnd__slider {
  width: calc(var(--mp-space-80) * 2);
}

.dnd__select {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) + var(--mp-space-48));
}
</style>
