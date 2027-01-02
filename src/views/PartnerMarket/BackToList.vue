<script setup lang="ts">
// The way back above an app and an agency. When the list is the page behind, it goes back to it as it was left, at the same
// place, as the browser's own Back does; from anywhere else it opens the whole list.
import { useRouter } from 'vue-router'
import { listBehind, searchBehind } from '@/partners/visitor'

const props = defineProps<{
  /** Where the list is: "/agencies". */
  list: string
  /** "All agencies". */
  all: string
}>()

const router = useRouter()
const behind: unknown = history.state?.back
const search = searchBehind(behind, props.list)
function back(event: MouseEvent) {
  // With a key held it opens in a tab of its own, as any link does.
  if (!listBehind(behind, props.list) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  router.back()
}
</script>

<template>
  <RouterLink :to="search ?? list" class="pm-back mp-link" @click.capture="back"><v-icon size="18" aria-hidden="true">chevron-left</v-icon>{{ search ? 'Back to the list' : all }}</RouterLink>
</template>

<style scoped>
.pm-back {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--mp-space-4);
  min-height: var(--mp-space-32);
  margin-bottom: calc(-1 * var(--mp-space-20));
  font-size: var(--mp-fontSize-14);
}
</style>
