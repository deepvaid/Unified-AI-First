<script setup lang="ts">
// What a dashboard widget's kebab holds. The kebab itself is the card's (MpWidgetCard's `#menu`).
import { computed } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { WIDGET_SIZES, type WidgetSize } from './widgetSizePresets'

const props = withDefaults(defineProps<{
  currentSize?: WidgetSize | null
  /** Which ways the widget can still be moved. Leave it out where widgets cannot be. */
  movable?: { earlier: boolean; later: boolean }
  /** Whether it has figures to put in a file. */
  downloadable?: boolean
}>(), {
  currentSize: null,
  movable: undefined,
  downloadable: true,
})

const emit = defineEmits<{
  expand: []
  edit: []
  viewReport: []
  download: []
  about: []
  move: [by: -1 | 1]
  resize: [size: WidgetSize]
  remove: []
}>()

const sizeItems = computed(() => WIDGET_SIZES.map(size => ({ value: size, label: size })))

function onResize(size: string | null) {
  if (size) emit('resize', size as WidgetSize)
}
</script>

<template>
  <MpMenuItem icon="maximize-2" title="Expand" @click="emit('expand')" />
  <MpMenuItem icon="pencil" title="Edit" @click="emit('edit')" />
  <MpMenuItem icon="arrow-up-right" title="View report" @click="emit('viewReport')" />
  <MpMenuItem icon="download" title="Download CSV" :disabled="!downloadable" @click="emit('download')" />
  <MpMenuItem icon="info" title="How it’s worked out" @click="emit('about')" />
  <v-divider class="my-1" />
  <template v-if="movable">
    <MpMenuItem icon="arrow-up" title="Move earlier" :disabled="!movable.earlier" @click="emit('move', -1)" />
    <MpMenuItem icon="arrow-down" title="Move later" :disabled="!movable.later" @click="emit('move', 1)" />
    <v-divider class="my-1" />
  </template>
  <!-- currentSize is null when the widget was dragged to a custom size — no preset
       highlighted. The row is role="none": it is not a menuitem, and the segmented
       control carries its own group label. -->
  <div class="dashboard-widget-action-menu__sizes px-3 py-1" role="none">
    <span class="text-caption text-medium-emphasis">Size</span>
    <MpSegmentedControl
      size="sm"
      :mandatory="false"
      ariaLabel="Widget size"
      :model-value="props.currentSize"
      :items="sizeItems"
      @update:model-value="onResize"
    />
  </div>
  <v-divider class="my-1" />
  <MpMenuItem icon="trash-2" title="Remove" danger @click="emit('remove')" />
</template>

<style scoped lang="scss">
.dashboard-widget-action-menu__sizes {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
}
</style>
