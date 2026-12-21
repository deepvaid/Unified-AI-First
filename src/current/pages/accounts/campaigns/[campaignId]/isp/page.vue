<script setup lang="ts">
// Campaign report › ISP — live /accounts/:accountId/campaigns/:id/isp
// (docs/current-app/specs/campaign-report.md). Sends by Domain on the left, the domain table on the
// right; both empty for a campaign that has not sent ("0%", "No data available").
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import CurTable from '../../../../../kit/CurTable.vue'
import ReportDonut from '../ReportDonut.vue'
import ReportHeader from '../ReportHeader.vue'
import { campaignOf, reportOf } from '../data'

const route = useRoute()
const campaign = computed(() => campaignOf(route.params.campaignId))
const report = computed(() => reportOf(campaign.value))

const headers = [
  { title: 'Domain', key: 'domain', sortable: false },
  { title: 'Sent', key: 'sent', sortable: false, align: 'end' as const },
  { title: 'Delivered', key: 'delivered', sortable: false, align: 'end' as const },
  { title: 'Opens', key: 'opens', sortable: false, align: 'end' as const },
  { title: 'Clicks', key: 'clicks', sortable: false, align: 'end' as const },
  { title: 'Bounces', key: 'bounces', sortable: false, align: 'end' as const },
  { title: 'Unsubscribers', key: 'unsubscribers', sortable: false, align: 'end' as const },
  { title: 'Complaints', key: 'complaints', sortable: false, align: 'end' as const },
]
</script>

<template>
  <ReportHeader :name="campaign.name" tab="isp">
    <v-row>
      <v-col cols="12" md="4">
        <MpWidgetCard title="Sends by Domain">
          <ReportDonut :figures="report.sendsByDomain" :center-value="report.topDomainRate" :center-caption="report.topDomain" />
        </MpWidgetCard>
      </v-col>
      <v-col cols="12" md="8">
        <CurTable :headers="headers" :items="report.domains" item-value="domain" hide-default-footer />
      </v-col>
    </v-row>
  </ReportHeader>
</template>
