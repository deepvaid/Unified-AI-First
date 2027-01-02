<script setup lang="ts">
// What a partner earns, a row for each half: in its agreement, and on the form of a company that wants to join.
import { useDisplay } from 'vuetify'
import type { TermRow } from '@/partners/terms'

defineProps<{ rows: TermRow[] }>()
const { xs } = useDisplay()
</script>

<template>
  <dl class="mp-label-value" :class="{ 'mp-label-value--inline': !xs }">
    <div v-for="row in rows" :key="row.label">
      <dt>{{ row.label }}</dt>
      <dd>{{ row.text }}<span v-if="row.note" class="term-note">{{ row.note }}</span></dd>
    </div>
  </dl>
</template>

<style scoped>
.term-note {
  display: block;
  color: var(--on-surface-muted);
  font-weight: var(--mp-fontWeight-regular);
}
</style>
