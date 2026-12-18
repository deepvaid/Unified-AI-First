<script setup lang="ts">
// Journey Reports — live /accounts/:accountId/reports/journeys (docs/current-app/specs/journey-reports.md).
// Rows expand to their send email; a journey without one says so on one centred line.
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { useRoute } from 'vue-router'
import { journeyRows } from './data'

const route = useRoute()
const account = String(route.params.accountId ?? '2002172')
const here = cur(`/accounts/${account}/reports/journeys`)

const headers = [
  // The expander column, first as live has it (Vuetify would put it last).
  { title: '', key: 'data-table-expand', sortable: false },
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Sent', key: 'sent', sortable: false, align: 'end' as const },
  { title: 'Delivered', key: 'delivered', sortable: false, align: 'end' as const },
  { title: 'Opens', key: 'opens', sortable: false, align: 'end' as const },
  { title: 'Clicks', key: 'clicks', sortable: false, align: 'end' as const },
  { title: 'Bounces', key: 'bounces', sortable: false, align: 'end' as const },
  { title: 'Total Revenue', key: 'revenue', sortable: false, align: 'end' as const },
  { title: 'Updated At', key: 'updatedAt', sortable: false },
]
</script>

<template>
  <CurPage title="Journey Reports" eyebrow="My Journey Reports">
    <CurTable
      :headers="headers"
      :items="journeyRows"
      show-expand
      title="Journey Reports"
      :meta="`${journeyRows.length} records`"
    >
      <template #item.updatedAt="{ item }"><span class="text-no-wrap">{{ item.updatedAt }}</span></template>
      <template #expanded-row="{ columns, item }">
        <tr v-for="email in item.emails" :key="email.id">
          <td />
          <td>
            <span class="d-inline-flex ga-2"><span aria-hidden="true">↳</span>{{ email.name }}</span>
          </td>
          <td class="text-end">{{ email.sent }}</td>
          <td class="text-end"><router-link class="mp-link" :to="here">{{ email.delivered }}</router-link></td>
          <td class="text-end"><router-link class="mp-link" :to="here">{{ email.opens }}</router-link></td>
          <td class="text-end"><router-link class="mp-link" :to="here">{{ email.clicks }}</router-link></td>
          <td class="text-end"><router-link class="mp-link" :to="here">{{ email.bounces }}</router-link></td>
          <td class="text-end">{{ email.revenue }}</td>
          <td class="text-no-wrap">{{ email.updatedAt }}</td>
        </tr>
        <tr v-if="!item.emails.length">
          <td :colspan="columns.length" class="text-center">Sorry, No send email present in journey.</td>
        </tr>
      </template>
    </CurTable>
  </CurPage>
</template>
