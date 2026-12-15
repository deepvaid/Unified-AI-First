<script setup lang="ts">
// One dashboard widget: a card with its title (and the ⓘ some titles carry), its controls on the
// right, and on Marketing the kebab with live's one item, "Remove Widget".
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'

defineProps<{
  title: string
  /** Live shows an ⓘ after the title (its tooltip was not captured, so none is drawn). */
  info?: boolean
  /** Marketing's widgets have the kebab; Service's do not. */
  removable?: boolean
}>()

defineEmits<{ remove: [] }>()
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset dash-widget h-100">
    <div class="dash-widget__head">
      <div class="dash-widget__title d-flex align-center ga-2">
        <h2 class="mp-section-title">{{ title }}</h2>
        <v-icon v-if="info" size="16" class="text-medium-emphasis" aria-hidden="true">info</v-icon>
      </div>
      <div class="dash-widget__controls">
        <slot name="controls" />
        <MpRowActionsMenu v-if="removable" ariaLabel="Widget actions" :itemLabel="title">
          <MpMenuItem title="Remove Widget" icon="trash-2" danger @click="$emit('remove')" />
        </MpRowActionsMenu>
      </div>
    </div>
    <div class="dash-widget__body">
      <slot />
    </div>
  </v-card>
</template>

<style scoped>
.dash-widget {
  display: flex;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
}

.dash-widget__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  min-height: var(--mp-component-control-height);
}

/* The title keeps a column of its own before the controls wrap under it; a long title wraps. */
.dash-widget__title {
  flex: 1 1 var(--mp-component-toolbar-titleMinWidth);
  min-width: 0;
}

.dash-widget__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  margin-inline-start: auto;
}

.dash-widget__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--mp-component-card-gap);
  min-width: 0;
}
</style>
