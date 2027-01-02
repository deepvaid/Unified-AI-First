<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PartnerRating from './PartnerRating.vue'
import type { PartnerReview } from '@/partners/model'
import { ratingOf, ratingSplit } from '@/partners/model'
import { shopPicture } from '@/partners/pictures'
import { needsReply } from '@/partners/tasks'
import { useToast } from '@/composables/useToast'
import { calendarDay } from '@/utils/displayDate'

// The reviews customers left on an app or an agency: the average with how many gave each number of
// stars, then each review with the partner's reply, which can be written, changed and removed. The
// ones that wait for an answer come first. `readonly` shows them as a customer sees them. Fewer than five reviews have
// no bars: they would be mostly empty, and the reviews themselves are right below.

const props = defineProps<{
  reviews: PartnerReview[]
  /** What is reviewed: "Slotwise Delivery". */
  subject: string
  /** Shows the reviews without a way to answer: how a customer sees them. */
  readonly?: boolean
}>()
const emit = defineEmits<{ reply: [id: string, text: string] }>()
/** The replies being written, by review. The page keeps them, so another of its tabs does not cost one, and it can ask before it is left. */
const drafts = defineModel<Record<string, string>>('drafts', { default: () => ({}) })
defineSlots<{
  /** Beside the average, or under the empty message: Write a review. */
  action?(): unknown
}>()

const toast = useToast()
const rating = computed(() => ratingOf(props.reviews))
const split = computed(() => ratingSplit(props.reviews))
const inOrder = (): string[] => [...props.reviews].sort((a, b) =>
  (props.readonly ? 0 : Number(needsReply(b)) - Number(needsReply(a))) || b.date.localeCompare(a.date)).map((review) => review.id)
/** Worked out when the reviews open and when one comes in: an answered one stays where it is. */
const order = ref(inOrder())
watch(() => props.reviews.map((review) => review.id).join(), () => { order.value = inOrder() })
const ordered = computed(() => order.value.flatMap((id) => props.reviews.find((review) => review.id === id) ?? []))

const root = ref<HTMLElement | null>(null)
const draft = (id: string, text: string) => { drafts.value = { ...drafts.value, [id]: text } }
async function write({ id, reply }: PartnerReview) {
  draft(id, reply?.text ?? '')
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-draft="${id}"] textarea`)?.focus()
}
/** The field goes: the keyboard is back on the button that opened it. */
async function close(id: string) {
  const { [id]: _done, ...others } = drafts.value
  drafts.value = others
  await nextTick()
  root.value?.querySelector<HTMLElement>(`[data-reply="${id}"]`)?.focus({ preventScroll: true })
}
function send(id: string) {
  const text = drafts.value[id]!
  emit('reply', id, text)
  toast.success(text.trim() ? 'Reply posted.' : 'Reply removed.')
  void close(id)
}
</script>

<template>
  <p v-if="!rating && readonly" class="partner-reviews__yet"><span>No reviews yet.</span><slot name="action" /></p>
  <div v-else-if="!rating" class="partner-reviews__none">
    <MpEmptyState icon="star" title="No reviews yet" :description="`Reviews of ${subject} show here once a customer writes one.`" />
    <slot name="action" />
  </div>
  <div v-else ref="root" class="partner-reviews">
    <div class="partner-reviews__summary">
      <div :class="{ 'partner-reviews__short': rating.count < 5 }">
        <div class="mp-kpi-value">{{ rating.average.toFixed(1) }}</div>
        <PartnerRating :average="rating.average" size="md" />
        <div class="text-caption text-medium-emphasis">From {{ rating.count }} {{ rating.count === 1 ? 'review' : 'reviews' }}</div>
      </div>
      <ul v-if="rating.count >= 5" class="partner-reviews__split" aria-label="Reviews by number of stars">
        <li v-for="row in split" :key="row.stars">
          <span class="partner-reviews__stars">{{ row.stars }} {{ row.stars === 1 ? 'star' : 'stars' }}</span>
          <v-progress-linear :model-value="(row.count / rating.count) * 100" color="primary" height="6" rounded aria-hidden="true" />
          <span class="partner-reviews__count">{{ row.count }}</span>
        </li>
      </ul>
      <div v-if="$slots.action" class="partner-reviews__action"><slot name="action" /></div>
    </div>

    <article v-for="review in ordered" :key="review.id" class="partner-reviews__one" :aria-label="`Review by ${review.store}`">
      <img v-if="shopPicture(review.store)" :src="shopPicture(review.store)" alt="" class="partner-reviews__shop" width="160" height="160" loading="lazy">
      <span v-else class="partner-reviews__shop" aria-hidden="true">{{ review.store.slice(0, 1) }}</span>
      <header class="partner-reviews__head">
        <span class="font-weight-medium">{{ review.store }}</span>
        <PartnerRating :average="review.rating" />
        <span class="text-caption text-medium-emphasis">{{ calendarDay(review.date) }}</span>
      </header>
      <p class="mb-0">{{ review.text }}</p>

      <div v-if="review.id in drafts" :data-draft="review.id" class="partner-reviews__form">
        <v-textarea :model-value="drafts[review.id]" :label="`Your reply to ${review.store}`" rows="3" auto-grow hint="Everyone who sees the review sees your reply." persistent-hint @update:model-value="draft(review.id, $event)" />
        <div class="d-flex justify-end gap-2">
          <v-btn variant="text" class="text-none" @click="close(review.id)">Cancel</v-btn>
          <v-btn color="primary" variant="flat" class="text-none" :disabled="!drafts[review.id]!.trim() && !review.reply" @click="send(review.id)">
            {{ review.reply ? (drafts[review.id]!.trim() ? 'Save reply' : 'Remove reply') : 'Post reply' }}
          </v-btn>
        </div>
      </div>
      <template v-else>
        <div v-if="review.reply" class="partner-reviews__reply">
          <div class="text-caption text-medium-emphasis">Reply, {{ calendarDay(review.reply.date) }}</div>
          <p class="mb-0">{{ review.reply.text }}</p>
        </div>
        <v-btn v-if="!readonly" :data-reply="review.id" size="small" :variant="review.reply ? 'text' : 'outlined'" class="text-none align-self-start" @click="write(review)">
          {{ review.reply ? 'Change reply' : 'Reply' }}
        </v-btn>
      </template>
    </article>
  </div>
</template>

<style scoped>
.partner-reviews {
  font-size: var(--mp-fontSize-14);
}

.partner-reviews__yet {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-8) var(--mp-space-24);
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-14);
}

.partner-reviews__none {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.partner-reviews__action {
  margin-inline-start: auto;
}

@media (max-width: 600px) {
  .partner-reviews__action {
    margin-inline-start: 0;
  }
}

.partner-reviews__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-16) var(--mp-space-40);
  padding-bottom: var(--mp-space-20);
}

/* A few reviews: one line, with no bars beside it to fill the height. */
.partner-reviews__short {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--mp-space-12);
}

.partner-reviews__split {
  display: grid;
  flex: 1 1 220px;
  max-width: 360px;
  gap: var(--mp-space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.partner-reviews__split li {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr) 20px;
  align-items: center;
  gap: var(--mp-space-10);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.partner-reviews__count {
  text-align: end;
  font-variant-numeric: tabular-nums;
}

/* The shop that wrote it stands beside all it says. */
.partner-reviews__one {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  min-height: calc(var(--mp-space-48) + 2 * var(--mp-space-20));
  padding: var(--mp-space-20) 0 var(--mp-space-20) calc(var(--mp-space-48) + var(--mp-space-16));
  border-top: 1px solid var(--border-subtle);
}

.partner-reviews__shop {
  position: absolute;
  inset: var(--mp-space-20) auto auto 0;
  display: grid;
  place-items: center;
  width: var(--mp-space-48);
  height: var(--mp-space-48);
  border-radius: var(--mp-radius-12);
  background: var(--surface-secondary);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-18);
  font-weight: var(--mp-fontWeight-semibold);
  object-fit: cover;
}

.partner-reviews__one:last-child {
  padding-bottom: 0;
}

.partner-reviews__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-12);
}

.partner-reviews__reply {
  padding-inline-start: var(--mp-space-14);
  border-inline-start: 2px solid var(--border-default);
}

.partner-reviews__form {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}
</style>
