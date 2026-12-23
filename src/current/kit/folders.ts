// Folders on a replica table, the target app's way (the product owner's ask, 16 Dec 2026): the
// folder menu in the table's toolbar, Manage folders, and Move to folder on a row, all from the
// design system (MpFolderSelect, MpManageFoldersDrawer, MpMoveToFolderDialog) over the one folder
// store. `useCurFolders(scope, () => rows)` files each row in a sample folder of that scope (about
// a third stay unfiled), keeps what the merchant moves, and gives the rows the chosen folder shows.
// `<CurFolders :folders>` draws the controls; put it in CurTable's #actions.
import { computed, ref, type ComputedRef, type Ref } from 'vue'
import { useFoldersStore, type Folder, type FolderScope } from '@/stores/useFolders'

type RowId = string | number

/** The same folder for the same row on every load. */
function hash(id: RowId): number {
  let h = 2166136261
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return Math.abs(h)
}

export function useCurFolders<T extends { id: RowId }>(scope: FolderScope, rows: () => readonly T[]) {
  const store = useFoldersStore()
  const folders = computed<Folder[]>(() => store.foldersByScope(scope))
  /** Rows are filed by these, so that a folder made or deleted later doesn't move them all. */
  const samples = store.sampleFoldersByScope(scope)
  const selected = ref<string | null>(null)
  const moved = ref<Record<string, string | null>>({})
  const manageOpen = ref(false)
  const moving = ref<T | null>(null)

  function folderOf(row: T): string | null {
    const key = String(row.id)
    const list = folders.value
    const id = key in moved.value ? moved.value[key]! : (() => {
      const h = hash(row.id)
      return h % 3 === 0 || !samples.length ? null : samples[h % samples.length]!.id
    })()
    // A folder that was deleted leaves its rows unfiled.
    return id && list.some((f) => f.id === id) ? id : null
  }

  /** The folder and its subfolders. */
  const within = (id: string) => new Set([id, ...folders.value.filter((f) => f.parentId === id).map((f) => f.id)])

  const counts = computed(() => {
    const out: Record<string, number> = {}
    for (const folder of folders.value) {
      const ids = within(folder.id)
      out[folder.id] = rows().filter((row) => {
        const at = folderOf(row)
        return at !== null && ids.has(at)
      }).length
    }
    return out
  })

  const visible = computed(() => {
    if (!selected.value) return rows()
    const ids = within(selected.value)
    return rows().filter((row) => {
      const at = folderOf(row)
      return at !== null && ids.has(at)
    })
  })

  const folderName = (row: T) => folders.value.find((f) => f.id === folderOf(row))?.name ?? 'Unfiled'

  function startMove(row: T) {
    moving.value = row
  }
  function move(target: string | null) {
    if (moving.value) moved.value = { ...moved.value, [String(moving.value.id)]: target }
    moving.value = null
  }
  function onDeleted(id: string) {
    if (selected.value === id) selected.value = null
  }

  return { scope, folders, selected, counts, visible, total: computed(() => rows().length), manageOpen, moving, folderOf, folderName, startMove, move, onDeleted }
}

/** What CurFolders reads; written with methods so a table of any row type can pass its own. */
export interface CurFolders {
  scope: FolderScope
  folders: ComputedRef<Folder[]>
  selected: Ref<string | null>
  counts: ComputedRef<Record<string, number>>
  total: ComputedRef<number>
  manageOpen: Ref<boolean>
  moving: Ref<{ id: RowId } | null>
  folderOf(row: { id: RowId }): string | null
  move(target: string | null): void
  onDeleted(id: string): void
}
