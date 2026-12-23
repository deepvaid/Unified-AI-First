<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import { reasonProblems } from '@/commerce/refunds'
import type { RefundReason } from '@/commerce/refunds'

/**
 * RefundReasonsDrawer — the reasons a team picks from when it gives a refund, at the register, on an
 * order and in a ticket. The switch says whether items brought back for that reason usually go back into
 * stock; the register starts from it. Nothing changes until Save.
 */
const open = defineModel<boolean>({ default: false })
const props = defineProps<{ reasons: readonly RefundReason[] }>()
const emit = defineEmits<{ save: [reasons: RefundReason[]] }>()

interface DraftReason extends RefundReason { id: number }
let nextId = 0
const draft = ref<DraftReason[]>([])
const attempted = ref(false)
const fields = ref<HTMLElement | null>(null)
watch(open, (now) => {
  if (!now) return
  draft.value = props.reasons.map(({ label, restock }) => ({ id: nextId++, label, restock }))
  attempted.value = false
}, { immediate: true })

const problems = computed(() => reasonProblems(draft.value))

function focusField(index: number) {
  nextTick(() => fields.value?.querySelectorAll<HTMLInputElement>('input[type="text"]')[index]?.focus())
}

function add() {
  draft.value.push({ id: nextId++, label: '', restock: true })
  focusField(draft.value.length - 1)
}

function remove(index: number) {
  draft.value.splice(index, 1)
  focusField(Math.min(index, draft.value.length - 1))
}

function save() {
  attempted.value = true
  const wrong = problems.value.findIndex(Boolean)
  if (wrong >= 0) return focusField(wrong)
  emit('save', draft.value.map(({ label, restock }) => ({ label: label.trim(), restock })))
  open.value = false
}
</script>

<template>
  <MpDrawerWrapper v-model="open" title="Refund reasons" subtitle="Your team picks one for every refund, at the register, on an order and in a ticket.">
    <div ref="fields" class="refund-reasons">
      <div class="refund-reasons__head" aria-hidden="true">
        <span>Reason</span>
        <span>Back in stock</span>
      </div>
      <div v-for="(reason, i) in draft" :key="reason.id" class="refund-reasons__row">
        <!-- The register shows it on a chip that does not wrap. -->
        <v-text-field v-model="reason.label" maxlength="40" :aria-label="`Reason ${i + 1}`" :error-messages="attempted ? problems[i] : undefined" />
        <v-switch v-model="reason.restock" :aria-label="`${reason.label || `Reason ${i + 1}`}: items usually go back in stock`" hide-details />
        <v-btn icon="trash-2" variant="text" size="small" :aria-label="`Remove ${reason.label || `reason ${i + 1}`}`" :disabled="draft.length === 1" @click="remove(i)" />
      </div>
    </div>
    <div>
      <v-btn variant="text" color="primary" prepend-icon="plus" class="text-none" @click="add">Add reason</v-btn>
    </div>
    <template #footer>
      <v-btn variant="text" class="text-none" @click="open = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" @click="save">Save</v-btn>
    </template>
  </MpDrawerWrapper>
</template>

<style scoped>
.refund-reasons {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: var(--mp-space-12);
}

.refund-reasons__head,
.refund-reasons__row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}

.refund-reasons__head {
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--text-secondary);
}

/* A message under a field must not pull its switch and button down with it. */
.refund-reasons__row {
  align-items: start;
}

.refund-reasons__row > :deep(.v-switch) {
  justify-self: center;
}

.refund-reasons__row > :deep(.v-switch .v-selection-control) {
  min-height: var(--mp-component-control-height);
}
</style>
