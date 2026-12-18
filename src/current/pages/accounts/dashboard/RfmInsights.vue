<script setup lang="ts">
// RFM & Engagement Insights' body: the RFM × engagement matrix (each cell its value and change on the
// period before; Total row and column), and "Create Segment" beside it. A cell press fills both selects.
import { computed, ref } from 'vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import CurTable from '../../../kit/CurTable.vue'
import { ENGAGEMENT_COLUMNS, RFM_ROWS, rfmRows, type Range, type RfmCell, type RfmRow } from './data'

const props = defineProps<{ range: Range; byRevenue: boolean }>()

const CELL_KEYS = ['c0', 'c1', 'c2', 'c3', 'c4', 'total'] as const
const headers = [
  { title: '', key: 'segment', sortable: false },
  ...ENGAGEMENT_COLUMNS.map((title, c) => ({ title, key: CELL_KEYS[c]!, sortable: false, align: 'center' as const })),
  { title: 'Total', key: 'total', sortable: false, align: 'center' as const },
]

const items = computed(() => rfmRows(props.range, props.byRevenue).map((row) => ({ id: row.segment, ...row })))
const EMPTY: RfmCell = { value: '', change: 0 }
const cellOf = (row: RfmRow, key: (typeof CELL_KEYS)[number]): RfmCell => row.cells[CELL_KEYS.indexOf(key)] ?? EMPTY

const rfm = ref<string | null>(null)
const engagement = ref<string | null>(null)
// The selects' lists, as plain strings so they fit the models.
const RFM_ITEMS: string[] = [...RFM_ROWS]
const ENGAGEMENT_ITEMS: string[] = [...ENGAGEMENT_COLUMNS]

function pick(segment: string, key: (typeof CELL_KEYS)[number]) {
  const column = CELL_KEYS.indexOf(key)
  if (segment === 'Total' || key === 'total') return
  rfm.value = segment
  engagement.value = ENGAGEMENT_COLUMNS[column]!
}

function reset() {
  rfm.value = null
  engagement.value = null
}

/** Live's colours: a rise in red, a fall in green. */
const tone = (cell: RfmCell) => (cell.change > 0 ? 'text-error' : cell.change < 0 ? 'text-success' : undefined)
const changeText = (cell: RfmCell) => (cell.change === 0 ? '(0.0%)' : `(${cell.change > 0 ? '+' : ''}${cell.change}%)`)
</script>

<template>
  <v-row>
    <v-col cols="12" lg="9">
      <CurTable :headers="headers" :items="items" hide-default-footer :items-per-page="-1">
        <template #item.segment="{ item }">
          <span class="font-weight-bold">{{ item.segment }}</span>
        </template>
        <template v-for="key in CELL_KEYS" #[`item.${key}`]="{ item }">
          <v-btn
            v-if="item.segment !== 'Total' && key !== 'total'"
            variant="text"
            height="auto"
            class="dash-rfm-cell"
            :aria-label="`${item.segment}, ${ENGAGEMENT_COLUMNS[CELL_KEYS.indexOf(key)]}: ${cellOf(item, key).value}`"
            @click="pick(item.segment, key)"
          >
            <span class="d-flex flex-column align-center" :class="tone(cellOf(item, key))">
              <span class="d-flex align-center ga-1">
                <v-icon v-if="cellOf(item, key).change" size="12" aria-hidden="true">{{ cellOf(item, key).change > 0 ? 'arrow-up' : 'arrow-down' }}</v-icon>
                {{ cellOf(item, key).value }}
              </span>
              <span class="text-caption">{{ changeText(cellOf(item, key)) }}</span>
            </span>
          </v-btn>
          <span v-else class="d-flex flex-column align-center font-weight-bold" :class="tone(cellOf(item, key))">
            <span class="d-flex align-center ga-1">
              <v-icon v-if="cellOf(item, key).change" size="12" aria-hidden="true">{{ cellOf(item, key).change > 0 ? 'arrow-up' : 'arrow-down' }}</v-icon>
              {{ cellOf(item, key).value }}
            </span>
            <span class="text-caption">{{ changeText(cellOf(item, key)) }}</span>
          </span>
        </template>
      </CurTable>
    </v-col>

    <v-col cols="12" lg="3">
      <MpFormGrid>
        <div>
          <div class="d-flex align-center ga-2">
            <h3 class="mp-section-title">Create Segment</h3>
            <v-icon size="16" class="text-medium-emphasis" aria-hidden="true">info</v-icon>
          </div>
          <p class="text-caption text-medium-emphasis mt-1">Click a cell or select from the dropdowns below to create a segment.</p>
        </div>
        <v-select v-model="rfm" :items="RFM_ITEMS" label="Select RFM Attribute *" />
        <v-select v-model="engagement" :items="ENGAGEMENT_ITEMS" label="Select Engagement Attribute *" />
        <div class="d-flex ga-2">
          <v-btn variant="outlined" @click="reset">Reset</v-btn>
          <v-btn color="primary" variant="flat" :disabled="!rfm || !engagement">Create</v-btn>
        </div>
      </MpFormGrid>
    </v-col>
  </v-row>
</template>

<style scoped>
.dash-rfm-cell {
  padding-block: var(--mp-space-4);
}
</style>
