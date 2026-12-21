<script setup lang="ts">
// One Dashboard card: the design system's widget card (`MpWidgetCard`, the same card the target
// dashboard's widgets are drawn in) with what is this dashboard's own. Marketing's "Remove Widget"
// kebab, and moving a card: it is dragged by its head, as the target dashboard's widgets are (a grip
// shows on hover), and its kebab has Move earlier and Move later for the keyboard; the dashboard
// that holds it does the reordering.
import { nextTick, ref } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpWidgetCard, { type WidgetStat } from '@/components/MpWidgetCard.vue'

const props = defineProps<{
  title: string
  subtitle?: string
  /** An ⓘ after the title (live's tooltip was not captured, so none is drawn). */
  info?: boolean
  /** Marketing's widgets have the kebab with "Remove Widget". */
  removable?: boolean
  /** Marketing's widgets can be moved: which ways this one can still go. */
  movable?: { earlier: boolean; later: boolean }
  headline?: string
  /** Words after the headline figure ("orders placed"). */
  headlineCaption?: string
  /** The headline against the days it is compared with ("+4.2%"): green when the move is good news. */
  change?: { text: string; good: boolean }
  /** What the change is against, for a screen reader ("the previous period"). */
  changeAgainst?: string
  footerStats?: WidgetStat[]
}>()

const emit = defineEmits<{ remove: []; move: [by: -1 | 1] }>()

const root = ref<HTMLElement | null>(null)
const dragging = ref(false)
/** The card can be picked up only while a press that began on its head is held: not from a control
    in the head (a date range, the kebab), and not from the widget, where a press selects text. */
const armed = ref(false)
function onPointerDown(event: PointerEvent) {
  const target = event.target as HTMLElement
  armed.value = !!props.movable && !!target.closest('.mp-widget-card__handle') && !target.closest('button, a, input')
}

/** Moving the card in the page drops the focus: it goes back to the kebab, so the keyboard can move the card again. */
function move(by: -1 | 1) {
  emit('move', by)
  nextTick(() => root.value?.querySelector<HTMLElement>('.mp-row-actions__trigger')?.focus())
}

/** A drag that did not begin on the head (a link in the widget) does not move the card. */
function onDragStart(event: DragEvent) {
  if (!armed.value || !event.dataTransfer) return event.preventDefault()
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', props.title)
  // After the browser has taken its picture of the card, so the picture is not faded.
  requestAnimationFrame(() => (dragging.value = true))
}
function onDragEnd() {
  armed.value = dragging.value = false
}
</script>

<template>
  <div
    ref="root"
    class="dash-card"
    :class="{ 'dash-card--dragging': dragging }"
    :draggable="armed ? 'true' : undefined"
    @pointerdown="onPointerDown"
    @pointerup="armed = false"
    @dragstart="onDragStart"
    @dragend="onDragEnd"
  >
    <MpWidgetCard
      :title="title"
      :subtitle="subtitle"
      :value="headline"
      :value-caption="headlineCaption"
      :trend="change?.text"
      :trend-positive="change?.good"
      :trend-against="changeAgainst"
      :stats="footerStats"
      :draggable="!!movable"
    >
      <template v-if="info" #title-append>
        <v-icon size="16" class="text-medium-emphasis" aria-hidden="true">info</v-icon>
      </template>
      <template v-if="$slots.controls" #actions>
        <slot name="controls" />
      </template>
      <template v-if="removable" #menu>
        <template v-if="movable">
          <MpMenuItem title="Move earlier" icon="arrow-up" :disabled="!movable.earlier" @click="move(-1)" />
          <MpMenuItem title="Move later" icon="arrow-down" :disabled="!movable.later" @click="move(1)" />
          <v-divider class="my-1" />
        </template>
        <MpMenuItem title="Remove Widget" icon="trash-2" danger @click="$emit('remove')" />
      </template>
      <template v-if="$slots.headline" #value>
        <slot name="headline" />
      </template>
      <template v-if="$slots['headline-aside']" #value-aside>
        <slot name="headline-aside" />
      </template>
      <slot />
    </MpWidgetCard>
  </div>
</template>

<style scoped>
.dash-card {
  height: 100%;
  min-width: 0;
}

.dash-card--dragging {
  opacity: 0.4;
}
</style>
