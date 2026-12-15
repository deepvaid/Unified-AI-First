<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

export interface BreadcrumbItem {
  title: string
  /** Route of this level. The last item is the current page and is never a link. */
  to?: RouteLocationRaw
  /** A plain address, for a level outside the router. */
  href?: string
  /** A level the person may not open: shown, not a link. */
  disabled?: boolean
}

withDefaults(defineProps<{
  /** The levels, from the top down. The last one is the current page. */
  items: BreadcrumbItem[]
  /** Cut a long level with an ellipsis (its full name stays in `title`). Off: the current page may wrap. */
  ellipsis?: boolean
  ariaLabel?: string
}>(), {
  ellipsis: false,
  ariaLabel: 'Breadcrumb',
})
</script>

<template>
  <nav
    v-if="items.length"
    class="mp-breadcrumb"
    :class="{ 'mp-breadcrumb--ellipsis': ellipsis }"
    :aria-label="ariaLabel"
  >
    <ol class="mp-breadcrumb__list mp-meta-label">
      <li v-for="(item, index) in items" :key="index" class="mp-breadcrumb__item">
        <v-icon v-if="index > 0" class="mp-breadcrumb__separator" aria-hidden="true">chevron-right</v-icon>
        <span
          v-if="index === items.length - 1"
          class="mp-breadcrumb__label mp-breadcrumb__label--current"
          aria-current="page"
          :title="ellipsis ? item.title : undefined"
        >{{ item.title }}</span>
        <span
          v-else-if="item.disabled"
          class="mp-breadcrumb__label mp-breadcrumb__label--disabled"
          aria-disabled="true"
          :title="ellipsis ? item.title : undefined"
        >{{ item.title }}</span>
        <RouterLink
          v-else-if="item.to"
          class="mp-breadcrumb__label mp-breadcrumb__link"
          :to="item.to"
          :title="ellipsis ? item.title : undefined"
        >{{ item.title }}</RouterLink>
        <a
          v-else-if="item.href"
          class="mp-breadcrumb__label mp-breadcrumb__link"
          :href="item.href"
          :title="ellipsis ? item.title : undefined"
        >{{ item.title }}</a>
        <span
          v-else
          class="mp-breadcrumb__label"
          :title="ellipsis ? item.title : undefined"
        >{{ item.title }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.mp-breadcrumb {
  color: var(--text-muted);
}

.mp-breadcrumb__list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-component-breadcrumb-gap);
  margin: 0;
  padding: 0;
  list-style: none;
  line-height: var(--mp-lineHeight-compact);
}

.mp-breadcrumb__item {
  display: inline-flex;
  align-items: center;
  gap: var(--mp-component-breadcrumb-gap);
  min-width: 0;
}

/* Every level but the current page stays on one line; the current page may wrap. */
.mp-breadcrumb__item:not(:last-child) {
  white-space: nowrap;
}

.mp-breadcrumb__separator {
  flex-shrink: 0;
  /* One line tall and pinned to the top, so it stays beside the first line of a current page that wraps. */
  align-self: flex-start;
  font-size: var(--mp-component-breadcrumb-separatorSize);
  width: var(--mp-component-breadcrumb-separatorSize);
  height: calc(var(--mp-text-metaLabel-fontSize) * var(--mp-lineHeight-compact));
  color: var(--text-muted);
}

.mp-breadcrumb__label {
  min-width: 0;
  color: var(--text-muted);
}

.mp-breadcrumb__label--current {
  color: var(--on-surface);
}

.mp-breadcrumb__label--disabled {
  color: var(--text-disabled);
}

.mp-breadcrumb__link {
  border-radius: var(--mp-radius-4);
  text-decoration: none;
  transition: color var(--mp-motion-duration-fast) var(--mp-motion-easing-standard);
}

.mp-breadcrumb__link:hover,
.mp-breadcrumb__link:focus-visible {
  color: var(--on-surface);
  text-decoration: underline;
}

.mp-breadcrumb__link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.mp-breadcrumb--ellipsis .mp-breadcrumb__list {
  flex-wrap: nowrap;
}

.mp-breadcrumb--ellipsis .mp-breadcrumb__label {
  max-width: var(--mp-component-breadcrumb-itemMaxWidth);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
