<script setup lang="ts">
import type { DashboardActivityData } from '@/stores/dashboards/types'

defineProps<{
  data: DashboardActivityData
}>()

const tagColors: Record<string, { bg: string; color: string }> = {
  email: { bg: 'var(--accent-soft)', color: 'var(--accent-ink)' },
  order: { bg: 'color-mix(in oklch, var(--cloud-commerce-accent) 12%, transparent)', color: 'var(--cloud-commerce-text)' },
  audience: { bg: 'color-mix(in oklch, var(--cloud-contacts-accent) 12%, transparent)', color: 'var(--cloud-contacts-text)' },
  automation: { bg: 'color-mix(in oklch, var(--cloud-marketing-accent) 12%, transparent)', color: 'var(--cloud-marketing-text)' },
}

function getTagStyle(tag: string) {
  const fallback = tagColors.email
  const picked = tag in tagColors ? tagColors[tag as keyof typeof tagColors] : undefined
  const colors = (picked ?? fallback) as { bg: string; color: string }
  return { background: colors.bg, color: colors.color }
}
</script>

<template>
  <!-- A scrollable region must be keyboard-reachable so its content can be
       scrolled without a pointer (axe: scrollable-region-focusable). -->
  <div class="activity-feed" tabindex="0" role="region" aria-label="Recent activity">
    <div
      v-for="(item, index) in data.items"
      :key="item.id"
      class="activity-feed__row"
      :class="{ 'activity-feed__row--last': index === data.items.length - 1 }"
    >
      <span class="activity-feed__chip" :style="getTagStyle(item.tag)">
        <v-icon size="14">{{ item.icon }}</v-icon>
      </span>
      <div class="activity-feed__content">
        <div class="activity-feed__eyebrow">{{ item.eyebrow }}</div>
        <div class="activity-feed__title">{{ item.title }}</div>
        <div v-if="item.meta" class="activity-feed__meta">{{ item.meta }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.activity-feed {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  /* A row cut by the bottom edge reads as "more below": a bottom-edge scroll
     shadow, the tables' CSS-only recipe (global.scss, UX-009) turned vertical.
     The cover scrolls with the content and hides the shadow once the end is
     reached or nothing overflows. */
  background-repeat: no-repeat;
  background-position: center bottom, center bottom;
  background-size: 100% var(--mp-space-20), 100% var(--mp-space-20);
  background-attachment: local, scroll;
  background-image:
    linear-gradient(var(--surface-primary), var(--surface-primary)),
    linear-gradient(to top, color-mix(in srgb, var(--scrim-overlay) 35%, transparent), transparent);
}

.activity-feed__row {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-10);
  padding: var(--mp-space-10) 0;
  border-bottom: 1px solid var(--border-subtle);
}

.activity-feed__row--last {
  border-bottom: none;
}

.activity-feed__chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: var(--r-chip);
}

.activity-feed__content {
  min-width: 0;
  flex: 1;
}

.activity-feed__eyebrow {
  font-family: var(--mp-fontFamily-mono);
  font-size: var(--mp-fontSize-11);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--muted);
  margin-bottom: 1px;
}

.activity-feed__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.activity-feed__meta {
  font-size: var(--mp-fontSize-12);
  font-weight: var(--mp-fontWeight-medium);
  color: var(--muted);
  margin-top: 1px;
  font-variant-numeric: tabular-nums;
}
</style>
