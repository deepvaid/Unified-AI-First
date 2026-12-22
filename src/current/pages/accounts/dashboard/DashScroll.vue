<script setup lang="ts">
// The list of a list widget (Contact Search, Recent Updated Lists). Where cards sit side by side it
// takes the height its row leaves it and scrolls, so a long list never makes the row taller and the
// small cards beside it stretch. Stacked on a narrow window there is no row to match, so it shows whole.
</script>

<template>
  <div class="dash-scroll">
    <slot />
  </div>
</template>

<style scoped lang="scss">
@media (min-width: $mp-layout-breakpointSplit) {
  .dash-scroll {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: var(--mp-component-widget-listMinHeight);
    /* Out to the card's edges, so the scrollbar and the shade sit on them. */
    margin-inline: calc(var(--mp-widget-card-inset) * -1);
    margin-bottom: calc(var(--mp-widget-card-inset) * -1);
    /* Less the app's scrollbar (global.scss) at the end, its place always kept: the rows line up with the
       card's other content whether or not the list scrolls. */
    padding-inline: var(--mp-widget-card-inset) calc(var(--mp-widget-card-inset) - var(--mp-space-6));
    padding-bottom: var(--mp-component-card-paddingCompact);
    overflow-y: auto;
    scrollbar-gutter: stable;
    /* A row cut by the bottom edge reads as "more below": the activity feed's scroll shadow
       (DashboardActivityWidget). The cover scrolls with the list and hides it at the end. */
    background-repeat: no-repeat;
    background-position: center bottom, center bottom;
    background-size: 100% var(--mp-space-20), 100% var(--mp-space-20);
    background-attachment: local, scroll;
    background-image:
      linear-gradient(var(--surface-primary), var(--surface-primary)),
      linear-gradient(to top, color-mix(in srgb, var(--scrim-overlay) 35%, transparent), transparent);
  }

  /* "Nothing to show" fits the same box, so a search that finds nobody does not move the row. */
  .dash-scroll :deep(.mp-empty-state) {
    flex: 1 0 auto;
    min-height: 0;
    padding-block: var(--mp-space-16);
  }
}
</style>
