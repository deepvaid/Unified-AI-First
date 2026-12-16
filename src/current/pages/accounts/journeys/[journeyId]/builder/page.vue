<script setup lang="ts">
// Journey Builder — live /accounts/:accountId/journeys/:journeyId/builder
// (docs/current-app/specs/journey-builder.md). A full-bleed canvas inside the app shell: the journey
// name centred at the top, the palette at the left, a search button at the top right and the action
// bar at the bottom right. The first journey is an empty draft, so the canvas has no nodes.
// Nothing saves, publishes or activates.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { cur } from '../../../../../paths'
import { journeyRows } from '../../data'
import { PALETTE } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const journey = computed(() => journeyRows.find((row) => String(row.id) === String(route.params.journeyId)))

const dragging = ref(false)
const searchOpen = ref(false)
const query = ref('')
</script>

<template>
  <div class="mp-frame-fill cur-builder">
    <aside class="cur-builder__palette" aria-label="Journey items">
      <v-switch v-model="dragging" label="Drag" density="compact" class="cur-builder__drag" />
      <section v-for="group in PALETTE" :key="group.title" :data-palette-group="group.title" class="cur-builder__group">
        <h2 class="cur-builder__group-title">{{ group.title }}</h2>
        <v-btn
          v-for="item in group.items"
          :key="item"
          block
          variant="flat"
          :class="['cur-builder__item', `cur-builder__item--${group.tone}`]"
        >{{ item }}</v-btn>
      </section>
    </aside>

    <div class="cur-builder__canvas">
      <h1 class="cur-builder__title">{{ journey?.name ?? 'Journey' }}</h1>

      <div class="cur-builder__search">
        <template v-if="searchOpen">
          <v-text-field
            v-model="query"
            ariaLabel="Search contacts"
            placeholder="Email, Phone Number or Contact ID"
            hide-details
            class="cur-builder__search-field"
          />
          <v-btn color="primary" variant="flat" icon="search" aria-label="Find contact" />
        </template>
        <v-btn
          v-else
          color="secondary"
          variant="flat"
          icon="search"
          aria-label="Search contacts"
          @click="searchOpen = true"
        />
      </div>

      <div class="cur-builder__actions">
        <v-btn color="secondary" variant="flat" prepend-icon="save">Save as Draft</v-btn>
        <v-btn color="secondary" variant="flat" prepend-icon="save">Save</v-btn>
        <v-btn color="secondary" variant="flat" prepend-icon="eraser">Clear</v-btn>
        <v-btn color="secondary" variant="flat" icon="log-out" aria-label="Exit" :to="cur(`/accounts/${accountId}/journeys`)" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.cur-builder {
  display: flex;
  background: rgb(var(--v-theme-surface));
}

.cur-builder__palette {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) * 2 + var(--mp-space-32));
  padding: var(--mp-space-8) var(--mp-space-12);
  overflow-y: auto;
  background: rgb(var(--v-theme-surface));
  border-right: 1px solid rgb(var(--v-theme-on-surface), 0.12);
}

.cur-builder__drag {
  display: flex;
  justify-content: flex-end;
}

/* live puts the word before the toggle */
.cur-builder__drag :deep(.v-selection-control) {
  flex-direction: row-reverse;
}

.cur-builder__group {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-8);
  margin-bottom: var(--mp-space-16);
}

.cur-builder__group-title {
  margin: 0;
  font-size: var(--mp-fontSize-12);
  font-weight: 400;
  text-align: center;
  color: rgb(var(--v-theme-on-surface), 0.6);
}

.cur-builder__item {
  font-size: var(--mp-fontSize-12);
}

.cur-builder__item--sky { background: var(--tag-sky-container); color: var(--tag-sky-on-container); }
.cur-builder__item--green { background: var(--tag-green-container); color: var(--tag-green-on-container); }
.cur-builder__item--blue { background: var(--tag-blue-container); color: var(--tag-blue-on-container); }
.cur-builder__item--violet { background: var(--tag-violet-container); color: var(--tag-violet-on-container); }
.cur-builder__item--red { background: var(--tag-red-container); color: var(--tag-red-on-container); }

.cur-builder__canvas {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  background-color: rgb(var(--v-theme-background));
  background-image:
    linear-gradient(rgb(var(--v-theme-on-surface), 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgb(var(--v-theme-on-surface), 0.06) 1px, transparent 1px);
  background-size: var(--mp-space-24) var(--mp-space-24);
}

.cur-builder__title {
  margin: 0;
  padding-top: var(--mp-space-12);
  text-align: center;
  font-size: var(--mp-fontSize-20);
  font-weight: 500;
}

.cur-builder__search {
  position: absolute;
  top: var(--mp-space-12);
  right: var(--mp-space-12);
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.cur-builder__search-field {
  width: calc(var(--mp-space-80) * 3);
}

.cur-builder__actions {
  position: absolute;
  right: var(--mp-space-12);
  bottom: var(--mp-space-12);
  display: flex;
  gap: var(--mp-space-8);
}
</style>
