<script setup lang="ts">
// The directory's filters: one group a question, each value with how many agencies it would show. Beside the list
// on a wide window, in a drawer on a narrow one. The first group is open, and any that is in use.
import { computed } from 'vue'
import type { AgencyEntry, AgencyQuery, DirectoryFilter } from '@/partners/directory'
import { DIRECTORY_FILTERS, TIER_NOTE, filterChoices } from '@/partners/directory'

const props = defineProps<{
  all: AgencyEntry[]
  query: AgencyQuery
}>()
const emit = defineEmits<{ choose: [filter: DirectoryFilter, values: string[]] }>()

/** Which groups start open. After that they are the visitor's to open and close: taking back a choice does not shut its group. */
const open = new Set<DirectoryFilter>(DIRECTORY_FILTERS.filter(({ id }, index) => index < 1 || props.query.chosen[id].length).map(({ id }) => id))
const groups = computed(() => DIRECTORY_FILTERS.map(({ id, label }) => ({
  id,
  label,
  chosen: props.query.chosen[id],
  open: open.has(id),
  choices: filterChoices(props.all, props.query, id),
})).filter((group) => group.choices.length))

function toggle(filter: DirectoryFilter, value: string, on: boolean) {
  const chosen = props.query.chosen[filter]
  emit('choose', filter, on ? [...chosen, value] : chosen.filter((one) => one !== value))
}
</script>

<template>
  <div class="directory-filters">
    <details v-for="group in groups" :key="group.id" :open="group.open" class="directory-filters__group">
      <summary class="directory-filters__title">
        <span>{{ group.label }}</span>
        <v-icon size="18" class="directory-filters__chevron" aria-hidden="true">chevron-down</v-icon>
      </summary>
      <p v-if="group.id === 'tiers'" class="directory-filters__note">{{ TIER_NOTE }}</p>
      <div role="group" :aria-label="group.label">
        <v-checkbox
          v-for="choice in group.choices"
          :key="choice.value"
          :model-value="group.chosen.includes(choice.value)"
          density="compact"
          hide-details
          class="directory-filters__choice"
          @update:model-value="(on) => toggle(group.id, choice.value, !!on)"
        >
          <template #label>
            <span>{{ choice.value }}</span>
            <span class="directory-filters__count"><span class="d-sr-only">, </span>{{ choice.count }}<span class="d-sr-only"> {{ choice.count === 1 ? 'agency' : 'agencies' }}</span></span>
          </template>
        </v-checkbox>
      </div>
    </details>
  </div>
</template>

<style scoped>
.directory-filters__group + .directory-filters__group {
  border-top: 1px solid var(--border-subtle);
}

.directory-filters__title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--mp-component-table-rowMinHeight);
  border-radius: var(--mp-radius-8);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  list-style: none;
  cursor: pointer;
}

.directory-filters__title::-webkit-details-marker {
  display: none;
}

.directory-filters__title:focus-visible {
  outline: 2px solid var(--focus-ring);
}

.directory-filters__group[open] .directory-filters__chevron {
  transform: rotate(180deg);
}

.directory-filters__group[open] {
  padding-bottom: var(--mp-space-12);
}

.directory-filters__note {
  margin: 0 0 var(--mp-space-4);
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.directory-filters__choice {
  margin-inline-start: calc(-1 * var(--mp-space-6));
}

.directory-filters__choice :deep(.v-label) {
  flex: 1 1 auto;
  justify-content: space-between;
  gap: var(--mp-space-8);
  width: 100%;
  padding-inline-start: var(--mp-space-4);
  font-size: var(--mp-fontSize-14);
  opacity: 1;
}

.directory-filters__count {
  color: var(--on-surface-muted);
  font-variant-numeric: tabular-nums;
}
</style>
