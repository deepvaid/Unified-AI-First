<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { SegmentBuilderModel } from '@/segments/model'
import { whoIsIn } from '@/segments/plainWords'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useAccountsStore } from '@/stores/useAccounts'
import { useContactsStore } from '@/stores/useContacts'
import { formatNumber, formatPercent } from '@/utils/formatNumber'
import DvAnswerCard from './DvAnswerCard.vue'

const props = defineProps<{
  name: string
  rules: string[]
  estimatedSize: number
  /** Its rules. A card from before segments drafted here had them says the lines in `rules` instead. */
  model?: SegmentBuilderModel
  /** The segment this card was saved as — recorded on the chat message, so a remount can't save twice. */
  savedSegmentId?: number
}>()

const emit = defineEmits<{
  save: []
  /** Opens the segments list (offered once there is a saved segment in it). */
  open: []
}>()

const contacts = useContactsStore()
const { contacts: everyone, own } = useAccountRecords(() => useAccountsStore().activeId)

/** Saved — and the segment is still there (delete it from the Segments page and Save is offered again). */
const saved = computed(() => (props.savedSegmentId == null ? undefined : contacts.segments.find((segment) => segment.id === props.savedSegmentId)))
const isSaved = computed(() => !!saved.value)

/** Once saved, the segment as it stands now: its name, rules and count can be changed in Segments. */
const shown = computed(() => {
  const segment = saved.value
  const model = segment ? segment.nextGen : props.model
  return {
    name: segment?.name ?? props.name,
    who: (model && whoIsIn(model, segment?.matchLogic)) || props.rules.join('; and '),
    size: segment?.count ?? props.estimatedSize,
  }
})

/** Of everyone the account knows, subscribed or not, as the Segments page counts it. */
const share = computed(() => {
  if (!everyone.value.length || !shown.value.size) return ''
  const percent = Math.min(100, (shown.value.size / everyone.value.length) * 100)
  return percent < 0.05 ? 'under 0.1%' : formatPercent(percent)
})

// Save goes away once it is pressed, and the keyboard would be left on nothing: it goes on to the segment.
const openButton = ref<{ $el: HTMLElement } | null>(null)
function onSave() {
  emit('save')
  void nextTick(() => openButton.value?.$el.focus())
}
</script>

<template>
  <DvAnswerCard :title="shown.name" :outcome="isSaved ? 'In your segments.' : undefined">
    <p class="segment-card__count">
      <span class="segment-card__figure">{{ isSaved || own || !shown.size ? '' : '~' }}{{ formatNumber(shown.size) }}</span>
      {{ shown.size === 1 ? 'contact' : 'contacts' }}<template v-if="share">, {{ share }} of all contacts</template>
    </p>
    <p class="segment-card__who">{{ shown.who }}</p>

    <template #actions>
      <v-btn v-if="isSaved" ref="openButton" variant="outlined" size="small" @click="emit('open')">Open segments</v-btn>
      <v-btn v-else color="primary" variant="flat" size="small" @click="onSave">Save Segment</v-btn>
    </template>
  </DvAnswerCard>
</template>

<style scoped>
.segment-card__count,
.segment-card__who {
  margin: 0;
  line-height: var(--mp-lineHeight-snug);
}

.segment-card__count {
  color: var(--on-surface-muted);
}

.segment-card__figure {
  margin-inline-end: var(--mp-space-2);
  font-size: var(--mp-fontSize-24);
  font-weight: var(--mp-fontWeight-semibold);
  font-variant-numeric: tabular-nums;
  color: var(--on-surface);
}

.segment-card__who {
  margin-top: var(--mp-space-6);
}
</style>
