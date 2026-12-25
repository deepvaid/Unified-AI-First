<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EmailThumb from '@/components/marketing/EmailThumb.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'
import { useToast } from '@/composables/useToast'
import { formatRate, openRate } from '@/marketing/campaignRates'
import { hasResults } from '@/marketing/campaignRules'
import { campaignContentIds, useCampaignsStore, type Campaign } from '@/stores/useCampaigns'
import { useContentStore } from '@/stores/useContent'
import { shortDate } from '@/utils/displayDate'

// UAT: /accounts/:id/campaigns/new — "Create New Campaign / Select your campaign type."
// Navigation chooser: tiles are real links via MpOptionCard's navigation mode
// (`to`, no `selected`), per the one chooser convention (wizard pass, 2026-08-30).
const route = useRoute()
const router = useRouter()
const store = useCampaignsStore()
const content = useContentStore()
const toast = useToast()

const accountId = computed(() => String(route.params.accountId ?? '116000'))
const backTo = computed(() => ({ name: 'EmailCampaigns', params: { accountId: accountId.value } }))

const tiles = computed(() => [
  {
    id: 'email',
    title: 'Email campaign',
    description: 'One message to a chosen audience. Send it now, schedule it, or make it recurring.',
    icon: 'mail',
    to: { name: 'CreateEmailCampaign', params: { accountId: accountId.value } },
  },
  {
    id: 'ab',
    title: 'A/B email campaign',
    description: 'Test subject lines, content, or senders across split groups; the winner sends to the rest.',
    icon: 'split',
    to: { name: 'CreateAbCampaign', params: { accountId: accountId.value } },
  },
])

// Under the types: what someone who came here may want instead of a blank campaign.
const thumbOf = (campaign: Campaign) => content.emailsOf(campaign)[0]?.blocks
const editorOf = (campaign: Campaign) => ({
  name: campaign.config?.kind === 'ab_email' ? 'CreateAbCampaign' : 'CreateEmailCampaign',
  params: { accountId: accountId.value },
  query: { id: String(campaign.id) },
})
const reportOf = (campaign: Campaign) => ({ name: 'CampaignReport', params: { accountId: accountId.value, id: String(campaign.id) } })

/** The ones made last come first in the store. One with its email chosen is nearer to being sent. */
const drafts = computed(() => store.campaigns.filter((c) => c.status === 'Draft')
  .sort((a, b) => Number(!!thumbOf(b)) - Number(!!thumbOf(a))).slice(0, 3))
const sent = computed(() => store.campaigns.filter(hasResults)
  .sort((a, b) => (b.sentDate ?? '').localeCompare(a.sentDate ?? '')).slice(0, 3))

function duplicate(campaign: Campaign) {
  const copy = store.getCampaign(store.duplicateCampaign(campaign.id) ?? 0)
  if (!copy) return
  // The email it was sent with may have been deleted since, or one of an A/B campaign's.
  const emails = content.emailsOf(copy).length
  toast.success(emails && emails === campaignContentIds(copy).length ? 'It is a draft with the same audience and email.' : 'It is a draft with the same audience. Choose an email for it.', { title: `“${campaign.name}” duplicated` })
  void router.push(editorOf(copy))
}

// Deep links that used to land on the old single-route wizard (row edits,
// Da Vinci draft handoffs) carry ?id / ?source=davinci — forward them to the
// wizard that owns the draft's kind instead of showing the chooser.
onMounted(() => {
  const idParam = route.query.id
  const isDaVinci = route.query.source === 'davinci'
  if (!idParam && !isDaVinci) return
  const existing = idParam ? store.getCampaign(Number(idParam)) : undefined
  const target = existing?.config?.kind === 'ab_email' ? 'CreateAbCampaign' : 'CreateEmailCampaign'
  void router.replace({ name: target, params: { accountId: accountId.value }, query: route.query })
})
</script>

<template>
  <div class="d-flex flex-column ga-6">
    <MpPageHeader
      title="Create a campaign"
      subtitle="Choose the campaign type."
      emphasis="prominent"
      :back-to="backTo"
    />
    <div class="ctc-grid">
      <MpOptionCard
        v-for="tile in tiles"
        :key="tile.id"
        :to="tile.to"
        :title="tile.title"
        :description="tile.description"
        :icon="tile.icon"
        :heading-level="2"
        class="h-100"
      />
    </div>
    <div v-if="drafts.length || sent.length" class="ctc-grid">
      <MpWidgetCard v-if="drafts.length" title="Carry on with a draft">
        <MpListRow
          v-for="campaign in drafts"
          :key="campaign.id"
          variant="divided"
          :to="editorOf(campaign)"
          :title="campaign.name"
          :subtitle="[campaign.listName, thumbOf(campaign) ? '' : 'No email chosen yet'].filter(Boolean).join(' · ')"
        >
          <template #lead><EmailThumb size="sm" :blocks="thumbOf(campaign)" /></template>
        </MpListRow>
      </MpWidgetCard>
      <MpWidgetCard v-if="sent.length" title="Start from one you sent">
        <MpListRow
          v-for="campaign in sent"
          :key="campaign.id"
          variant="divided"
          :to="reportOf(campaign)"
          :title="campaign.name"
          :subtitle="`Sent ${shortDate(campaign.sentDate!)} · ${formatRate(openRate(campaign.metrics))} opened`"
        >
          <template #lead><EmailThumb size="sm" :blocks="thumbOf(campaign)" /></template>
          <template #actions>
            <v-btn variant="outlined" size="small" prepend-icon="copy" class="text-none" :aria-label="`Duplicate ${campaign.name}`" @click="duplicate(campaign)">Duplicate</v-btn>
          </template>
        </MpListRow>
      </MpWidgetCard>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ctc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-20);
  max-width: var(--mp-layout-contentMaxWidth);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .ctc-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
