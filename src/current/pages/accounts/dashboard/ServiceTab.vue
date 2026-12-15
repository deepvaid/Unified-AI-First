<script setup lang="ts">
// Dashboard › Service (docs/current-app/specs/dashboard-service.md): one panel holding the greeting,
// four ticket tiles, Tickets Summary, Tickets by Channel and by Priority, Ticket By Type and Contact
// Search. No Add Widget and no kebabs on this tab, as live.
import { computed, reactive, ref } from 'vue'
import DashboardBarListWidget from '@/components/dashboards/widgets/DashboardBarListWidget.vue'
import DashboardChartWidget from '@/components/dashboards/widgets/DashboardChartWidget.vue'
import DashboardDonutWidget from '@/components/dashboards/widgets/DashboardDonutWidget.vue'
import CurPage from '../../../kit/CurPage.vue'
import ContactSearch from './ContactSearch.vue'
import DashWidget from './DashWidget.vue'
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
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset">
    <CurPage :title="greeting">
      <v-row>
        <v-col v-for="tile in TICKET_TILES" :key="tile.title" cols="12" sm="6" lg="3">
          <DashWidget :title="tile.title" info>
            <template #controls>
              <RangeMenu v-model="tileRange[tile.key]" :title="tile.title" />
            </template>
            <span class="mp-kpi-value--hero">{{ tile.values[tileRange[tile.key]] }}</span>
          </DashWidget>
        </v-col>

        <v-col cols="12">
          <DashWidget title="Tickets Summary">
            <template #controls>
              <RangeSelect v-model="summaryRange" :items="TICKET_RANGES" icon="funnel" ariaLabel="Tickets Summary date range" />
            </template>
            <dl class="mp-label-value dash-ticket-totals">
              <div><dt>Received Tickets</dt><dd>{{ summary.received }}</dd></div>
              <div><dt>Resolved Tickets</dt><dd>{{ summary.resolved }}</dd></div>
            </dl>
            <v-card flat border rounded="lg" class="mp-card-inset">
              <v-row>
                <v-col cols="12" md="9">
                  <DashboardChartWidget :data="summary.chart" widget-type="timeseries" chart-variant="line" />
                </v-col>
                <v-col cols="12" md="3">
                  <dl class="mp-label-value dash-averages">
                    <div v-for="(label, i) in AVERAGE_LABELS" :key="label">
                      <dt>{{ label }}</dt>
                      <dd>{{ summary.averages[i] }}</dd>
                    </div>
                  </dl>
                </v-col>
              </v-row>
            </v-card>
          </DashWidget>
        </v-col>

        <v-col cols="12" md="8">
          <DashWidget title="Tickets by Channel" info>
            <template #controls>
              <RangeSelect v-model="channelRange" :items="TICKET_RANGES" icon="funnel" ariaLabel="Tickets by Channel date range" />
            </template>
            <DashboardBarListWidget :data="ticketsByChannel(channelRange)" />
          </DashWidget>
        </v-col>

        <v-col cols="12" md="4">
          <DashWidget title="Tickets by Priority" info>
            <template #controls>
              <RangeMenu v-model="priorityRange" title="Tickets by Priority" />
            </template>
            <DashboardDonutWidget :data="ticketsByPriority(priorityRange)" />
          </DashWidget>
        </v-col>

        <v-col cols="12" md="8">
          <DashWidget title="Ticket By Type" info>
            <template #controls>
              <v-btn variant="outlined" prepend-icon="plus">New Ticket Type</v-btn>
            </template>
            <DashboardBarListWidget :data="ticketsByType" />
          </DashWidget>
        </v-col>

        <v-col cols="12" md="4">
          <DashWidget title="Contact Search" info>
            <ContactSearch />
          </DashWidget>
        </v-col>
      </v-row>
    </CurPage>
  </v-card>
</template>

<style scoped>
.dash-ticket-totals {
  grid-template-columns: repeat(2, max-content);
  justify-content: center;
}

.dash-averages {
  grid-template-columns: 1fr;
}
</style>
