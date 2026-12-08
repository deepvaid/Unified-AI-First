<script setup lang="ts">
import { computed } from 'vue'
import MpListRow from '@/components/MpListRow.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import { ACTIVITY_ICONS, type ActivityEntry } from '@/marketplace/activity'

/**
 * A marketplace channel's recent sync events, newest first (PRD "Recent Activity"): products sent,
 * stock updated, orders imported, tracking sent back, returns, cancellations and failures.
 */
const props = withDefaults(defineProps<{
  entries: readonly ActivityEntry[]
  /** Show only the newest few (the Overview card); omit for all of them (the Activity tab). */
  limit?: number
  /** The time the relative times count from. */
  now: number
}>(), {
  limit: undefined,
})

const shown = computed(() => (props.limit ? props.entries.slice(0, props.limit) : props.entries))

function ago(at: string): string {
  const diff = props.now - Date.parse(at)
  if (diff < 60_000) return 'Just now'
  const minutes = Math.round(diff / 60_000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(diff / 3_600_000)
  if (hours < 24) return `${hours}h ago`
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(at))
}
</script>

<template>
  <div v-if="shown.length" role="list" class="marketplace-activity">
    <MpListRow
      v-for="entry in shown"
      :key="entry.id"
      variant="divided"
      role="listitem"
      :title="entry.text"
      :meta="ago(entry.at)"
    >
      <template #lead>
        <v-icon size="16" :class="entry.kind === 'failure' ? 'marketplace-activity__icon--failure' : 'marketplace-activity__icon'">
          {{ ACTIVITY_ICONS[entry.kind] }}
        </v-icon>
      </template>
    </MpListRow>
  </div>
  <MpEmptyState v-else icon="history" title="No activity yet" description="Syncs, orders and updates from the marketplace show up here." :heading-level="3" />
</template>

<style scoped>
.marketplace-activity__icon {
  color: var(--icon-secondary);
}

/* A failure is named in its text too; the colour only helps it stand out. */
.marketplace-activity__icon--failure {
  color: var(--neg);
}
</style>
