<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import MpDialog from '@/components/MpDialog.vue'
import MpFormField from '@/components/MpFormField.vue'
import PartnerLeaveQuestion from './PartnerLeaveQuestion.vue'
import type { PartnerReview } from '@/partners/model'
import { VISITOR, reviewProblems } from '@/partners/visitor'

// A merchant's review of an app or an agency: one to five stars and a few words. Opened again it holds the
// review it already wrote, to change it.

const model = defineModel<boolean>({ default: false })
const props = defineProps<{
  /** What is reviewed: "Slotwise Delivery". */
  subject: string
  /** The review the store already wrote. */
  own?: PartnerReview
}>()
const emit = defineEmits<{ send: [rating: number, text: string] }>()

const rating = ref(0)
const over = ref(0)
const text = ref('')
const tried = ref(false)
const problems = computed(() => (tried.value ? reviewProblems(rating.value, text.value) : {}))
/** A click beside it does not cost what was written, nor does Back. */
const typed = computed(() => rating.value !== (props.own?.rating ?? 0) || text.value !== (props.own?.text ?? ''))
const name = useId()

watch(model, (open) => {
  if (!open) return
  rating.value = props.own?.rating ?? 0
  text.value = props.own?.text ?? ''
  tried.value = false
}, { immediate: true })

const stars = ref<HTMLElement | null>(null)
const words = ref<{ focus: () => void } | null>(null)
function send() {
  tried.value = true
  // The keyboard goes to what is missing.
  if (Object.keys(problems.value).length) {
    if (problems.value.rating) stars.value?.querySelector('input')?.focus()
    else words.value?.focus()
    return
  }
  emit('send', rating.value, text.value)
  model.value = false
}
</script>

<template>
  <MpDialog v-model="model" :persistent="typed" :title="own ? 'Change your review' : `Review ${subject}`" :subtitle="`It shows as ${VISITOR.store}`" size="sm">
    <MpFormField label="Stars" required :error="problems.rating">
      <template #default="{ labelId }">
        <div ref="stars" class="star-input" role="radiogroup" :aria-labelledby="labelId" @mouseleave="over = 0">
          <label v-for="star in 5" :key="star" class="star-input__star" :class="{ 'is-on': star <= (over || rating) }" @mouseenter="over = star">
            <input v-model="rating" type="radio" :name="name" :value="star" class="d-sr-only">
            <v-icon size="28" aria-hidden="true">star</v-icon>
            <span class="d-sr-only">{{ star }} {{ star === 1 ? 'star' : 'stars' }}</span>
          </label>
        </div>
      </template>
    </MpFormField>
    <v-textarea ref="words" v-model="text" label="What should other stores know? *" rows="4" auto-grow placeholder="What it helped with, and what could be better" :error-messages="problems.text" />
    <template #footer>
      <v-btn variant="text" class="text-none" @click="model = false">Cancel</v-btn>
      <v-btn color="primary" variant="flat" class="text-none" @click="send">{{ own ? 'Save review' : 'Post review' }}</v-btn>
    </template>
  </MpDialog>
  <PartnerLeaveQuestion :typed="model && typed" />
</template>

<style scoped>
.star-input {
  display: inline-flex;
}

.star-input__star {
  position: relative;
  display: inline-grid;
  place-items: center;
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  border-radius: var(--mp-radius-8);
  color: var(--border-hover);
  cursor: pointer;
}

.star-input__star.is-on {
  color: var(--warn);
}

.star-input__star.is-on :deep(svg) {
  fill: currentColor;
}

.star-input__star:focus-within {
  outline: 2px solid var(--focus-ring);
}
</style>
