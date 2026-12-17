<script setup lang="ts">
// The menu editor, live's Edit Navigation: the menu's name and status in the head, its items as a
// tree of two levels with live's row menu, and the chosen item's details beside it. Items move by
// their row menu (live also drags them). Save keeps the menu for the visit and returns to the list.
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import { useToast } from '@/composables/useToast'
import CurPage from '../../../../kit/CurPage.vue'
import { RESOURCE_TYPES, newId, type MenuNode, type StoreMenuRow } from '../../../../kit/storeContent'
import { useStorePage } from '../../../../kit/useStorePage'
import { storefrontUrl } from '../../../../paths'

const props = defineProps<{ id?: string }>()
const { admin, at, store } = useStorePage()
const router = useRouter()
const { success } = useToast()
const list = at('navigation')

const found = admin.menus.find((m) => m.id === props.id)
const form = reactive<StoreMenuRow>(JSON.parse(JSON.stringify(found ?? { id: newId('menu'), name: '', status: 'Active', items: [] })) as StoreMenuRow)
const closed = ref(new Set<string>())
const chosen = ref<string | null>(null)

interface Row { node: MenuNode; siblings: MenuNode[]; index: number; parent: MenuNode | null }
const rows = computed<Row[]>(() => form.items.flatMap((node, index) => [
  { node, siblings: form.items, index, parent: null },
  ...(closed.value.has(node.id) ? [] : node.children.map((child, i) => ({ node: child, siblings: node.children, index: i, parent: node }))),
]))
const selected = computed(() => rows.value.find((r) => r.node.id === chosen.value)?.node)
const image = ref<string | null>('none')

function toggle(id: string) {
  const next = new Set(closed.value)
  if (!next.delete(id)) next.add(id)
  closed.value = next
}
function addTo(parent: MenuNode | null) {
  const node: MenuNode = { id: newId('item'), title: 'New item', resource: 'Custom URL', link: '/', hidden: false, children: [] }
  ;(parent ? parent.children : form.items).push(node)
  if (parent && closed.value.has(parent.id)) toggle(parent.id)
  chosen.value = node.id
}
function shift(row: Row, offset: -1 | 1) {
  row.siblings.splice(row.index + offset, 0, ...row.siblings.splice(row.index, 1))
}
/** Under the item above it: two levels, as live. */
function indent(row: Row) {
  const above = row.siblings[row.index - 1]
  if (row.parent || !above || row.node.children.length) return
  row.siblings.splice(row.index, 1)
  above.children.push(row.node)
}
function outdent(row: Row) {
  if (!row.parent) return
  row.siblings.splice(row.index, 1)
  form.items.splice(form.items.indexOf(row.parent) + 1, 0, row.node)
}
function remove(row: Row) {
  row.siblings.splice(row.index, 1)
  if (chosen.value === row.node.id) chosen.value = null
}
const removeSelected = () => {
  const row = rows.value.find((r) => r.node.id === chosen.value)
  if (row) remove(row)
}
function save() {
  const copy = JSON.parse(JSON.stringify(form)) as StoreMenuRow
  if (found) Object.assign(found, copy)
  else admin.menus.unshift(copy)
  success('Menu saved.')
  router.push(list)
}
</script>

<template>
  <CurPage v-if="!id || found" :title="id ? 'Edit Navigation' : 'Create a Menu'" :eyebrow="`Navigation · ${id ? 'Navigation Details' : 'New'}`" :back-to="list">
    <template #actions>
      <v-btn variant="outlined" prepend-icon="eye" :href="storefrontUrl(store.channelId)" target="_blank" rel="noopener">Preview</v-btn>
      <v-btn variant="outlined" :to="list">Cancel</v-btn>
      <v-btn color="primary" variant="flat" :disabled="!form.name.trim()" @click="save">Save</v-btn>
    </template>

    <v-card flat border rounded="lg" class="mp-card-inset">
      <div class="menu-head">
        <v-text-field v-model="form.name" label="Menu name *" class="menu-head__name" />
        <v-switch :model-value="form.status === 'Active'" label="Active" class="flex-grow-0" @update:model-value="(on) => (form.status = on ? 'Active' : 'Inactive')" />
      </div>
    </v-card>

    <div class="menu-editor">
      <v-card flat border rounded="lg" class="menu-editor__tree">
        <div class="menu-editor__bar">
          <div>
            <h2 class="mp-section-title">Menu structure</h2>
            <div class="text-caption text-medium-emphasis">Manual</div>
          </div>
          <v-btn variant="outlined" prepend-icon="plus" @click="addTo(null)">Add New</v-btn>
        </div>
        <v-table v-if="rows.length">
          <thead>
            <tr><th scope="col">Menu Page Name</th><th scope="col">Level</th><th scope="col" class="text-end">Actions</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.node.id" :class="{ 'menu-row--on': row.node.id === chosen }">
              <td>
                <div class="menu-row" :class="{ 'menu-row--child': row.parent }">
                  <v-btn v-if="row.node.children.length" :icon="closed.has(row.node.id) ? 'chevron-right' : 'chevron-down'" variant="text" size="x-small" :aria-label="`${closed.has(row.node.id) ? 'Open' : 'Close'} ${row.node.title}`" :aria-expanded="!closed.has(row.node.id)" @click="toggle(row.node.id)" />
                  <span v-else class="menu-row__gap" aria-hidden="true" />
                  <button type="button" class="menu-row__name" :aria-current="row.node.id === chosen ? 'true' : undefined" @click="chosen = row.node.id">{{ row.node.title }}</button>
                  <v-icon v-if="row.node.hidden" size="14" class="text-medium-emphasis" aria-label="Hidden">eye-off</v-icon>
                </div>
              </td>
              <td><v-chip size="x-small" variant="outlined" :color="row.parent ? undefined : 'primary'">{{ row.parent ? 'L2' : 'L1' }}</v-chip></td>
              <td>
                <div class="d-flex justify-end">
                  <MpRowActionsMenu ariaLabel="Item actions" :itemLabel="row.node.title">
                    <MpMenuItem title="Add Subpage" icon="plus" :disabled="!!row.parent" @click="addTo(row.node)" />
                    <MpMenuItem title="Move up" icon="arrow-up" :disabled="row.index === 0" @click="shift(row, -1)" />
                    <MpMenuItem title="Move down" icon="arrow-down" :disabled="row.index === row.siblings.length - 1" @click="shift(row, 1)" />
                    <MpMenuItem title="Indent" icon="indent-increase" :disabled="!!row.parent || row.index === 0 || !!row.node.children.length" @click="indent(row)" />
                    <MpMenuItem title="Outdent" icon="indent-decrease" :disabled="!row.parent" @click="outdent(row)" />
                    <MpMenuItem :title="row.node.hidden ? 'Show' : 'Hide'" :icon="row.node.hidden ? 'eye' : 'eye-off'" @click="row.node.hidden = !row.node.hidden" />
                    <v-divider class="my-1" />
                    <MpMenuItem title="Remove From Menu" icon="trash-2" danger @click="remove(row)" />
                  </MpRowActionsMenu>
                </div>
              </td>
            </tr>
          </tbody>
        </v-table>
        <MpEmptyState v-else icon="list" title="No items yet" description="Add New puts the first one in this menu." :heading-level="3" />
      </v-card>

      <v-card flat border rounded="lg" class="mp-card-inset menu-editor__item">
        <MpSectionHeader title="Item details" />
        <template v-if="selected">
          <p class="text-body-2 text-medium-emphasis mb-4">Feeds storefront mega menu configuration</p>
          <MpFormGrid :key="selected.id">
            <v-text-field v-model="selected.title" label="Menu Page Name" />
            <v-select v-model="selected.resource" :items="RESOURCE_TYPES" label="Resource type" />
            <v-text-field v-model="selected.link" label="Link To *" />
            <MpFormField label="Image source" :hint="image === 'none' ? 'Mega menu shows text only for this link (no feature tile image).' : undefined">
              <MpSegmentedControl v-model="image" :items="[{ value: 'custom', label: 'Custom' }, { value: 'none', label: 'None' }]" size="sm" ariaLabel="Image source" />
            </MpFormField>
            <div class="d-flex flex-wrap ga-2">
              <v-btn variant="outlined" @click="selected.hidden = !selected.hidden">{{ selected.hidden ? 'Show on Storefront' : 'Hide on Storefront' }}</v-btn>
              <v-btn variant="outlined" color="error" @click="removeSelected">Remove From Menu</v-btn>
            </div>
          </MpFormGrid>
        </template>
        <MpEmptyState v-else icon="list" title="Nothing selected yet" description="Select a menu item to edit label, link, and image." :heading-level="3" />
      </v-card>
    </div>
  </CurPage>
  <v-card v-else flat border rounded="lg">
    <MpEmptyState icon="network" title="Menu not found" action-label="Navigation" :heading-level="1" @action="router.push(list)" />
  </v-card>
</template>

<style scoped>
.menu-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--mp-space-24);
}

.menu-head__name {
  flex: 0 1 var(--mp-layout-previewPanelWidth);
}

.menu-editor {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--mp-space-16);
}

.menu-editor__tree {
  flex: 3 1 var(--mp-layout-previewPanelWidth);
  min-width: 0;
}

.menu-editor__item {
  flex: 2 1 var(--mp-component-toolbar-searchWidth);
  min-width: 0;
}

.menu-editor__tree :deep(.v-table) {
  border-radius: 0;
}

.menu-editor__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-padding);
}

.menu-row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
}

.menu-row--child {
  padding-inline-start: var(--mp-space-24);
}

/* The toggle's own width, so names line up with and without one. */
.menu-row__gap {
  flex: none;
  width: var(--mp-space-28);
}

.menu-row--on {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.menu-row__name {
  min-height: var(--mp-component-control-height);
  text-align: start;
}

.menu-row__name:focus-visible {
  border-radius: var(--mp-radius-4);
  outline: 2px solid var(--focus-ring);
}
</style>
