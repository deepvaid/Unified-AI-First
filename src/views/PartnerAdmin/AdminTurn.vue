<script setup lang="ts">
// "What is next" in a list: a link while it waits for Maropost, plain words while it waits for the partner, nothing when nothing does.
import type { Turn } from '@/partners/work'

defineProps<{ turn: Turn; detail?: boolean }>()
</script>

<template>
  <div v-if="turn.text" class="turn">
    <RouterLink v-if="turn.to" :to="turn.to" class="mp-link" @click.stop>{{ turn.text }}</RouterLink>
    <span v-else class="text-medium-emphasis">{{ turn.text }}</span>
    <span v-if="turn.more" class="text-medium-emphasis text-no-wrap"> and {{ turn.more }} more</span>
    <span v-if="detail && turn.detail" class="turn__line">{{ turn.detail }}</span>
    <span v-if="turn.late" class="turn__line turn__line--late">{{ turn.when }}</span>
  </div>
</template>

<style scoped>
.turn__line {
  display: block;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.turn__line--late {
  color: var(--warn-ink);
  font-weight: var(--mp-fontWeight-medium);
}
</style>
