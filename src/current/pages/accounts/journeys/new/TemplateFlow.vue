<script setup lang="ts">
// A template's flow, as live's dialog shows it in a picture: the steps as small tiles in the Journey
// Builder's colours and glyphs, their names under them, thin grey arrows between them and the branch
// labels ("Yes", "No", "20%") on the arrows, on the builder's light grid. Drawn in one SVG that
// scales to its box, as live's image does; nothing in it is interactive.
import { computed, useId, type Component } from 'vue'
import { Circle, Clock, Mail, MailX, Percent, Power, ShoppingBag, ShoppingCart, Split, UserPlus, Users } from 'lucide-vue-next'
import { stepType } from '../[journeyId]/builder/data'
import { TILE, flowSummary, layoutFlow, type TemplateFlow } from './flows'

const props = defineProps<{
  flow: TemplateFlow
  /** The template's name, for the picture's accessible name. */
  title: string
}>()

// The builder's glyphs (its data.ts names them) for the step types the templates use.
const GLYPHS: Record<string, Component> = {
  'user-plus': UserPlus, 'shopping-cart': ShoppingCart, 'shopping-bag': ShoppingBag, users: Users,
  mail: Mail, 'mail-x': MailX, clock: Clock, split: Split, percent: Percent, power: Power,
}
const GLYPH = 16

const layout = computed(() => layoutFlow(props.flow))
const steps = computed(() =>
  layout.value.steps.map((step) => {
    const type = stepType(step.type)
    return { ...step, tone: type.tone, glyph: GLYPHS[type.icon] ?? Circle }
  }),
)
const label = computed(() => `${props.title} flow: ${flowSummary(props.flow)}`)
const arrow = useId()
</script>

<template>
  <div class="cur-flow">
    <svg class="cur-flow__picture" :viewBox="`0 0 ${layout.width} ${layout.height}`" role="img" :aria-label="label">
      <defs>
        <marker :id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerUnits="userSpaceOnUse" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" class="cur-flow__arrow" />
        </marker>
      </defs>

      <g v-for="link in layout.links" :key="link.key">
        <path :d="link.d" class="cur-flow__line" :marker-end="`url(#${arrow})`" />
        <text v-if="link.label" :x="link.labelX" :y="link.labelY" class="cur-flow__branch">{{ link.label }}</text>
      </g>

      <g v-for="step in steps" :key="step.id" :class="`cur-flow__step cur-flow__step--${step.tone}`">
        <rect :x="step.x" :y="step.y" :width="TILE" :height="TILE" class="cur-flow__tile" />
        <component :is="step.glyph" :x="step.x + (TILE - GLYPH) / 2" :y="step.y + (TILE - GLYPH) / 2" :size="GLYPH" />
        <text class="cur-flow__name" :x="step.x + TILE / 2" :y="step.y + TILE + 13">
          <tspan v-for="(line, i) in step.lines" :key="i" :x="step.x + TILE / 2" :dy="i ? 13 : 0">{{ line }}</tspan>
        </text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
/* The builder canvas's grid, under the picture. */
.cur-flow {
  background-color: rgb(var(--v-theme-background));
  background-image:
    linear-gradient(rgb(var(--v-theme-on-surface), 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgb(var(--v-theme-on-surface), 0.06) 1px, transparent 1px);
  background-size: var(--mp-space-16) var(--mp-space-16);
}

.cur-flow__picture {
  display: block;
  width: 100%;
  height: auto;
}

.cur-flow__line {
  fill: none;
  stroke: var(--on-surface-muted);
  stroke-width: 1px;
  vector-effect: non-scaling-stroke;
}

.cur-flow__arrow {
  fill: var(--on-surface-muted);
}

.cur-flow__tile {
  rx: var(--mp-radius-8);
}

.cur-flow__name {
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-medium);
  text-anchor: middle;
  fill: var(--on-surface);
}

.cur-flow__branch {
  font-size: var(--mp-fontSize-10);
  text-anchor: end;
  fill: var(--on-surface-muted);
}

/* The builder's tag colour pairs: the tile in the container colour, the glyph in its foreground. */
.cur-flow__step--sky { color: var(--tag-sky-on-container); }
.cur-flow__step--sky .cur-flow__tile { fill: var(--tag-sky-container); }
.cur-flow__step--green { color: var(--tag-green-on-container); }
.cur-flow__step--green .cur-flow__tile { fill: var(--tag-green-container); }
.cur-flow__step--blue { color: var(--tag-blue-on-container); }
.cur-flow__step--blue .cur-flow__tile { fill: var(--tag-blue-container); }
.cur-flow__step--violet { color: var(--tag-violet-on-container); }
.cur-flow__step--violet .cur-flow__tile { fill: var(--tag-violet-container); }
.cur-flow__step--red { color: var(--tag-red-on-container); }
.cur-flow__step--red .cur-flow__tile { fill: var(--tag-red-container); }
</style>
