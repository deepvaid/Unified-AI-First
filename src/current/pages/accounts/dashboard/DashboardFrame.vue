<script setup lang="ts">
// The Dashboard's frame, in the target look (the prototype's dashboard header): one band in the
// card colour pinned at the top of the frame, holding the dashboard's name with its switcher (the
// account's other dashboards), an optional tab row with the page actions at its end, and an
// optional filter row; the cards scroll under it. At phone width the band scrolls with the page.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import { resolveDashboard, subscribedDashboards, type DashboardKey } from '../../../kit/subscriptions'

defineProps<{
  subtitle?: string
  /** A row of tabs under the title; the actions then sit at its end. */
  tabs?: { key: string; label: string }[]
}>()

const tab = defineModel<string>('tab')

/** The account's dashboards; the switcher lists them when there is more than one. */
const dashboards = subscribedDashboards()
const route = useRoute()
const router = useRouter()
const current = computed(() => resolveDashboard(route.query.tab, dashboards))
const title = computed(() => current.value?.label ?? 'Dashboard')

function choose(key: DashboardKey) {
  if (key !== current.value?.key) router.push({ query: { tab: key } })
}
</script>

<template>
  <div class="mp-frame-fill dash-frame">
    <header class="dash-frame__band">
      <div class="dash-frame__top">
        <MpPageHeader :title="title" :subtitle="subtitle" density="compact">
          <template v-if="dashboards.length > 1" #title-append>
            <v-menu location="bottom start">
              <template #activator="{ props: activator, isActive }">
                <v-btn
                  v-bind="activator"
                  :icon="isActive ? 'chevron-up' : 'chevron-down'"
                  variant="text"
                  size="small"
                  :aria-label="`Switch dashboard. Current: ${title}`"
                  aria-haspopup="menu"
                  class="dash-frame__switcher"
                />
              </template>
              <v-list density="compact" role="menu" aria-label="Dashboards">
                <MpMenuItem
                  v-for="d in dashboards"
                  :key="d.key"
                  :title="d.label"
                  :icon="d.icon"
                  :active="d.key === current?.key"
                  color="primary"
                  @click="choose(d.key)"
                />
              </v-list>
            </v-menu>
          </template>
          <template v-if="!tabs && $slots.actions" #actions>
            <slot name="actions" />
          </template>
        </MpPageHeader>
      </div>

      <div v-if="tabs" class="dash-frame__tabs">
        <MpFilterTabs :model-value="tab ?? tabs[0]?.key ?? ''" :tabs="tabs" @update:model-value="tab = $event" :aria-label="`${title} dashboard`" class="dash-frame__tabbar" />
        <div v-if="$slots.actions" class="dash-frame__actions">
          <slot name="actions" />
        </div>
      </div>

      <div v-if="$slots.filters || $slots.status" class="dash-frame__filters">
        <div class="dash-frame__filters-start">
          <slot name="filters" />
        </div>
        <div class="dash-frame__status text-medium-emphasis">
          <slot name="status" />
        </div>
      </div>
    </header>

    <div class="dash-frame__body">
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
.dash-frame {
  display: flex;
  flex-direction: column;
}

/* The card colour, edge to edge, as the prototype's title and date band. */
.dash-frame__band {
  flex: none;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-primary);
  color: var(--on-surface);
}

.dash-frame__top {
  padding: var(--mp-space-16) var(--mp-layout-shellInsetInline) var(--mp-space-8);
}

/* The band owns the space under the title (MpPageHeader renders two roots, so it takes no class). */
.dash-frame__top :deep(.mp-page-header) {
  margin-bottom: 0 !important;
}

.dash-frame__switcher {
  color: var(--on-surface-muted);
}

.dash-frame__tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  padding: 0 var(--mp-layout-shellInsetInline);
}

.dash-frame__tabbar {
  margin-bottom: 0 !important;
}

.dash-frame__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-8);
}

.dash-frame__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  padding: var(--mp-space-10) var(--mp-layout-shellInsetInline);
  border-top: 1px solid var(--border-subtle);
}

.dash-frame__filters-start {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
}

.dash-frame__status {
  font-size: var(--mp-fontSize-13);
}

.dash-frame__body {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--mp-space-24) var(--mp-layout-shellInsetInline) var(--mp-layout-shellInsetBlock);
}

/* A phone has no room for a pinned band: the page scrolls as one. */
@media (max-width: $mp-layout-breakpointCompact) {
  .dash-frame {
    height: auto;
    overflow: visible;
  }

  .dash-frame__body {
    overflow: visible;
  }

  .dash-frame__top,
  .dash-frame__tabs,
  .dash-frame__filters,
  .dash-frame__body {
    padding-inline: var(--mp-layout-shellInsetCompact);
  }
}
</style>
