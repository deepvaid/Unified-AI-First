<script setup lang="ts">
// Merchandising › Smart Collections › Collection Campaigns — live …/smart-collections/campaigns
// (docs/current-app/specs/merchandising-unified.md, "Collection Campaigns"). Live's list: New
// Campaign, and a table of Active (switch), Campaign Name, Status, Scheduled (two date chips) and a
// row menu (Campaign Details, Delete). An expired campaign is muted and can't be switched on. What a
// status is and the list's order are src/merchandising/campaigns.ts.
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import CurPage from '../../../../../../kit/CurPage.vue'
import CurTable from '../../../../../../kit/CurTable.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import { useToast } from '@/composables/useToast'
import { campaignStatus, isExpired, sortCampaigns } from '@/merchandising/campaigns'
import { CAMPAIGN_TODAY, useStoreCampaigns, type StoreCampaign } from '../../../campaignData'
import { useMerchPage } from '../../../merch'
import ScheduleChips from './ScheduleChips.vue'

const { store, trail, at } = useMerchPage()
const router = useRouter()
const { success } = useToast()
const campaigns = useStoreCampaigns(store)
const listAt = at('smart-collections/campaigns')
const editAt = (campaign: StoreCampaign) => `${listAt}/${campaign.id}/edit`

const rows = computed(() => sortCampaigns(campaigns, CAMPAIGN_TODAY))
const expired = (campaign: StoreCampaign) => isExpired(campaign, CAMPAIGN_TODAY)
const headers = [
  { title: 'Active', key: 'enabled', sortable: false },
  { title: 'Campaign Name', key: 'name', sortable: false },
  { title: 'Status', key: 'status', sortable: false },
  { title: 'Scheduled', key: 'scheduled', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]
/** Live mutes an expired campaign's row. */
const rowProps = ({ item }: { item: StoreCampaign }) => (expired(item) ? { class: 'text-medium-emphasis' } : {})

const doomed = ref<StoreCampaign | null>(null)
function remove() {
  const index = doomed.value ? campaigns.findIndex((campaign) => campaign.id === doomed.value!.id) : -1
  if (index >= 0) campaigns.splice(index, 1)
  success('Campaign successfully deleted')
  doomed.value = null
}
</script>

<template>
  <CurPage title="Collection Campaigns" :breadcrumb="trail('Smart Collections', 'Collection Campaigns')">
    <template #actions><v-btn color="primary" variant="flat" :to="`${listAt}/create`">New Campaign</v-btn></template>

    <CurTable
      :headers="headers"
      :items="rows"
      :row-props="rowProps"
      empty-text="No campaigns created yet"
      empty-description="If you need guidance, or would like more information about campaigns, check our documentation"
      @click:row="(_: Event, { item }: { item: StoreCampaign }) => router.push(editAt(item))"
    >
      <template #item.enabled="{ item }">
        <v-tooltip v-if="expired(item)" text="You can’t enable this campaign because it has expired. Update the dates to activate it again." location="top" max-width="320">
          <template #activator="{ props: tip }">
            <span v-bind="tip" class="d-inline-flex" @click.stop>
              <v-switch :model-value="false" color="primary" hide-details inset density="compact" disabled :aria-label="`${item.name} has expired and can’t be enabled`" />
            </span>
          </template>
        </v-tooltip>
        <v-switch
          v-else
          v-model="item.enabled"
          color="primary"
          hide-details
          inset
          density="compact"
          :aria-label="`${item.name} is active`"
          @update:model-value="success('Campaign successfully updated')"
          @click.stop
        />
      </template>
      <template #item.name="{ item }">
        <router-link class="mp-link font-weight-medium" :class="{ 'text-medium-emphasis': expired(item) }" :to="editAt(item)" @click.stop>{{ item.name }}</router-link>
      </template>
      <template #item.status="{ item }"><MpStatusChip :status="campaignStatus(item, CAMPAIGN_TODAY)" type="campaign" size="sm" /></template>
      <template #item.scheduled="{ item }"><ScheduleChips :start="item.start" :end="item.end" /></template>
      <template #item.actions="{ item }">
        <MpRowActionsMenu ariaLabel="Campaign actions" :itemLabel="item.name">
          <MpMenuItem title="Campaign Details" icon="calendar-range" :to="editAt(item)" />
          <v-divider class="my-1" />
          <MpMenuItem title="Delete" icon="trash-2" danger @click="doomed = item" />
        </MpRowActionsMenu>
      </template>
    </CurTable>

    <!-- The app's own delete prompt, as Default Merchandising asks it. -->
    <MpConfirmDialog
      :model-value="!!doomed"
      title="Are you sure to delete?"
      message="Are you sure you want to delete this? Warning: You cannot undo this action."
      confirm-label="Delete"
      danger
      @update:model-value="doomed = null"
      @confirm="remove"
    />
  </CurPage>
</template>
