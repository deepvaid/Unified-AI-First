<script setup lang="ts">
// Dashboard › Service (docs/current-app/specs/dashboard-service.md), in the target look: the frame
// with the greeting under the title, four ticket tiles, Tickets Summary (its three averages at its
// foot), Tickets by Channel and by Priority, Ticket By Type and Contact Search. No Add Widget and no
// kebabs on this dashboard, as live.
import { computed, reactive, ref } from 'vue'
import DashboardBarListWidget from '@/components/dashboards/widgets/DashboardBarListWidget.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import ContactSearch from './ContactSearch.vue'
import DashCard from './DashCard.vue'
import DashFill from './DashFill.vue'
import DashboardFrame from './DashboardFrame.vue'
import RangeMenu from './RangeMenu.vue'
import RangeSelect from './RangeSelect.vue'
import { TICKET_RANGES, TICKET_TILES, ticketsByChannel, ticketsByPriority, ticketsByType, ticketsSummary, type TicketRange, type TileKey } from './data'

defineProps<{ greeting: string }>()

const tileRange = reactive<Record<TileKey, TicketRange>>({ new: '7 Days', open: '7 Days', pending: '7 Days', unresolved: '7 Days' })
const summaryRange = ref<TicketRange>('Today')
const channelRange = ref<TicketRange>('7 Days')
const priorityRange = ref<TicketRange>('7 Days')

const summary = computed(() => ticketsSummary(summaryRange.value))
const AVERAGE_LABELS = ['Average Resolution time', 'Average Response time', 'Average first Response time']
const averages = computed(() => AVERAGE_LABELS.map((label, i) => ({ label, value: summary.value.averages[i] ?? '' })))
</script>

<template>
  <DashboardFrame :subtitle="greeting">
    <v-row>
      <v-col v-for="tile in TICKET_TILES" :key="tile.title" cols="12" sm="6" lg="3">
        <!-- The range sits beside the figure, so all four tiles line up whatever their title's length. -->
        <DashCard :title="tile.title" info :headline="String(tile.values[tileRange[tile.key]])" class="dash-tile">
          <template #headline-aside>
            <div class="d-flex justify-end">
              <RangeMenu v-model="tileRange[tile.key]" :title="tile.title" />
            </div>
          </template>
        </DashCard>
      </v-col>

      <v-col cols="12">
        <DashCard title="Tickets Summary" :footer-stats="averages">
          <template #controls>
            <RangeSelect v-model="summaryRange" :items="TICKET_RANGES" ariaLabel="Tickets Summary date range" />
          </template>
          <dl class="mp-label-value dash-ticket-totals">
            <div><dt>Received Tickets</dt><dd>{{ summary.received }}</dd></div>
            <div><dt>Resolved Tickets</dt><dd>{{ summary.resolved }}</dd></div>
          </dl>
          <DashFill v-slot="{ height }">
            <DashboardChartWidget :data="summary.chart" widget-type="timeseries" chart-variant="line" :height="height" />
          </DashFill>
        </DashCard>
      </v-col>

      <v-col cols="12" md="8">
        <DashCard title="Tickets by Channel" info>
          <template #controls>
            <RangeSelect v-model="channelRange" :items="TICKET_RANGES" ariaLabel="Tickets by Channel date range" />
          </template>
          <DashboardBarListWidget :data="ticketsByChannel(channelRange)" />
        </DashCard>
      </v-col>

      <v-col cols="12" md="4">
        <DashCard title="Tickets by Priority" info>
          <template #controls>
            <RangeMenu v-model="priorityRange" title="Tickets by Priority" />
          </template>
          <DashboardDonutWidget :data="ticketsByPriority(priorityRange)" />
        </DashCard>
      </v-col>

      <v-col cols="12" md="8">
        <DashCard title="Ticket By Type" info>
          <template #controls>
            <v-btn variant="outlined" size="small" prepend-icon="plus">New Ticket Type</v-btn>
          </template>
          <DashboardBarListWidget :data="ticketsByType" />
        </DashCard>
      </v-col>

      <v-col cols="12" md="4">
        <DashCard title="Contact Search" info>
          <ContactSearch />
        </DashCard>
      </v-col>
    </v-row>
  </DashboardFrame>
</template>

<style scoped>
/* The range pill takes its own width, so it stays beside a two- or three-digit figure. */
.dash-tile {
  --mp-widget-card-aside-width: auto;
}

.dash-ticket-totals {
  grid-template-columns: repeat(2, max-content);
}
</style>
