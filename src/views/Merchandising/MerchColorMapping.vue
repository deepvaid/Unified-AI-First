<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpEmptyState from '@/components/MpEmptyState.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormField from '@/components/MpFormField.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import SwatchHexField from '@/components/products/SwatchHexField.vue'
import { NEUTRAL_SWATCH } from '@/components/products/swatchGuess'
import { useDirtyLeaveGuard } from '@/composables/useDirtyLeaveGuard'
import { useToast } from '@/composables/useToast'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import MerchNotUsedNote from './MerchNotUsedNote.vue'
import { unmappedColors, withColor, withoutColor, type ColorGroup } from '@/merchandising/colorMapping'

// Settings › Primary setup › Color mapping in Findify: the colour names a store's products use,
// gathered into groups that the colour filter shows as one swatch each. Until the merchant saves
// a group, the store starts from the groups its colour names suggest (src/merchandising/colorMapping.ts).

interface Draft {
  id: string
  name: string
  kind: 'colour' | 'pattern'
  hex: string
  patternUrl: string
  colors: string[]
  isNew: boolean
}

const store = useMerchandisingStore()
const toast = useToast()

const groups = computed(() => store.colorGroupList)

function draftOf(group: ColorGroup): Draft {
  return {
    id: group.id, name: group.name, kind: group.patternUrl ? 'pattern' : 'colour',
    hex: group.hex, patternUrl: group.patternUrl ?? '', colors: [...group.colors], isNew: false,
  }
}

const draft = ref<Draft | null>(null)
const original = ref('')
const hexInvalid = ref(false)
const dirty = computed(() => !!draft.value && JSON.stringify(draft.value) !== original.value)

const { confirmLeave, discardAndLeave, leaveTitle, leaveMessage, leaveConfirmLabel } =
  useDirtyLeaveGuard(dirty, { title: 'Discard changes to this group?', message: 'Your changes are not saved. Leaving now discards them.' })

function open(next: Draft) {
  draft.value = next
  original.value = JSON.stringify(next)
}

// Opens on the first group, and on the first again when the store changes or a group goes.
watch(groups, (list) => {
  if (draft.value?.isNew) return
  const current = list.find((g) => g.id === draft.value?.id)
  if (current && !dirty.value) open(draftOf(current))
  else if (!current) {
    if (list[0]) open(draftOf(list[0]))
    else draft.value = null
  }
}, { immediate: true })

/* ── Switching group, with unsaved changes ─────────────────────── */
const pendingSwitch = ref<Draft | null>(null)

function choose(next: Draft) {
  if (dirty.value) pendingSwitch.value = next
  else open(next)
}

function discardAndSwitch() {
  if (pendingSwitch.value) open(pendingSwitch.value)
  pendingSwitch.value = null
}

function newGroup() {
  choose({ id: `cg-${Date.now()}`, name: '', kind: 'colour', hex: NEUTRAL_SWATCH, patternUrl: '', colors: [], isNew: true })
}

/* ── The chosen group's colours ────────────────────────────────── */
const others = computed(() => groups.value.filter((g) => g.id !== draft.value?.id))
const unmapped = computed(() =>
  draft.value ? unmappedColors(store.productColorList, [...others.value, { ...draft.value, channelId: '' }]) : [],
)
const unmappedCount = computed(() => unmappedColors(store.productColorList, groups.value).length)

const custom = ref('')
function add(color: string) {
  if (!draft.value || !color.trim()) return
  const id = draft.value.id
  draft.value.colors = withColor([{ id, channelId: '', name: '', hex: '', colors: draft.value.colors }], id, color)[0]!.colors
  custom.value = ''
}
function remove(color: string) {
  if (!draft.value) return
  const id = draft.value.id
  draft.value.colors = withoutColor([{ id, channelId: '', name: '', hex: '', colors: draft.value.colors }], id, color)[0]!.colors
}

const saveBlocked = computed(() => {
  if (!draft.value) return 'Choose a group'
  if (draft.value.name.trim() === '') return 'Name the group'
  if (draft.value.kind === 'colour' && hexInvalid.value) return 'Enter a hex colour'
  if (draft.value.kind === 'pattern' && draft.value.patternUrl.trim() === '') return 'Paste the pattern image URL'
  return ''
})

function save() {
  if (!draft.value || saveBlocked.value) return
  const d = draft.value
  store.saveColorGroup({
    id: d.id, name: d.name.trim(), hex: d.hex, colors: d.colors,
    ...(d.kind === 'pattern' ? { patternUrl: d.patternUrl.trim() } : {}),
  })
  const saved = { ...d, name: d.name.trim(), isNew: false }
  open(saved)
  toast.success(`Swatch “${saved.name}” saved`)
}

const confirmDelete = ref(false)
function doDelete() {
  if (!draft.value) return
  const name = draft.value.name || 'New group'
  if (!draft.value.isNew) store.deleteColorGroup(draft.value.id)
  draft.value = null
  const first = groups.value[0]
  if (first) open(draftOf(first))
  toast.info(`Group “${name}” deleted`)
}

const swatchStyle = (g: { hex: string; patternUrl?: string }) => ({
  '--cm-swatch': g.hex,
  '--cm-pattern': g.patternUrl ? `url("${g.patternUrl}")` : 'none',
})
</script>

<template>
  <div class="d-flex flex-column gap-5">
    <MpPageHeader
      title="Colour mapping"
      :subtitle="`Group the colour names products use on ${store.activeStore.domain}, so the colour filter shows one swatch for each group`"
    />

    <MerchNotUsedNote what="colour groups" />
    <MpAlert v-if="!store.ownData" tone="info" live="off">
      Groups set here are what the colour filter shows in both search results and smart collections.
    </MpAlert>

    <v-card
      v-if="groups.length === 0 && !draft && store.productColorList.length === 0"
      flat
      border
      rounded="lg"
      class="mp-card-inset"
    >
      <MpEmptyState
        icon="palette"
        title="No colours yet"
        description="Colour groups start from the colour names this store's products use. Add a colour option to a product, or create a group yourself."
        action-label="Create group"
        action-icon="plus"
        @action="newGroup"
      />
    </v-card>

    <template v-else>
      <!-- The groups, as the swatches the filter shows -->
      <v-card flat border rounded="lg" class="mp-card-inset">
        <h2 class="text-subtitle-1 font-weight-bold mb-1">Colour and pattern groups</h2>
        <p class="text-body-2 text-medium-emphasis mb-4">
          {{ groups.length }} {{ groups.length === 1 ? 'group' : 'groups' }} ·
          {{ unmappedCount }} {{ unmappedCount === 1 ? 'colour' : 'colours' }} in no group
        </p>
        <div class="cm-swatches" role="group" aria-label="Colour and pattern groups">
          <button
            v-for="g in groups"
            :key="g.id"
            type="button"
            class="cm-swatch"
            :class="{ 'cm-swatch--active': draft?.id === g.id }"
            :style="swatchStyle(g)"
            :aria-pressed="draft?.id === g.id"
            :aria-label="`${g.name}, ${g.colors.length} ${g.colors.length === 1 ? 'colour' : 'colours'}`"
            :title="g.name"
            @click="choose(draftOf(g))"
          />
          <v-btn
            icon="plus"
            variant="outlined"
            size="small"
            aria-label="Create group"
            :class="{ 'cm-swatch--active': draft?.isNew }"
            @click="newGroup"
          />
        </div>
      </v-card>

      <!-- The chosen group -->
      <v-card v-if="draft" flat border rounded="lg" class="mp-card-inset">
        <div class="d-flex align-center justify-space-between ga-3 mb-4">
          <h2 class="text-subtitle-1 font-weight-bold mb-0">{{ draft.isNew ? 'New group' : draft.name }}</h2>
          <MpSegmentedControl
            :model-value="draft.kind"
            :items="[{ value: 'colour', label: 'Colour' }, { value: 'pattern', label: 'Pattern' }]"
            ariaLabel="Swatch type"
            size="sm"
            @update:model-value="(v) => { if (draft && v) draft.kind = v as Draft['kind'] }"
          />
        </div>

        <MpFormGrid :cols="2">
          <v-text-field v-model="draft.name" label="Group name *" placeholder="e.g. Red" />
          <SwatchHexField
            v-if="draft.kind === 'colour'"
            :key="draft.id"
            v-model="draft.hex"
            label="Swatch"
            @update:invalid="hexInvalid = $event"
          />
          <v-text-field
            v-else
            v-model="draft.patternUrl"
            label="Pattern image URL *"
            placeholder="https://…/leopard.png"
          />

          <MpFormField label="Add colours to this group" hint="A colour already in another group moves here.">
            <template #default="{ labelId, descriptionId }">
              <div class="d-flex flex-column ga-3" :aria-labelledby="labelId" :aria-describedby="descriptionId">
                <div class="d-flex ga-2">
                  <!-- Inline add: `hide-details` keeps the field level with its button. -->
                  <v-text-field
                    v-model="custom"
                    placeholder="Colour name"
                    aria-label="Colour name to add"
                    hide-details
                    @keydown.enter="add(custom)"
                  />
                  <v-btn variant="tonal" class="text-none" prepend-icon="plus" :disabled="!custom.trim()" @click="add(custom)">
                    Add
                  </v-btn>
                </div>
                <div class="cm-list">
                  <MpListRow
                    v-for="color in unmapped"
                    :key="color"
                    :title="color"
                    variant="divided"
                    density="compact"
                  >
                    <template #trailing>
                      <v-btn icon="plus" variant="text" size="small" :aria-label="`Add ${color} to the group`" @click="add(color)" />
                    </template>
                  </MpListRow>
                  <p v-if="unmapped.length === 0" class="text-body-2 text-medium-emphasis mb-0 pa-3">
                    Every product colour is in a group.
                  </p>
                </div>
              </div>
            </template>
          </MpFormField>

          <MpFormField label="Colours in this group">
            <template #default="{ labelId }">
              <div class="cm-list" :aria-labelledby="labelId">
                <MpListRow
                  v-for="color in draft.colors"
                  :key="color"
                  :title="color"
                  variant="divided"
                  density="compact"
                >
                  <template #trailing>
                    <v-btn icon="x" variant="text" size="small" :aria-label="`Remove ${color} from the group`" @click="remove(color)" />
                  </template>
                </MpListRow>
                <p v-if="draft.colors.length === 0" class="text-body-2 text-medium-emphasis mb-0 pa-3">
                  No colours yet. Add them from the list.
                </p>
              </div>
            </template>
          </MpFormField>
        </MpFormGrid>

        <div class="d-flex align-center justify-end ga-3 mt-6">
          <span v-if="saveBlocked" class="text-caption text-medium-emphasis mr-auto">{{ saveBlocked }}</span>
          <v-btn variant="outlined" color="error" class="text-none" prepend-icon="trash-2" @click="confirmDelete = true">
            Delete group
          </v-btn>
          <v-btn color="primary" variant="flat" class="text-none" :disabled="!!saveBlocked || !dirty" @click="save">
            Save swatch
          </v-btn>
        </div>
      </v-card>
    </template>

    <MpConfirmDialog
      v-model="confirmDelete"
      title="Delete this group?"
      :message="`Its colours go back to the unmapped list. ${draft?.isNew ? '' : 'The products keep their colour names.'}`"
      confirm-label="Delete group"
      danger
      @confirm="doDelete"
    />
    <MpConfirmDialog
      :model-value="!!pendingSwitch"
      title="Discard changes to this group?"
      message="The group's unsaved changes will be lost."
      confirm-label="Discard"
      cancel-label="Keep editing"
      danger
      @update:model-value="(isOpen: boolean) => { if (!isOpen) pendingSwitch = null }"
      @confirm="discardAndSwitch"
    />
    <MpConfirmDialog
      v-model="confirmLeave"
      danger
      :title="leaveTitle"
      :message="leaveMessage"
      :confirm-label="leaveConfirmLabel"
      @confirm="discardAndLeave"
    />
  </div>
</template>

<style scoped>
.cm-swatches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-12);
}

/* A group as the filter draws it: a round swatch, or its pattern image. */
.cm-swatch {
  width: var(--mp-component-control-height);
  height: var(--mp-component-control-height);
  border-radius: var(--mp-radius-full);
  border: 1px solid var(--border-default);
  background-color: var(--cm-swatch);
  background-image: var(--cm-pattern);
  background-size: cover;
  cursor: pointer;
}

.cm-swatch:focus-visible,
.cm-swatch--active {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.cm-list {
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-input-radius);
  max-height: calc(var(--mp-space-80) * 4);
  overflow-y: auto;
}
</style>
