<script setup lang="ts">
// The canvas's sample email: one row of two HTML blocks, centred at 600px (a phone's width on
// mobile). Clicking a block selects it (blue outline, the move handle on its right edge, trash and
// copy under it); clicking the row around the blocks selects the row (handle on its left edge).
// Move, trash and copy were not used during capture: they keep their look and do nothing.
import { EMAIL_BLOCKS } from './data'

defineProps<{ mobile: boolean }>()
/** `'row'`, a block's id, or null. */
const selected = defineModel<string | null>({ required: true })
</script>

<template>
  <div class="email" :class="{ 'email--mobile': mobile }">
    <div
      class="email__row"
      :class="{ 'email__row--selected': selected === 'row' }"
      data-email-row
      @click="selected = 'row'"
    >
      <div
        v-for="block in EMAIL_BLOCKS"
        :key="block.id"
        class="email__block"
        :class="{ 'email__block--hero': block.hero, 'email__block--selected': selected === block.id }"
        :data-email-block="block.id"
        @click.stop="selected = block.id"
      >
        <template v-for="(line, i) in block.lines" :key="i">
          <div v-if="line.kind === 'item'" class="email__item">
            <strong>{{ line.label }}</strong>
            <span class="email__muted">{{ line.value }}</span>
          </div>
          <div v-else-if="line.kind === 'total'" class="email__total">
            <strong>{{ line.label }}</strong>
            <strong>{{ line.value }}</strong>
          </div>
          <div v-else-if="line.kind === 'button'">
            <v-sheet color="secondary" rounded="lg" class="email__button">{{ line.text }}</v-sheet>
          </div>
          <p v-else :class="`email__${line.kind}`">{{ 'text' in line ? line.text : '' }}</p>
        </template>

        <template v-if="selected === block.id">
          <v-btn icon="move" size="small" color="primary" variant="flat" class="email__handle email__handle--end" aria-label="Move block" @click.stop />
          <div class="email__tools">
            <v-btn icon="trash-2" size="small" color="primary" variant="flat" aria-label="Delete block" @click.stop />
            <v-btn icon="copy" size="small" color="primary" variant="flat" aria-label="Duplicate block" @click.stop />
          </div>
        </template>
      </div>
      <!-- The row's own space under its blocks, where a click selects the row. -->
      <div class="email__row-end" data-email-row-end />

      <v-btn
        v-if="selected === 'row'"
        icon="move"
        size="small"
        color="primary"
        variant="flat"
        class="email__handle email__handle--start"
        aria-label="Move row"
        @click.stop
      />
    </div>
  </div>
</template>

<style scoped>
.email {
  width: 100%;
  max-width: calc(var(--mp-space-80) * 7.5);
  margin-inline: auto;
  font-size: var(--mp-fontSize-13);
  color: var(--on-surface);
  background: var(--surface-primary);
}

.email--mobile {
  max-width: var(--mp-layout-previewPanelWidth);
}

.email__row {
  position: relative;
  outline: 2px solid transparent;
  cursor: pointer;
}

.email__row--selected {
  outline-color: rgb(var(--v-theme-primary));
}

.email__row-end {
  height: var(--mp-space-24);
}

.email__block {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-4);
  padding: var(--mp-space-16) var(--mp-space-20);
  text-align: center;
  outline: 2px solid transparent;
  outline-offset: -2px;
}

.email__block:hover,
.email__block--selected {
  outline-color: rgb(var(--v-theme-primary));
}

.email__block--hero {
  padding-block: var(--mp-space-24);
  background: var(--tag-sky-container);
  color: var(--tag-sky-on-container);
}

.email__strong {
  font-weight: var(--mp-fontWeight-bold);
}

.email__title {
  margin-block: var(--mp-space-4);
  font-size: var(--mp-fontSize-28);
  font-weight: var(--mp-fontWeight-bold);
  line-height: 1.2;
}

.email__heading {
  margin-top: var(--mp-space-12);
  font-size: var(--mp-fontSize-16);
  font-weight: var(--mp-fontWeight-bold);
}

.email__muted {
  color: var(--on-surface-muted);
}

.email__button {
  padding: var(--mp-space-10) var(--mp-space-20);
  font-weight: var(--mp-fontWeight-bold);
}

.email__item,
.email__total {
  display: flex;
  justify-content: space-between;
  gap: var(--mp-space-16);
  width: 100%;
  margin-top: var(--mp-space-12);
  padding: var(--mp-space-12) var(--mp-space-20);
  text-align: start;
}

.email__item {
  border: 1px solid var(--border-subtle);
}

.email__total {
  font-size: var(--mp-fontSize-15);
  background: var(--surface-secondary);
}

.email__handle {
  position: absolute;
  top: 50%;
  z-index: 1;
  transform: translateY(-50%);
}

.email__handle--end {
  right: calc(-1 * var(--mp-space-20));
}

.email__handle--start {
  left: calc(-1 * var(--mp-space-20));
}

.email__tools {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 1;
  display: flex;
}
</style>
