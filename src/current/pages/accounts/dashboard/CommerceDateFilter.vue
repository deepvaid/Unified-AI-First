<script setup lang="ts">
// Commerce's date filter, as the target dashboard's date menu: the ranges down the side, then the
// dates themselves, how the charts group them (Group by) and what they are set against (Compare
// with), read back in dates before Apply. Nothing changes on the dashboard until Apply.
import { computed, ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import DashboardDateField from '@/components/dashboards/DashboardDateField.vue'
import {
  COMMERCE_COMPARISONS, COMMERCE_GRAINS, COMMERCE_PRESETS, EARLIEST_DAY, LATEST_DAY, commerceWindow, filtersTitle, presetDates, spanText,
  type CommerceFilters, type CommercePreset,
} from './commerceData'

const filters = defineModel<CommerceFilters>({ required: true })

const open = ref(false)
const draft = ref<CommerceFilters>({ ...filters.value })
const title = computed(() => filtersTitle(filters.value))

// Opening shows what is applied; Cancel leaves it as it was.
function onOpen(isOpen: boolean) {
  if (isOpen) draft.value = { ...filters.value }
}

function choose(preset: CommercePreset) {
  draft.value = { ...draft.value, preset, ...(preset === 'custom' ? {} : presetDates(preset)) }
}

/** Picking a date makes the range a custom one. */
function setDate(field: 'start' | 'end', value: string) {
  draft.value = { ...draft.value, [field]: value, preset: 'custom' }
}

const inRange = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso >= EARLIEST_DAY && iso <= LATEST_DAY
const valid = computed(() => inRange(draft.value.start) && inRange(draft.value.end) && draft.value.start <= draft.value.end)
const window = computed(() => commerceWindow(draft.value))
const showing = computed(() => `${spanText(window.value.shown)} · ${window.value.days} ${window.value.days === 1 ? 'day' : 'days'}`)

function apply() {
  filters.value = { ...draft.value }
  open.value = false
}
</script>

<template>
  <v-menu v-model="open" location="bottom start" :close-on-content-click="false" @update:model-value="onOpen">
    <template #activator="{ props: activator }">
      <v-btn v-bind="activator" variant="tonal" prepend-icon="calendar" append-icon="chevron-down" aria-haspopup="dialog" :aria-label="`Date range: ${title}`">
        {{ title }}
      </v-btn>
    </template>
    <v-card width="680" max-width="92vw" rounded="lg" flat border class="dash-date" role="dialog" aria-label="Date range">
      <div class="dash-date__presets" role="group" aria-label="Date ranges">
        <template v-for="(preset, index) in COMMERCE_PRESETS" :key="preset.value">
          <v-divider v-if="index > 0 && COMMERCE_PRESETS[index - 1]!.group !== preset.group" class="dash-date__divider" />
          <button
            type="button"
            class="dash-date__preset"
            :class="{ 'dash-date__preset--active': draft.preset === preset.value }"
            :aria-pressed="draft.preset === preset.value"
            @click="choose(preset.value)"
          >
            {{ preset.title }}
          </button>
        </template>
      </div>
      <div class="dash-date__body">
        <MpFormGrid :cols="2">
          <DashboardDateField :model-value="draft.start" label="Start date" :min="EARLIEST_DAY" :max="draft.end || LATEST_DAY" @update:model-value="setDate('start', $event)" />
          <DashboardDateField :model-value="draft.end" label="End date" :min="draft.start || EARLIEST_DAY" :max="LATEST_DAY" @update:model-value="setDate('end', $event)" />
          <v-select v-model="draft.grain" :items="COMMERCE_GRAINS" label="Group by" />
          <v-select v-model="draft.comparison" :items="COMMERCE_COMPARISONS" label="Compare with" />
        </MpFormGrid>
        <dl class="mp-label-value dash-date__summary" aria-live="polite">
          <template v-if="valid">
            <div>
              <dt>Showing</dt>
              <dd>{{ showing }}</dd>
            </div>
            <div v-if="draft.comparison !== 'none'">
              <dt>Compared with</dt>
              <dd>{{ spanText(window.before) }}</dd>
            </div>
          </template>
          <div v-else>
            <dt>Showing</dt>
            <dd>Choose a start and an end date in the last year.</dd>
          </div>
        </dl>
      </div>
      <div class="dash-date__footer">
        <v-btn variant="text" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!valid" @click="apply">Apply</v-btn>
      </div>
    </v-card>
  </v-menu>
</template>

<style scoped lang="scss">
.dash-date {
  display: grid;
  grid-template-columns: var(--mp-component-menu-railWidth) 1fr;
  grid-template-rows: 1fr auto;
  overflow: hidden;
  background: var(--surface-primary);
  color: var(--on-surface);
}

/* The ranges: one quiet list on the sunken tier, groups parted by a hairline. */
.dash-date__presets {
  display: flex;
  flex-direction: column;
  padding: var(--mp-space-8);
  border-right: 1px solid var(--border-subtle);
  background: var(--surface-sunken);
  color: var(--on-surface);
}

.dash-date__divider {
  margin: var(--mp-space-6) var(--mp-space-8);
}

.dash-date__preset {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: var(--mp-component-field-height-sm);
  padding: var(--mp-space-4) var(--mp-space-10);
  border: 0;
  border-radius: var(--mp-component-chip-radius);
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: var(--mp-fontSize-13);
  text-align: start;
}

.dash-date__preset:hover {
  background: var(--surface-interactive-hover);
}

.dash-date__preset--active,
.dash-date__preset--active:hover {
  background: var(--accent-container);
  color: var(--accent-on-container);
  font-weight: var(--mp-fontWeight-semibold);
}

.dash-date__preset:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

.dash-date__body {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-field-sectionGap);
  padding: var(--mp-component-card-padding);
}

/* What the choice means in dates, read back under the fields. */
.dash-date__summary {
  display: grid;
  gap: var(--mp-space-12);
  margin: 0;
  padding-top: var(--mp-component-field-groupGap);
  border-top: 1px solid var(--border-subtle);
}

.dash-date__summary dd {
  font-variant-numeric: tabular-nums;
}

.dash-date__footer {
  display: flex;
  grid-column: 1 / -1;
  justify-content: flex-end;
  gap: var(--mp-component-dialog-footerGap);
  padding: var(--mp-space-12) var(--mp-component-card-padding);
  border-top: 1px solid var(--border-subtle);
}

/* A narrow window stacks the ranges over the fields. */
@media (max-width: $mp-layout-breakpointSplit) {
  .dash-date {
    grid-template-columns: 1fr;
  }

  .dash-date__presets {
    border-right: 0;
    border-bottom: 1px solid var(--border-subtle);
  }
}
</style>
