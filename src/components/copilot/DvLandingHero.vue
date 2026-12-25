<script setup lang="ts">
import { computed } from 'vue'
import type { TodayRow } from '@/davinci/today'
import DvPills from './DvPills.vue'
import DvTodayCard from './DvTodayCard.vue'
import DvOrbitOrb from './voice/DvOrbitOrb.vue'

// Where a conversation with Da Vinci starts: the orb, the greeting, what the shop
// needs today, and what to ask. Used by the text-mode start (MpDaVinciBot) and the
// voice-mode ready state (DvOrbitVoiceSurface, without Today); only the host footer differs.
const props = withDefaults(
  defineProps<{
    /** First name shown in the greeting ("Hi Sarah,"); a visitor without one is "there". */
    name?: string
    /** Gradient second line */
    prompt?: string
    /** What waits in the shop today: number and words. Nothing is drawn for an empty list. */
    today?: TodayRow[]
    /** What to ask, as pills */
    suggestions?: string[]
    /** Identity orb size in px */
    orbSize?: number
  }>(),
  {
    name: 'there',
    prompt: 'what should we look at?',
    today: () => [],
    suggestions: () => [],
    orbSize: 104,
  },
)

const emit = defineEmits<{
  suggestion: [text: string]
  /** A row of Today was pressed: what it does (`todayAct`). */
  today: [action: string]
}>()

const pills = computed(() => props.suggestions.map((text) => ({ label: text, value: text })))
</script>

<template>
  <div class="dv-hero">
    <DvOrbitOrb :size="orbSize" />
    <h2 class="dv-hero__hi">Hi {{ name }},</h2>
    <div class="dv-hero__ask">{{ prompt }}</div>
    <section v-if="today.length" class="dv-hero__today" aria-label="Today">
      <h3 class="dv-hero__label">Today</h3>
      <DvTodayCard :rows="today" @act="emit('today', $event)" />
    </section>
    <DvPills v-if="pills.length" :pills="pills" class="dv-hero__pills" @select="emit('suggestion', $event)" />
  </div>
</template>

<style scoped>
.dv-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.dv-hero__hi,
.dv-hero__ask {
  font-size: var(--mp-fontSize-28);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.18;
  letter-spacing: -0.5px;
}

.dv-hero__hi {
  margin: var(--mp-space-16) 0 0;
  color: rgb(var(--v-theme-on-surface));
}

.dv-hero__ask {
  text-wrap: balance;
  background: var(--dv-hero-grad);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.dv-hero__today {
  width: 100%;
  margin-top: var(--mp-space-24);
  text-align: start;
}

.dv-hero__label {
  margin: 0 0 var(--mp-space-8);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--on-surface-muted);
}

.dv-hero__pills {
  justify-content: center;
  margin-top: var(--mp-space-20);
}

/* Under rows that start at the left, the pills do too. */
.dv-hero__today + .dv-hero__pills {
  align-self: stretch;
  justify-content: flex-start;
}
</style>
