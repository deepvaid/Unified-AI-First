<script setup lang="ts">
// Layers: the open page's sections in order, each opening to its blocks, as live lists them, with
// Add Section on top. A row's menu hides it, moves it or removes it.
import { ref, watch } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { blockHasRoom, getBlockDef, getSectionDef, type ThemeBlock, type ThemeBlockDef, type ThemeSection } from '@/stores/themeBuilderData'

const props = defineProps<{
  sections: ThemeSection[]
  selectedSection: string | null
  selectedBlock: string | null
  blocksOf: (section: ThemeSection) => ThemeBlockDef[]
}>()
defineEmits<{
  add: []
  select: [sectionId: string]
  selectBlock: [sectionId: string, blockId: string]
  hide: [section: ThemeSection]
  move: [sectionId: string, offset: -1 | 1]
  remove: [section: ThemeSection]
  addBlock: [section: ThemeSection, kind: string]
  moveBlock: [section: ThemeSection, blockId: string, offset: -1 | 1]
  removeBlock: [section: ThemeSection, block: ThemeBlock]
}>()

const open = ref(new Set<string>())
function toggle(id: string) {
  const next = new Set(open.value)
  if (!next.delete(id)) next.add(id)
  open.value = next
}
// A block chosen on the canvas shows in the list.
watch(() => props.selectedBlock, (id) => {
  if (id && props.selectedSection) open.value = new Set([...open.value, props.selectedSection])
})

function blockLabel(block: ThemeBlock): string {
  const s = block.settings
  const words = String(s.title || s.text || s.body || s.label || s.name || '').trim()
  return words || (getBlockDef(block.kind)?.title ?? block.kind)
}
const holdsBlocks = (section: ThemeSection) => props.blocksOf(section).length > 0 || !!section.blocks?.length
</script>

<template>
  <div class="layers">
    <v-btn variant="outlined" prepend-icon="plus" block @click="$emit('add')">Add Section</v-btn>
    <ul class="layers__list" aria-label="Sections">
      <li v-for="(section, i) in sections" :key="section.id">
        <div class="layers__row" :class="{ 'layers__row--on': section.id === selectedSection && !selectedBlock, 'layers__row--off': section.hidden }">
          <v-btn
            v-if="holdsBlocks(section)"
            :icon="open.has(section.id) ? 'chevron-down' : 'chevron-right'"
            variant="text"
            size="x-small"
            :aria-label="`${open.has(section.id) ? 'Close' : 'Open'} ${section.label}`"
            :aria-expanded="open.has(section.id)"
            @click="toggle(section.id)"
          />
          <span v-else class="layers__gap" />
          <button type="button" class="layers__name" :aria-current="section.id === selectedSection ? 'true' : undefined" @click="$emit('select', section.id)">
            <v-icon size="16" aria-hidden="true">{{ getSectionDef(section.kind)?.icon ?? 'square' }}</v-icon>
            <span class="text-truncate">{{ section.label }}</span>
            <v-icon v-if="section.hidden" size="14" aria-label="Hidden">eye-off</v-icon>
          </button>
          <MpRowActionsMenu ariaLabel="Section actions" :itemLabel="section.label">
            <MpMenuItem :title="section.hidden ? 'Show' : 'Hide'" :icon="section.hidden ? 'eye' : 'eye-off'" @click="$emit('hide', section)" />
            <MpMenuItem title="Move up" icon="arrow-up" :disabled="i === 0" @click="$emit('move', section.id, -1)" />
            <MpMenuItem title="Move down" icon="arrow-down" :disabled="i === sections.length - 1" @click="$emit('move', section.id, 1)" />
            <v-divider class="my-1" />
            <MpMenuItem title="Remove" icon="trash-2" danger @click="$emit('remove', section)" />
          </MpRowActionsMenu>
        </div>
        <ul v-if="open.has(section.id)" class="layers__blocks" :aria-label="`Blocks in ${section.label}`">
          <li v-for="(block, b) in section.blocks ?? []" :key="block.id" class="layers__row" :class="{ 'layers__row--on': block.id === selectedBlock }">
            <button type="button" class="layers__name" :aria-current="block.id === selectedBlock ? 'true' : undefined" @click="$emit('selectBlock', section.id, block.id)">
              <v-icon size="14" aria-hidden="true">{{ getBlockDef(block.kind)?.icon ?? 'square' }}</v-icon>
              <span class="text-truncate">{{ blockLabel(block) }}</span>
            </button>
            <MpRowActionsMenu ariaLabel="Block actions" :itemLabel="blockLabel(block)">
              <MpMenuItem title="Move up" icon="arrow-up" :disabled="b === 0" @click="$emit('moveBlock', section, block.id, -1)" />
              <MpMenuItem title="Move down" icon="arrow-down" :disabled="b === (section.blocks?.length ?? 0) - 1" @click="$emit('moveBlock', section, block.id, 1)" />
              <v-divider class="my-1" />
              <MpMenuItem title="Remove" icon="trash-2" danger @click="$emit('removeBlock', section, block)" />
            </MpRowActionsMenu>
          </li>
          <li v-if="blocksOf(section).length">
            <v-menu location="bottom start">
              <template #activator="{ props: activator }">
                <v-btn v-bind="activator" variant="text" size="small" prepend-icon="plus" aria-haspopup="menu">Add block</v-btn>
              </template>
              <v-list density="compact" role="menu">
                <MpMenuItem v-for="def in blocksOf(section)" :key="def.kind" :title="def.title" :icon="def.icon" :disabled="!blockHasRoom(section, def.kind)" @click="$emit('addBlock', section, def.kind)" />
              </v-list>
            </v-menu>
          </li>
        </ul>
      </li>
    </ul>
    <p v-if="!sections.length" class="text-body-2 text-medium-emphasis text-center">No sections on this page yet.</p>
  </div>
</template>

<style scoped>
.layers {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.layers__list,
.layers__blocks {
  margin: 0;
  padding: 0;
  list-style: none;
}

.layers__blocks {
  margin-inline-start: var(--mp-space-20);
  padding-inline-start: var(--mp-space-8);
  border-inline-start: 1px solid var(--border-subtle);
}

.layers__row {
  display: flex;
  align-items: center;
  gap: var(--mp-space-4);
  border-radius: var(--mp-component-nav-itemRadius);
}

.layers__row:hover {
  background: var(--surface-secondary);
}

.layers__row--on,
.layers__row--on:hover {
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.layers__row--off .layers__name {
  color: var(--on-surface-muted);
}

.layers__gap {
  flex: none;
  width: var(--mp-space-20);
}

.layers__name {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--mp-space-8);
  min-width: 0;
  min-height: var(--mp-component-control-height);
  font-size: var(--mp-fontSize-13);
  font-weight: var(--mp-fontWeight-medium);
  text-align: start;
}

.layers__name:focus-visible {
  border-radius: var(--mp-component-nav-itemRadius);
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}
</style>
