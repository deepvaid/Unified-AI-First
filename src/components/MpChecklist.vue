<script setup lang="ts">
// A checklist of tasks in groups: each group is a heading with its count and a card of rows; a
// row shows whether the task is done, to do or skipped, and opens to say what to do. One task
// is open at a time. It was the body of the Get started page; the page keeps the data and what
// the buttons do.
import { nextTick, ref } from 'vue'

export interface ChecklistTask {
  id: string
  title: string
  state: 'todo' | 'done' | 'skipped'
  /** A short note on a to-do row, such as "≈ 10 min". */
  meta?: string
  /** Lucide icon of the open task. */
  icon?: string
  /** What to do, shown when the task is open. */
  description?: string
  /** Why it matters: a second, muted line under the description. */
  note?: string
}

export interface ChecklistGroup {
  id: string
  title: string
  description?: string
  tasks: ChecklistTask[]
}

withDefaults(defineProps<{
  groups: ChecklistGroup[]
  headingLevel?: 2 | 3 | 4
}>(), {
  headingLevel: 2,
})

/** The id of the open task, or null when every task is closed. */
const expanded = defineModel<string | null>('expanded', { default: null })

const STATE_LABEL = { todo: 'to do', done: 'complete', skipped: 'skipped' } as const

const doneCount = (group: ChecklistGroup) => group.tasks.filter((task) => task.state === 'done').length

function toggle(id: string) {
  expanded.value = expanded.value === id ? null : id
}

// Acting on a task usually closes it, which removes the button that had focus. The page calls
// `focusTask(id)` afterwards so focus lands on the task's row instead of dropping to <body>.
const rows = ref<Record<string, HTMLButtonElement | null>>({})
function focusTask(id: string) {
  nextTick(() => rows.value[id]?.focus())
}
defineExpose({ focusTask })
</script>

<template>
  <div class="mp-checklist">
    <section v-for="group in groups" :key="group.id" class="mp-checklist__group">
      <div class="mp-checklist__head">
        <div class="mp-checklist__heading">
          <component :is="`h${headingLevel}`" class="mp-checklist__title text-subtitle-1 font-weight-semibold">
            {{ group.title }}
            <span
              v-if="doneCount(group) === group.tasks.length"
              class="mp-checklist__complete"
              role="img"
              aria-label="Group complete"
            >🎉</span>
          </component>
          <p v-if="group.description" class="text-body-2 text-medium-emphasis mb-0">{{ group.description }}</p>
        </div>
        <span class="mp-checklist__count text-caption text-medium-emphasis">{{ doneCount(group) }}/{{ group.tasks.length }}</span>
      </div>

      <v-card variant="flat" border rounded="lg" class="overflow-hidden">
        <div
          v-for="task in group.tasks"
          :key="task.id"
          class="mp-checklist__task"
          :class="`mp-checklist__task--${task.state}`"
        >
          <button
            :ref="(el) => { rows[task.id] = el as HTMLButtonElement | null }"
            type="button"
            class="mp-checklist__row"
            :aria-expanded="expanded === task.id"
            :aria-label="`${task.title} — ${STATE_LABEL[task.state]}`"
            @click="toggle(task.id)"
          >
            <span class="mp-checklist__check" aria-hidden="true">
              <v-icon v-if="task.state === 'done'" size="22" color="success">circle-check</v-icon>
              <v-icon v-else-if="task.state === 'skipped'" size="22">circle-minus</v-icon>
              <v-icon v-else size="22">circle</v-icon>
            </span>
            <span class="mp-checklist__task-title text-body-2">{{ task.title }}</span>
            <v-chip v-if="task.state === 'todo' && task.meta" size="x-small" variant="tonal" class="flex-shrink-0">{{ task.meta }}</v-chip>
            <v-icon size="16" class="mp-checklist__chevron">{{ expanded === task.id ? 'chevron-up' : 'chevron-down' }}</v-icon>
          </button>

          <v-expand-transition>
            <div v-if="expanded === task.id" class="mp-checklist__body">
              <div class="mp-checklist__detail">
                <div v-if="task.icon" class="mp-checklist__icon">
                  <v-icon size="22" color="primary">{{ task.icon }}</v-icon>
                </div>
                <div class="mp-checklist__detail-main">
                  <p v-if="task.description" class="text-body-2 mb-1">{{ task.description }}</p>
                  <p v-if="task.note" class="text-caption text-medium-emphasis mb-0">{{ task.note }}</p>
                  <div v-if="$slots.actions" class="mp-checklist__actions">
                    <slot name="actions" :task="task" />
                  </div>
                </div>
              </div>
            </div>
          </v-expand-transition>
        </div>
      </v-card>
    </section>
  </div>
</template>

<style scoped>
.mp-checklist {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-24);
}

.mp-checklist__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--mp-space-12);
  margin-bottom: var(--mp-space-8);
  padding-inline: var(--mp-space-4);
}

.mp-checklist__heading {
  min-width: 0;
}

.mp-checklist__title {
  line-height: var(--mp-lineHeight-snug);
}

.mp-checklist__complete {
  margin-left: var(--mp-space-4);
}

.mp-checklist__count {
  flex-shrink: 0;
}

.mp-checklist__task {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.mp-checklist__task:last-child {
  border-bottom: none;
}

.mp-checklist__row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-12);
  width: 100%;
  padding: var(--mp-space-16);
  border: none;
  background: transparent;
  color: var(--on-surface);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: background var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.mp-checklist__row:hover {
  background: rgba(var(--v-theme-primary), 0.03);
}

.mp-checklist__row:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

.mp-checklist__check {
  display: inline-flex;
  flex-shrink: 0;
  color: var(--on-surface-muted);
}

.mp-checklist__task--todo .mp-checklist__check {
  color: rgba(var(--v-theme-on-surface), 0.28);
}

.mp-checklist__task-title {
  flex: 1 1 0;
  min-width: 0;
}

.mp-checklist__task--done .mp-checklist__task-title,
.mp-checklist__task--skipped .mp-checklist__task-title {
  color: var(--on-surface-muted);
}

.mp-checklist__chevron {
  flex-shrink: 0;
  color: var(--on-surface-muted);
}

/* The check pops once when a task becomes done. */
.mp-checklist__task--done .mp-checklist__check :deep(svg) {
  animation: mp-checklist-pop var(--mp-motion-duration-slow) var(--mp-motion-easing-standard);
}

@keyframes mp-checklist-pop {
  0% { transform: scale(0.6); }
  60% { transform: scale(1.15); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .mp-checklist__task--done .mp-checklist__check :deep(svg) {
    animation: none;
  }
}

.mp-checklist__body {
  margin-top: calc(var(--mp-space-4) * -1);
  padding: 0 var(--mp-space-16) var(--mp-space-16);
}

.mp-checklist__detail {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-16);
  padding: var(--mp-space-12) var(--mp-space-14);
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: var(--mp-radius-10);
  background: rgba(var(--v-theme-surface-variant), 0.14);
}

.mp-checklist__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  border-radius: var(--mp-radius-10);
  background: rgba(var(--v-theme-primary), 0.08);
}

.mp-checklist__detail-main {
  flex: 1 1 0;
  min-width: 0;
}

.mp-checklist__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  margin-top: var(--mp-space-12);
}
</style>
