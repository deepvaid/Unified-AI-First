<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import MpFormSection from '@/components/MpFormSection.vue'
import { ruleLines } from '@/davinci/segmentRequest'
import { useContactsStore } from '@/stores/useContacts'

const props = defineProps<{
  name: string
  rules: string[]
  estimatedSize: number
  /** The segment this card was saved as — recorded on the chat message, so a remount can't save twice. */
  savedSegmentId?: number
}>()

const emit = defineEmits<{
  save: []
  /** Opens the segments list (offered once there is a saved segment in it). */
  open: []
}>()

const contacts = useContactsStore()

/** Saved — and the segment is still there (delete it from the Segments page and Save is offered again). */
const saved = computed(() => (props.savedSegmentId == null ? undefined : contacts.segments.find((segment) => segment.id === props.savedSegmentId)))
const isSaved = computed(() => !!saved.value)

/** Once saved, the segment as it stands now: its name, rules and count can be changed in Segments. */
const shown = computed(() => {
  const segment = saved.value
  if (!segment) return { name: props.name, rules: props.rules, size: props.estimatedSize, estimated: true }
  return { name: segment.name, rules: segment.nextGen ? ruleLines(segment.nextGen) : props.rules, size: segment.count, estimated: false }
})

// Save switches itself off, and the keyboard would be left on nothing: it goes on to the segment.
const openButton = ref<{ $el: HTMLElement } | null>(null)
function onSave() {
  emit('save')
  void nextTick(() => openButton.value?.$el.focus())
}
</script>

<template>
  <v-card flat border rounded="lg" class="segment-card">
    <v-card-text class="pa-4 d-flex flex-column ga-3">
      <div class="d-flex align-center ga-2">
        <v-avatar size="32" color="primary" variant="tonal">
          <v-icon size="18">user-search</v-icon>
        </v-avatar>
        <div class="segment-card__title">
          <div class="text-subtitle-2 font-weight-bold">{{ shown.name }}</div>
          <div class="text-caption text-medium-emphasis">Customer Segment</div>
        </div>
        <v-spacer />
        <v-chip size="x-small" color="primary" variant="tonal" prepend-icon="users" class="flex-shrink-0">
          {{ shown.estimated ? '~' : '' }}{{ shown.size.toLocaleString('en-US') }}
        </v-chip>
      </div>

      <v-divider style="opacity: 0.4;" />

      <div class="d-flex flex-column ga-2">
        <MpFormSection title="Filter rules" />
        <div class="d-flex flex-column ga-1">
          <div v-for="(rule, i) in shown.rules" :key="i" class="d-flex align-center ga-2 pa-2 rounded bg-surface-variant">
            <v-icon size="14" color="primary">filter</v-icon>
            <span class="text-body-2">{{ rule }}</span>
          </div>
        </div>
      </div>

      <div class="d-flex ga-2">
        <v-btn
          color="primary"
          variant="flat"
          size="small"
          class="text-none flex-grow-1"
          :prepend-icon="isSaved ? 'check' : 'save'"
          :disabled="isSaved"
          @click="onSave"
        >
          {{ isSaved ? 'Saved' : 'Save Segment' }}
        </v-btn>
        <v-btn v-if="isSaved" ref="openButton" variant="flat" size="small" class="text-none" color="surface" @click="emit('open')">
          Open segments
        </v-btn>
      </div>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.v-card.segment-card { border-radius: var(--mp-radius-12) !important; }

.segment-card__title {
  min-width: 0;
}
</style>
