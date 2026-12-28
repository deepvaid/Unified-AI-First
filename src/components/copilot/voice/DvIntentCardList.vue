<script setup lang="ts">
import { computed } from 'vue'
import DvCampaignCard from '../DvCampaignCard.vue'
import DvContentCard from '../DvContentCard.vue'
import DvFigureCard from '../DvFigureCard.vue'
import DvChartCard from '../DvChartCard.vue'
import DvSegmentCard from '../DvSegmentCard.vue'
import DvInsightCard from '../DvInsightCard.vue'
import DvPlaceCard from '../DvPlaceCard.vue'
import DvTourListCard from '../DvTourListCard.vue'
import DvJobCard from '../DvJobCard.vue'
import DvJourneyCard from '../DvJourneyCard.vue'
import DvEngineCard from '../DvEngineCard.vue'
import DvTodayCard from '../DvTodayCard.vue'
import type { DvCardDescriptor } from '@/composables/useDaVinciIntents'
import { useCopilotStore } from '@/stores/useCopilot'

const props = defineProps<{
  cards: DvCardDescriptor[]
}>()

const emit = defineEmits<{
  action: [payload: { card: DvCardDescriptor; action: string }]
}>()

const copilot = useCopilotStore()

type Figures = Extract<DvCardDescriptor, { type: 'kpis' }>['props']['kpis']

/**
 * The cards as they are drawn. Figures and what follows them are two descriptors, in kept conversations too, and
 * one card on screen: with the chart they sum up, or with the one page that breaks them down.
 */
const drawn = computed(() => props.cards.flatMap((card, i): Array<{ card: DvCardDescriptor; i: number; figures?: Figures }> => {
  const before = props.cards[i - 1]
  if (card.type === 'kpis' && joins(props.cards[i + 1])) return []
  return [{ card, i, figures: before?.type === 'kpis' && joins(card) ? before.props.kpis : undefined }]
}))
const joins = (card?: DvCardDescriptor) => card?.type === 'chart' || (card?.type === 'place' && card.props.places.length === 1 && !card.props.places[0]!.locked)

function onAction(card: DvCardDescriptor, action: string) {
  emit('action', { card, action })
}
</script>

<template>
  <div class="dv-intent-cards">
    <template v-for="{ card, i, figures } in drawn" :key="`${card.type}-${i}`">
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
      <DvFigureCard v-else-if="card.type === 'kpis'" :kpis="card.props.kpis" />
      <DvFigureCard
        v-else-if="card.type === 'place' && figures"
        :kpis="figures"
        :place="card.props.places[0]"
        @open="onAction(card, `open:${$event}`)"
        @tour="onAction(card, `tour:${$event}`)"
      />
      <DvChartCard
        v-else-if="card.type === 'chart'"
        v-bind="card.props"
        :kpis="figures"
        @saved="copilot.markChartSaved(card, $event)"
      />
      <DvSegmentCard
        v-else-if="card.type === 'segment'"
        :name="card.props.name"
        :rules="card.props.rules"
        :estimated-size="card.props.estimatedSize"
        :model="card.props.model"
        :saved-segment-id="card.props.savedSegmentId"
        @save="onAction(card, 'save')"
        @open="onAction(card, 'open')"
      />
      <DvJourneyCard v-else-if="card.type === 'journey'" :goal="card.props.goal" @open="onAction(card, 'open')" />
      <DvEngineCard v-else-if="card.type === 'engine'" v-bind="card.props" />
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
        @open="onAction(card, $event.kind === 'answer' ? `ask:${$event.request}` : `job:${JSON.stringify($event)}`)"
      />
      <DvTodayCard v-else-if="card.type === 'today'" :rows="card.props.rows" @act="onAction(card, $event)" />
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
