<script setup lang="ts">
import DvCampaignCard from '../DvCampaignCard.vue'
import DvContentCard from '../DvContentCard.vue'
import DvKpiRow from '../DvKpiRow.vue'
import DvChartCard from '../DvChartCard.vue'
import DvSegmentCard from '../DvSegmentCard.vue'
import DvInsightCard from '../DvInsightCard.vue'
import DvPlaceCard from '../DvPlaceCard.vue'
import DvTourListCard from '../DvTourListCard.vue'
import DvJobCard from '../DvJobCard.vue'
import type { DvCardDescriptor } from '@/composables/useDaVinciIntents'
import { useCopilotStore } from '@/stores/useCopilot'

defineProps<{
  cards: DvCardDescriptor[]
}>()

const emit = defineEmits<{
  action: [payload: { card: DvCardDescriptor; action: string }]
}>()

const copilot = useCopilotStore()

function onAction(card: DvCardDescriptor, action: string) {
  emit('action', { card, action })
}
</script>

<template>
  <div class="dv-intent-cards">
    <template v-for="(card, i) in cards" :key="`${card.type}-${i}`">
      <DvCampaignCard
        v-if="card.type === 'campaign'"
        :name="card.props.name"
        :subject="card.props.subject"
        :audience="card.props.audience"
        :audience-size="card.props.audienceSize"
        :send-time="card.props.sendTime"
        :channel="card.props.channel"
        :status="card.props.status"
        :draft-id="card.props.draftId"
        :remaining="card.props.remaining"
        @review="onAction(card, 'review-draft')"
        @change="onAction(card, 'change-brief')"
      />
      <DvContentCard
        v-else-if="card.type === 'content'"
        v-bind="card.props"
        @use="onAction(card, 'use')"
        @copy="onAction(card, 'copy')"
      />
      <DvKpiRow v-else-if="card.type === 'kpis'" :kpis="card.props.kpis" />
      <DvChartCard
        v-else-if="card.type === 'chart'"
        v-bind="card.props"
        @saved="copilot.markChartSaved(card, $event)"
      />
      <DvSegmentCard
        v-else-if="card.type === 'segment'"
        :name="card.props.name"
        :rules="card.props.rules"
        :estimated-size="card.props.estimatedSize"
        :saved-segment-id="card.props.savedSegmentId"
        @save="onAction(card, 'save')"
        @open="onAction(card, 'open')"
      />
      <DvInsightCard
        v-else-if="card.type === 'insight'"
        v-bind="card.props"
        @action="onAction(card, 'action')"
      />
      <!-- The button names what it acts on: a card can hold two places, or several tours. -->
      <DvPlaceCard
        v-else-if="card.type === 'place'"
        :places="card.props.places"
        @open="onAction(card, `open:${$event}`)"
        @tour="onAction(card, `tour:${$event}`)"
      />
      <DvTourListCard
        v-else-if="card.type === 'tours'"
        :tours="card.props.tours"
        @start="onAction(card, `tour:${$event}`)"
      />
      <DvJobCard
        v-else-if="card.type === 'job'"
        v-bind="card.props"
        @confirm="onAction(card, 'confirm')"
        @undo="onAction(card, 'undo')"
        @open="onAction(card, `job:${JSON.stringify($event)}`)"
      />
    </template>
  </div>
</template>

<style scoped>
.dv-intent-cards {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  min-width: 0;
}
</style>
