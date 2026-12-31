<script setup lang="ts">
import { computed } from 'vue'

// How far a form is that has to be complete before it can be sent to Maropost (an app's listing, an
// agency's profile): a bar, then what is still missing, each a way to its field.

const props = defineProps<{
  /** How many parts the form has. */
  total: number
  /** What is missing, in the order of the form. */
  gaps: { id: string; label: string }[]
  /** What to do once nothing is missing. */
  readyText: string
}>()
defineEmits<{ go: [id: string] }>()

const done = computed(() => props.total - props.gaps.length)
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset partner-progress">
    <h2 class="mp-section-title">{{ gaps.length ? `${gaps.length} ${gaps.length === 1 ? 'thing' : 'things'} left before you can send it` : 'Everything is filled in' }}</h2>
    <v-progress-linear :model-value="(done / total) * 100" :color="gaps.length ? 'primary' : 'success'" height="6" rounded class="my-3" aria-hidden="true" />
    <p v-if="!gaps.length" class="text-medium-emphasis mb-0">{{ readyText }}</p>
    <ul v-else class="partner-gaps" aria-label="Still to do">
      <li v-for="gap in gaps" :key="gap.id">
        <button type="button" class="partner-gaps__one" @click="$emit('go', gap.id)">
          <v-icon size="16" aria-hidden="true">circle-dashed</v-icon>
          <span>{{ gap.label }}</span>
        </button>
      </li>
    </ul>
  </v-card>
</template>

<style scoped>
.partner-progress {
  font-size: var(--mp-fontSize-14);
}

.partner-gaps {
  margin: 0 calc(-1 * var(--mp-space-8));
  padding: 0;
  list-style: none;
}

.partner-gaps__one {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
  width: 100%;
  padding: var(--mp-space-6) var(--mp-space-8);
  border: 0;
  border-radius: var(--mp-radius-8);
  background: none;
  color: var(--on-surface);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.partner-gaps__one :deep(.v-icon) {
  margin-top: var(--mp-space-2);
  color: var(--on-surface-muted);
}

.partner-gaps__one:hover {
  background: var(--surface-interactive);
}

.partner-gaps__one:focus-visible {
  outline: 2px solid var(--focus-ring);
}
</style>
