<script setup lang="ts">
// A campaign report's top, shared by its three tabs (docs/current-app/specs/campaign-report.md): the
// Email Campaigns trail with its back link, the campaign's name, Export Report and the ⓘ, then the
// Dashboard / ISP / Details tabs with Start Date and End Date at the row's right. Each tab is its own
// address; choosing one opens it.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { SAMPLE_TODAY, isoDate } from '../../../../kit/seed'
import { cur } from '../../../../paths'

type Tab = 'dashboard' | 'isp' | 'details'

const props = defineProps<{ name: string; tab: Tab }>()

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const reportPath = cur(`/accounts/${accountId}/campaigns/${String(route.params.campaignId)}`)

const crumbs = computed(() => [{ title: 'Email Campaigns', to: cur(`/accounts/${accountId}/campaigns`) }, { title: props.name }])

const TABS: { key: Tab; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'isp', label: 'ISP' },
  { key: 'details', label: 'Details' },
]
function choose(key: string) {
  if (key !== props.tab) void router.push(key === 'dashboard' ? reportPath : `${reportPath}/${key}`)
}

const start = ref<Date | null>(null)
const end = ref<Date | null>(null)
const startOpen = ref(false)
const endOpen = ref(false)
const show = (d: Date | null) => (d ? isoDate(d) : '')
</script>

<template>
  <CurPage :title="name" :breadcrumb="crumbs">
    <template #actions>
      <v-btn color="primary" variant="flat">Export Report</v-btn>
      <!-- Live's ⓘ; its tooltip was not captured, so none is drawn. -->
      <v-icon size="20" class="text-medium-emphasis" aria-hidden="true">info</v-icon>
    </template>

    <template #tabs>
      <MpFilterTabs :model-value="tab" :tabs="TABS" aria-label="Campaign report" @update:model-value="choose" />
      <!-- The report's date range filters every tab, so it sits at the right of the tabs' row. -->
      <div class="cur-report-dates">
        <v-menu v-model="startOpen" :close-on-content-click="false">
          <template #activator="{ props: activator }">
            <!-- Chrome beside the tabs: no label (placeholder + aria-label) and no message line, so it is the row's 40px. -->
            <v-text-field v-bind="activator" :model-value="show(start)" placeholder="Start Date" aria-label="Start Date" append-inner-icon="calendar" readonly hide-details class="cur-report-date" />
          </template>
          <v-date-picker v-model="start" :max="SAMPLE_TODAY" hide-header @update:model-value="startOpen = false" />
        </v-menu>
        <v-menu v-model="endOpen" :close-on-content-click="false">
          <template #activator="{ props: activator }">
            <v-text-field v-bind="activator" :model-value="show(end)" placeholder="End Date" aria-label="End Date" append-inner-icon="calendar" readonly hide-details class="cur-report-date" />
          </template>
          <v-date-picker v-model="end" :max="SAMPLE_TODAY" hide-header @update:model-value="endOpen = false" />
        </v-menu>
      </div>
    </template>

    <slot />
  </CurPage>
</template>

<style scoped>
.cur-report-dates {
  display: flex;
  gap: var(--mp-space-8);
  margin-inline-start: auto;
}

.cur-report-date {
  width: var(--mp-component-toolbar-searchMinWidth);
}
</style>
