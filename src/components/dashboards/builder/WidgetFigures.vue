<script setup lang="ts">
// Beside the builder's card: what the figures say, and the figures. With a column for each part of a
// breakdown they need a table of their own, and the page gives the card its whole width.
import DashboardTableWidget from '@/components/dashboards/widgets/DashboardTableWidget.vue'
import type { DashboardTableData } from '@/stores/dashboards/types'
import type { sideOf } from '@/widgetBuilder/finding'

defineProps<{
  /** One true sentence about them, or null when there is none to say. */
  finding: string | null
  /** What they cover: "Last 30 days". */
  dates: string
  side: ReturnType<typeof sideOf>
  table: DashboardTableData
}>()
</script>

<template>
  <v-card flat border rounded="lg" class="widget-figures mp-card-inset">
    <h2 class="widget-figures__finding">{{ finding ?? 'The figures' }}</h2>
    <p class="text-caption text-medium-emphasis mb-0">{{ dates }}</p>
    <!-- Nothing inside takes focus, so the list does: the keyboard can scroll it. -->
    <div v-if="side" class="widget-figures__list" tabindex="0" role="group" aria-label="The figures">
      <table>
        <thead :class="{ 'd-sr-only': side.heads.length === 1 }">
          <tr>
            <th scope="col"><span class="d-sr-only">Name</span></th>
            <th v-for="head in side.heads" :key="head" scope="col" class="widget-figures__number">{{ head }}</th>
            <th v-if="side.rows[0]?.note" scope="col" class="widget-figures__number">{{ side.rows[0].before ? 'Change' : 'Share' }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, at) in side.rows" :key="at">
            <th scope="row">{{ row.label }}</th>
            <td v-for="(value, place) in row.values" :key="place" class="widget-figures__number">
              {{ value }}
              <span v-if="row.before && !place" class="widget-figures__before"><span class="d-sr-only">The period before: </span>{{ row.before }}</span>
            </td>
            <td v-if="row.note" class="widget-figures__number widget-figures__note">{{ row.note }}</td>
          </tr>
        </tbody>
        <tfoot v-if="side.total">
          <tr>
            <th scope="row">{{ side.total.label }}</th>
            <td v-for="(value, place) in side.total.values" :key="place" class="widget-figures__number">
              {{ value }}
              <span v-if="side.total.before && !place" class="widget-figures__before"><span class="d-sr-only">The period before: </span>{{ side.total.before }}</span>
            </td>
            <td v-if="side.rows[0]?.note" class="widget-figures__number widget-figures__note">{{ side.total.note }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
    <DashboardTableWidget v-else :data="table" class="mt-3" />
  </v-card>
</template>

<style scoped>
.widget-figures {
  display: flex;
  flex-direction: column;
}

.widget-figures__finding {
  margin: 0 0 var(--mp-space-4);
  color: var(--text-primary);
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-bold);
  letter-spacing: var(--mp-letterSpacing-snug);
  line-height: var(--mp-lineHeight-snug);
  text-wrap: balance;
}

.widget-figures__list {
  min-height: 0;
  margin-block-start: var(--mp-space-8);
  overflow-y: auto;
  container-type: scroll-state;
}

.widget-figures__list:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--mp-fontSize-14);
}

th,
td {
  padding: var(--mp-space-8) 0 var(--mp-space-8) var(--mp-space-12);
  border-block-end: 1px solid var(--border-subtle);
  text-align: start;
  vertical-align: baseline;
}

th:first-child {
  padding-inline-start: 0;
}

tbody th {
  font-weight: var(--mp-fontWeight-medium);
}

thead th {
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
}

tbody tr:last-child > * {
  border-block-end: 0;
}

/* The total stays in sight under a list that scrolls. Its rule is a shadow: a collapsed border stays
   behind with the last row. */
tfoot tr > * {
  position: sticky;
  inset-block-end: 0;
  border-block-end: 0;
  box-shadow: inset 0 1px 0 var(--text-muted);
  background: var(--surface-primary);
  font-weight: var(--mp-fontWeight-bold);
}

/* More rows under the total: they fade into it, so it is not read as the sum of the few in sight. */
@container scroll-state(scrollable: bottom) {
  tfoot tr > *::before {
    content: '';
    position: absolute;
    inset: auto 0 100%;
    height: var(--mp-space-40);
    background: linear-gradient(to top, var(--surface-primary), transparent);
    pointer-events: none;
  }
}

.widget-figures__number {
  text-align: end;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.widget-figures__before {
  display: block;
  color: var(--text-muted);
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-regular);
}

.widget-figures__note {
  color: var(--text-muted);
  font-weight: var(--mp-fontWeight-regular);
}
</style>
