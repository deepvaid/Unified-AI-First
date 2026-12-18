<script setup lang="ts">
// A table's folder controls, the target app's way: the folder menu (All folders, each folder with
// its count, Manage folders), the Manage folders drawer and the Move to folder dialog a row's
// "Move to folder" opens. The state is useCurFolders' (kit/folders.ts).
import { computed } from 'vue'
import MpFolderSelect from '@/components/MpFolderSelect.vue'
import MpManageFoldersDrawer from '@/components/MpManageFoldersDrawer.vue'
import MpMoveToFolderDialog from '@/components/MpMoveToFolderDialog.vue'
import type { CurFolders } from './folders'

const props = defineProps<{
  folders: CurFolders
  /** How a row is named in the Move to folder dialog, e.g. its `name`. */
  itemLabel?: (row: never) => string
}>()

const f = computed(() => props.folders)
const moveOpen = computed({
  get: () => f.value.moving.value !== null,
  set: (open: boolean) => {
    if (!open) f.value.moving.value = null
  },
})
const movingLabel = computed(() => {
  const row = f.value.moving.value as Record<string, unknown> | null
  if (!row) return undefined
  if (props.itemLabel) return props.itemLabel(row as never)
  return String(row.name ?? row.title ?? '')
})
</script>

<template>
  <MpFolderSelect
    v-model="f.selected.value"
    :folders="f.folders.value"
    :counts="f.counts.value"
    :total-count="f.total.value"
    @manage="f.manageOpen.value = true"
  />
  <MpManageFoldersDrawer v-model="f.manageOpen.value" :scope="f.scope" :counts="f.counts.value" @deleted="f.onDeleted" />
  <MpMoveToFolderDialog
    v-model="moveOpen"
    :scope="f.scope"
    :current-folder-id="f.moving.value ? f.folderOf(f.moving.value) : null"
    :item-label="movingLabel"
    @move="f.move"
  />
</template>
