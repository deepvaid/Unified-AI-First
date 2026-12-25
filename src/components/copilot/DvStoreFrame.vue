<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import MpSegmentedControl, { type MpSegmentedItem } from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import type { Brand } from '@/storeMaker/brand'
import { STORE_FRAME, STORE_SHOWN, type LookAt } from '@/storeMaker/frame'
import { brandVars } from './brandVars'
import DvOrbitOrb from './voice/DvOrbitOrb.vue'

/**
 * DvStoreFrame — the store Da Vinci made, live: its own storefront in a frame, with its address,
 * a desktop / phone switch and Launch above it. The desktop view is drawn at a desktop's width
 * and scaled to the room there is, so the merchant sees the layout shoppers will, not a tablet's.
 * While the store is built, or its page is still loading, Da Vinci's orb covers the frame and says
 * what is being done.
 */
const props = withDefaults(defineProps<{
  brand: Brand
  /** The store's address, without a scheme. Empty while it is being built. */
  domain?: string
  /** The storefront's page to show. Absent while the store is being built. */
  src?: string
  /** What is being done while it is built, in order. */
  steps?: string[]
  /** The store is open to shoppers. */
  opened?: boolean
  /** Da Vinci is answering: Launch and Publish wait. */
  busy?: boolean
  /** Changes that can be taken back. */
  changes?: number
  /** An open store shows something shoppers do not have yet. */
  draft?: boolean
  /** The part of the home page to bring into view: its section, and a number that goes up each time it is asked for. */
  look?: { section: string; at: number } | null
}>(), { domain: '', src: undefined, steps: () => [], opened: false, busy: false, changes: 0, draft: false, look: null })

const emit = defineEmits<{
  /** "Launch" was pressed. */
  launch: []
  /** "Undo": the last change. */
  undo: []
  /** "Publish": the draft goes to shoppers. */
  publish: []
}>()

/** The widths a storefront is looked at in: a common laptop, and a common phone. */
const WIDTHS = { desktop: 1280, phone: 390 } as const
const device = ref<string | null>('desktop')
const DEVICES: MpSegmentedItem[] = [{ value: 'desktop', label: 'Desktop', icon: 'monitor', tooltip: 'Desktop' }, { value: 'phone', label: 'Phone', icon: 'smartphone', tooltip: 'Phone' }]

const stage = ref<HTMLElement | null>(null)
const room = ref({ width: 0, height: 0 })
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) room.value = { width: entry.contentRect.width, height: entry.contentRect.height }
  })
  if (stage.value) observer.observe(stage.value)
})
onBeforeUnmount(() => observer?.disconnect())

/** On a phone there is only the phone view: it fills the frame. */
const narrow = computed(() => room.value.width > 0 && room.value.width < 600)
const view = computed(() => {
  const { width, height } = room.value
  if (narrow.value) return { width: `${width}px`, height: `${height}px`, transform: 'none' }
  const wide = device.value === 'desktop' ? Math.max(WIDTHS.desktop, width) : WIDTHS.phone
  const scale = Math.min(1, width / wide)
  return { width: `${wide}px`, height: `${height / scale}px`, transform: `scale(${scale})` }
})

// The frame's own `load` comes before the app inside it has drawn anything: the storefront says when
// it has (StorefrontLayout). Should that word never come, the cover lifts by itself.
const page = ref<HTMLIFrameElement | null>(null)
const loaded = ref(false)
let waiting: ReturnType<typeof setTimeout> | undefined
watch(() => props.src, () => { loaded.value = false })
function onLoad() {
  clearTimeout(waiting)
  waiting = setTimeout(() => { loaded.value = true }, 6000)
}
function onMessage(event: MessageEvent) {
  if (event.origin === window.location.origin && event.source === page.value?.contentWindow && event.data === STORE_SHOWN) loaded.value = true
}
onMounted(() => window.addEventListener('message', onMessage))
onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  clearTimeout(waiting)
})
const covered = computed(() => !props.src || !loaded.value)

/** Where a change was made, brought into view: the merchant asked for it, and may have been looking elsewhere. */
watch(() => [props.look, covered.value] as const, ([look, hidden], before) => {
  if (!look || hidden || look === before?.[0]) return
  const message: LookAt = { type: 'mp-store-look', section: look.section }
  page.value?.contentWindow?.postMessage(message, window.location.origin)
})
</script>

<template>
  <section class="dv-store-frame" :style="brandVars(brand)" :aria-label="`${brand.name}, as shoppers see it`" :aria-busy="covered">
    <header class="dv-store-frame__bar">
      <p class="dv-store-frame__address">
        <v-icon size="14" aria-hidden="true">{{ opened ? 'globe' : 'eye-off' }}</v-icon>
        <span>{{ domain || brand.name }}</span>
      </p>
      <MpStatusChip v-if="!opened && src" status="Not open yet" size="sm" class="dv-store-frame__status" />
      <!-- What is on screen is not what shoppers have: said for as long as that is so. -->
      <MpStatusChip v-else-if="opened && draft" status="Draft" size="sm" class="dv-store-frame__status" />
      <MpStatusChip v-else-if="opened" status="Open" type="general" size="sm" class="dv-store-frame__status" />
      <div class="dv-store-frame__tools">
        <MpSegmentedControl v-if="!narrow" v-model="device" :items="DEVICES" size="sm" ariaLabel="How wide the store is shown" />
        <template v-if="changes">
          <!-- On a phone the address needs the room more than the word does. -->
          <v-btn v-if="narrow" icon="undo-2" variant="text" size="small" aria-label="Undo" :disabled="busy" @click="emit('undo')" />
          <v-btn v-else variant="outlined" size="small" prepend-icon="undo-2" :disabled="busy" @click="emit('undo')">Undo</v-btn>
        </template>
        <v-btn v-if="!opened" color="primary" variant="flat" size="small" prepend-icon="rocket" :disabled="covered || busy" @click="emit('launch')">Launch</v-btn>
        <v-btn v-else-if="draft" color="primary" variant="flat" size="small" prepend-icon="upload" :disabled="busy" @click="emit('publish')">Publish</v-btn>
        <!-- An open store with nothing to publish: the way to it. -->
        <slot v-else name="open" />
      </div>
    </header>

    <div ref="stage" class="dv-store-frame__stage" :class="{ 'dv-store-frame__stage--phone': device === 'phone' && !narrow }">
      <div v-if="src" class="dv-store-frame__page" :style="{ width: device === 'phone' && !narrow ? view.width : '100%' }">
        <iframe ref="page" :name="STORE_FRAME" :src="src" :title="`${brand.name}, the store`" :style="view" @load="onLoad" />
      </div>
      <Transition name="dv-store-cover">
        <div v-if="covered" class="dv-store-frame__cover">
          <DvOrbitOrb :size="96" :speed="2" aria-hidden="true" />
          <p class="dv-store-frame__name">{{ steps.length ? `Building ${brand.name}` : brand.name }}</p>
          <ol v-if="steps.length" class="dv-store-frame__steps">
            <li v-for="(step, index) in steps" :key="step" :style="{ '--at': index }"><v-icon size="16" aria-hidden="true">check</v-icon>{{ step }}</li>
          </ol>
        </div>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
.dv-store-frame {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dv-store-frame__bar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--mp-space-8);
  padding: var(--mp-space-8) var(--mp-space-8) var(--mp-space-8) var(--mp-space-16);
  border-bottom: 1px solid var(--border-subtle);
}

.dv-store-frame__address {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
  min-width: 0;
  margin: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-13);
}

.dv-store-frame__address span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dv-store-frame__status {
  flex-shrink: 0;
}

.dv-store-frame__tools {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--mp-space-8);
  min-height: var(--mp-component-control-height);
  margin-left: auto;
}

.dv-store-frame__stage {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: var(--bk-paper);
}

/* The phone stands on the app's own ground, so its edges show on a white store. */
.dv-store-frame__stage--phone {
  background: var(--surface-sunken);
}

.dv-store-frame__page {
  height: 100%;
  margin-inline: auto;
  overflow: hidden;
  background: var(--bk-paper);
}

.dv-store-frame__page iframe {
  display: block;
  border: 0;
  transform-origin: 0 0;
}

.dv-store-frame__cover {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
  align-items: center;
  justify-content: center;
  padding: var(--mp-space-24);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dv-store-frame__name {
  margin: 0;
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: 1.25;
  text-align: center;
  overflow-wrap: anywhere;
}

.dv-store-frame__steps {
  display: grid;
  gap: var(--mp-space-10);
  margin: 0;
  padding: 0;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-14);
  list-style: none;
}

.dv-store-frame__steps .v-icon {
  color: var(--dv-accent);
}

.dv-store-frame__steps li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-10);
  animation: dv-store-step 320ms var(--ease) both;
  animation-delay: calc(var(--at) * 480ms);
}

@keyframes dv-store-step {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

/* The cover lifts off the finished page. */
.dv-store-cover-leave-active {
  transition: transform 700ms var(--ease);
}

.dv-store-cover-leave-to {
  transform: translateY(-100%);
}

@media (prefers-reduced-motion: reduce) {
  .dv-store-cover-leave-active {
    transition: none;
  }

  .dv-store-frame__steps li {
    animation: none;
  }
}
</style>
