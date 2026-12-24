<script setup lang="ts">
// In a chart's place when the file that draws it could not be loaded: no connection, or a new version went live
// since the page was opened. The figures around it are there, and nothing reloads by itself.
</script>

<template>
  <p class="chart-missing">This chart couldn’t be drawn. Refresh the page to try again.</p>
</template>

<style scoped>
.chart-missing {
  display: grid;
  place-items: center;
  height: 100%;
  min-height: var(--mp-space-80);
  margin: 0;
  padding: var(--mp-space-16);
  text-align: center;
  font-size: var(--mp-fontSize-13);
  color: var(--text-muted);
}
</style>
