<script setup lang="ts">
/**
 * DvAnswerCard — the one card an answer of Da Vinci's brings, whatever it shows. Three bands on one inset:
 * the head (what it is, with the shop's own picture where there is one), the body, and the foot (what
 * happened, then the buttons: the main one first). A band with nothing in it is not drawn.
 *
 * The sentence above the card says the finding; the card shows the thing itself and never repeats the
 * sentence. There is no icon for decoration: `lead` is a product, an email, a journey or a state.
 */
withDefaults(defineProps<{
  title?: string
  /** One muted line under the title. */
  meta?: string
  /** The body runs edge to edge: rows with lines between them, a chart. */
  flush?: boolean
  /** What happened when a button was pressed, said once beside what is left to press. */
  outcome?: string
}>(), {
  title: undefined,
  meta: undefined,
  outcome: undefined,
})
</script>

<template>
  <v-card flat border rounded="lg" class="dv-answer" :class="{ 'dv-answer--bare': !title && !$slots.head }" role="group" :aria-label="title">
    <div v-if="title || $slots.head" class="dv-answer__head">
      <span v-if="$slots.lead" class="dv-answer__lead"><slot name="lead" /></span>
      <div class="dv-answer__words">
        <slot name="head">
          <div class="dv-answer__title">{{ title }}<slot name="title-append" /></div>
          <!-- An email that does not fit breaks before its @, not before its last letter. -->
          <div v-if="meta" class="dv-answer__meta"><template v-for="(part, i) in meta.split('@')" :key="i"><template v-if="i"><wbr>@</template>{{ part }}</template></div>
        </slot>
      </div>
      <span v-if="$slots.trailing" class="dv-answer__trailing"><slot name="trailing" /></span>
    </div>

    <div v-if="$slots.default" class="dv-answer__body" :class="{ 'dv-answer__body--flush': flush }"><slot /></div>

    <div v-if="outcome || $slots.actions" class="dv-answer__foot">
      <!-- There before it says anything: a screen reader announces what changes in it, not what comes with it. -->
      <p class="dv-answer__outcome" role="status">{{ outcome }}</p>
      <slot name="actions" />
    </div>
  </v-card>
</template>

<style scoped>
/* 12px inside a 16px panel (the Da Vinci radius scale). The theme's own v-card radius is !important. */
.v-card.dv-answer {
  border-radius: var(--mp-radius-12) !important;
  background: rgb(var(--v-theme-surface));
  color: var(--on-surface);
}

.dv-answer__head,
.dv-answer__body,
.dv-answer__foot {
  padding-inline: var(--mp-space-16);
}

.dv-answer__head {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-12);
  padding-block: var(--mp-space-14) var(--mp-space-10);
}

.dv-answer__lead,
.dv-answer__trailing {
  flex: none;
}

.dv-answer__words {
  flex: 1 1 0;
  min-width: 0;
}

.dv-answer__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4) var(--mp-space-8);
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  overflow-wrap: anywhere;
}

.dv-answer__meta {
  margin-top: var(--mp-space-2);
  font-size: var(--mp-fontSize-13);
  line-height: var(--mp-lineHeight-snug);
  overflow-wrap: break-word;
  color: var(--on-surface-muted);
}

.dv-answer__body {
  padding-bottom: var(--mp-space-14);
  font-size: var(--mp-fontSize-14);
}

/* With no head, what comes first keeps the head's air (a body of rows runs to the edge). */
.dv-answer--bare .dv-answer__body {
  padding-top: var(--mp-space-14);
}

.dv-answer .dv-answer__body--flush {
  padding: 0;
}

/* Rows of a flush body run edge to edge, their words on the card's inset: no bleed of their own. */
.dv-answer__body--flush :deep(.mp-list-row) {
  width: 100%;
  margin-inline: 0;
  padding-inline: var(--mp-space-16);
  border-radius: 0;
}

.dv-answer__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-8);
  padding-block: var(--mp-space-4) var(--mp-space-14);
}

.dv-answer__body--flush + .dv-answer__foot {
  padding-top: var(--mp-space-12);
  border-top: 1px solid var(--border-default);
}

.dv-answer__outcome {
  flex: 1 1 var(--mp-component-toolbar-titleMinWidth);
  margin: 0;
  font-size: var(--mp-fontSize-14);
  color: var(--on-surface);
}

/* Waiting to say something, it takes no room from the button. */
.dv-answer__outcome:empty {
  position: absolute;
}
</style>
