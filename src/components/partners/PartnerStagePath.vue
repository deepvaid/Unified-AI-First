<script setup lang="ts">
import { computed } from 'vue'
import type { Referral } from '@/partners/referrals'
import { REFERRAL_STAGES, STAGE_MEANING, isCustomer, stageDate } from '@/partners/referrals'
import { calendarDay } from '@/utils/displayDate'

// How far a customer a partner sent has got: a part for each stage, and the day it reached the last one. What happens
// now is said while something does; a store that is live needs no words for it.

const props = defineProps<{ referral: Referral }>()

const lost = computed(() => props.referral.stage === 'Not won')
const at = computed(() => (REFERRAL_STAGES as readonly string[]).indexOf(props.referral.stage))
</script>

<template>
  <div class="stage-path">
    <span v-if="!lost" class="stage-path__parts" :class="{ 'stage-path__parts--won': isCustomer(referral) }" aria-hidden="true">
      <span v-for="(stage, index) in REFERRAL_STAGES" :key="stage" :class="{ 'is-reached': index <= at }" />
    </span>
    <span class="stage-path__words"><strong>{{ referral.stage }}</strong> {{ referral.stage === 'In talks' || referral.stage === 'Live' ? 'since' : 'on' }} {{ calendarDay(stageDate(referral)) }}</span>
    <span v-if="referral.stage !== 'Live' && !lost" class="stage-path__now">{{ STAGE_MEANING[referral.stage] }}</span>
  </div>
</template>

<style scoped>
.stage-path {
  display: grid;
  gap: var(--mp-space-2);
  font-size: var(--mp-fontSize-14);
}

.stage-path__parts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mp-space-4);
  max-width: 240px;
  margin-bottom: var(--mp-space-4);
}

.stage-path__parts > span {
  height: var(--mp-space-4);
  border-radius: var(--mp-radius-full);
  background: var(--border-default);
}

.stage-path__parts > .is-reached {
  background: var(--accent-default);
}

.stage-path__parts--won > .is-reached {
  background: var(--pos);
}

.stage-path__words strong {
  font-weight: var(--mp-fontWeight-medium);
}

.stage-path__now {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
