<script setup lang="ts">
// The receipt template editor, opened in place by Create template (receipt-templates.md › Create
// template). Live's top bar (back, name, Paper width, AU / CA, Gift receipt, Unsaved, Preview, Save,
// Save & close) is the page header here; under it one card of three columns: the sections on the
// receipt and the ones to add, the paper with the sample sale, and the panel for the template or the
// chosen section. Moving and hiding sections, paper width, spacing and the Store switches show on the
// paper; nothing is stored. Back and Save & close return to the template list.
import { computed, ref } from 'vue'
import MpFormField from '@/components/MpFormField.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import ReceiptPaper from './ReceiptPaper.vue'
import { ADDABLE, BLANK, PAPER_WIDTHS, SECTION_META, type PaperWidth, type SectionKey } from './data'

const emit = defineEmits<{ close: [] }>()

const WIDTHS: string[] = [...PAPER_WIDTHS]
const COUNTRIES = [
  { value: 'AU', label: 'AU' },
  { value: 'CA', label: 'CA' },
]
const SPACINGS = [
  { value: 'Standard', label: 'Standard' },
  { value: 'Compact', label: 'Compact' },
]
const MAX_SECTIONS = 40

const width = ref<string>(PAPER_WIDTHS[0])
const country = ref<string | null>('AU')
const giftReceipt = ref(false)
const sections = ref<SectionKey[]>([...BLANK.sections])
const hidden = ref<SectionKey[]>([])
const selected = ref<SectionKey | null>(null)
const description = ref(BLANK.description)
const spacing = ref<string | null>('Standard')
const storeAddress = ref(true)
const storePhone = ref(false)

const printed = computed(() => sections.value.filter((key) => !hidden.value.includes(key)))

function move(index: number, by: -1 | 1) {
  const next = [...sections.value]
  const [key] = next.splice(index, 1)
  next.splice(index + by, 0, key!)
  sections.value = next
}
function toggleHidden(key: SectionKey) {
  hidden.value = hidden.value.includes(key) ? hidden.value.filter((k) => k !== key) : [...hidden.value, key]
}
function resetToBlank() {
  sections.value = [...BLANK.sections]
  hidden.value = []
  selected.value = null
  description.value = BLANK.description
  spacing.value = 'Standard'
  storeAddress.value = true
  storePhone.value = false
}
</script>

<template>
  <CurPage :title="BLANK.name" breadcrumb="Retail · Receipt Templates">
    <template #lead>
      <v-btn icon="chevron-left" variant="text" aria-label="Back to receipt templates" class="cur-editor__back" @click="emit('close')" />
    </template>
    <template #actions>
      <!-- The labelled select's box and the rest of the row share one 40px line: the row sits on its
           bottom edge, the label above. -->
      <div class="d-flex align-end flex-wrap ga-2">
        <v-select v-model="width" :items="WIDTHS" label="Paper width" class="cur-editor__width" />
        <div class="d-flex align-center flex-wrap ga-2 cur-editor__controls">
          <MpSegmentedControl v-model="country" :items="COUNTRIES" ariaLabel="Receipt country" />
          <v-switch v-model="giftReceipt" label="Gift receipt" class="flex-grow-0" />
          <MpStatusChip status="Unsaved" size="sm" />
          <v-btn variant="outlined" prepend-icon="eye">Preview</v-btn>
          <v-btn variant="outlined">Save</v-btn>
          <v-btn color="primary" variant="flat" @click="emit('close')">Save &amp; close</v-btn>
        </div>
      </div>
    </template>

    <v-card flat border rounded="lg" class="cur-editor">
      <aside class="cur-editor__side cur-editor__sections">
        <div class="d-flex align-center justify-space-between">
          <h2 class="mp-meta-label">On the receipt</h2>
          <span class="text-caption text-medium-emphasis">{{ sections.length }}/{{ MAX_SECTIONS }}</span>
        </div>
        <p class="text-caption text-medium-emphasis">Select a section to edit. Drag to reorder.</p>
        <div class="d-flex flex-column ga-2">
          <MpListRow
            v-for="(key, index) in sections"
            :key="key"
            :title="SECTION_META[key].title"
            variant="boxed"
            clickable
            :class="{ 'cur-editor__row--selected': selected === key }"
            @click="selected = key"
          >
            <template #lead><v-icon :icon="SECTION_META[key].icon" size="small" /></template>
            <template #actions>
              <v-btn icon="chevron-up" variant="text" size="small" :disabled="index === 0" :aria-label="`Move ${SECTION_META[key].title} up`" @click.stop="move(index, -1)" />
              <v-btn
                icon="chevron-down"
                variant="text"
                size="small"
                :disabled="index === sections.length - 1"
                :aria-label="`Move ${SECTION_META[key].title} down`"
                @click.stop="move(index, 1)"
              />
              <v-btn
                :icon="hidden.includes(key) ? 'eye-off' : 'eye'"
                variant="text"
                size="small"
                :aria-label="`${hidden.includes(key) ? 'Show' : 'Hide'} ${SECTION_META[key].title}`"
                @click.stop="toggleHidden(key)"
              />
            </template>
          </MpListRow>
        </div>

        <h2 class="mp-meta-label mt-4">Add a section</h2>
        <!-- Live's add cards were not pressed: each keeps its look and adds nothing. -->
        <div class="d-flex flex-column ga-2">
          <MpListRow v-for="item in ADDABLE" :key="item.title" :title="item.title" :subtitle="item.subtitle" variant="boxed" clickable>
            <template #lead><v-icon icon="plus" size="small" /></template>
          </MpListRow>
        </div>
      </aside>

      <section class="cur-editor__canvas" aria-label="Receipt preview">
        <div class="d-flex justify-space-between text-caption text-medium-emphasis align-self-stretch">
          <span>Sample sale data</span>
          <span>{{ width }} · Auto receipt length</span>
        </div>
        <ReceiptPaper
          :sections="printed"
          :width="width as PaperWidth"
          :selected="selected"
          :store-address="storeAddress"
          :store-phone="storePhone"
          :compact="spacing === 'Compact'"
        />
        <p class="text-caption text-medium-emphasis text-center">Prices, tax and payment values come from the sale and cannot be edited here.</p>
        <p class="text-caption text-medium-emphasis text-center">Drag receipt text to move it anywhere within the paper. Use Move up or Move down to reorder sections.</p>
      </section>

      <aside class="cur-editor__side cur-editor__panel">
        <template v-if="!selected">
          <div>
            <h2 class="mp-meta-label">Template</h2>
            <p class="text-caption text-medium-emphasis">Select a section on the receipt to change it.</p>
          </div>
          <v-textarea v-model="description" label="Description" rows="3" />
          <MpFormField label="Spacing" hint="Compact reduces the gaps between sections to save paper.">
            <MpSegmentedControl v-model="spacing" :items="SPACINGS" ariaLabel="Spacing" />
          </MpFormField>
          <div>
            <v-btn variant="text" color="error" @click="resetToBlank">Reset to Blank</v-btn>
          </div>
        </template>

        <template v-else>
          <div>
            <h2 class="mp-meta-label">{{ SECTION_META[selected].title }}</h2>
            <p v-if="selected === 'store'" class="text-caption text-medium-emphasis">Name, address and tax number</p>
          </div>
          <template v-if="selected === 'store'">
            <v-switch v-model="storeAddress" label="Store address" />
            <v-switch v-model="storePhone" label="Store phone" />
            <p class="text-body-2 text-medium-emphasis">
              Name, address and tax number come from the sale’s mapped location. Missing addresses are left out.
            </p>
          </template>
          <div>
            <v-btn variant="text" prepend-icon="arrow-left" @click="selected = null">Template settings</v-btn>
          </div>
        </template>
      </aside>
    </v-card>
  </CurPage>
</template>

<style scoped>
/* Live's three columns: the sections, the paper on a grey bed, the panel. */
.cur-editor {
  display: grid;
  /* The sections column is wider than a rail so a row's name fits beside its three buttons. */
  grid-template-columns: calc(var(--mp-layout-sectionRailWidth) + var(--mp-space-48)) minmax(0, 1fr) var(--mp-layout-sectionRailWidth);
}

.cur-editor__side {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
  padding: var(--mp-component-card-paddingCompact);
}

/* A Vuetify input grows along a flex column; here each keeps its own height. */
.cur-editor__panel > * {
  flex: none;
}

.cur-editor__sections {
  border-inline-end: 1px solid var(--border-subtle);
}

.cur-editor__panel {
  border-inline-start: 1px solid var(--border-subtle);
}

.cur-editor__canvas {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--mp-space-16);
  padding: var(--mp-component-card-padding);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

/* The chosen section's row, as live tints it. */
.cur-editor__row--selected {
  border-color: var(--accent-default);
  background: var(--accent-container);
  color: var(--accent-on-container);
}

.cur-editor__width {
  flex: 0 0 auto;
  width: calc(var(--mp-space-80) * 2);
}

.cur-editor__controls {
  min-height: var(--mp-component-control-height);
}

/* Beside the title rather than the breadcrumb line above it, as live's back arrow sits. */
.cur-editor__back {
  margin-top: var(--mp-space-16);
}
</style>
