<script setup lang="ts">
// A footer's details — live /accounts/:accountId/footers/:footerId, what Footer Management's name
// link opens (docs/current-app/specs/footer-edit.md, screenshots --detail and --inline). The
// footer's name under "My Footers", the device toggles, open in a new window and Exit; then the
// details card (name, editor type, its four preference pages) beside the preview. The details
// card's pencil turns it into its form on the same page; Cancel turns it back, Save too, keeping
// the change for this visit. The preview's pencil opens the editor; the device toggles size the
// preview. Open in a new window and the form's eye buttons were not used during capture: they keep
// their look and do nothing.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import MpSegmentedControl from '@/components/MpSegmentedControl.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import FooterContent from './FooterContent.vue'
import { EDITOR_CHIP, NOT_REQUIRED, PREFERENCE_PAGES, findFooter } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const footer = findFooter(String(route.params.footerId))
const listPath = cur(`/accounts/${accountId}/footers`)
const editPath = cur(`/accounts/${accountId}/footers/${footer.id}/edit`)

const device = ref<string | null>('desktop')
const DEVICES = [
  { value: 'desktop', icon: 'laptop', label: 'Desktop view' },
  { value: 'mobile', icon: 'smartphone', label: 'Mobile view' },
  { value: 'tablet', icon: 'tablet', label: 'Tablet view' },
]

const name = ref(footer.name)
const pages = ref<string[]>(PREFERENCE_PAGES.map((page) => page.value))
const editing = ref(false)
const draftName = ref('')
const draftPages = ref<string[]>([])

function edit() {
  draftName.value = name.value
  draftPages.value = [...pages.value]
  editing.value = true
}
function save() {
  name.value = draftName.value.trim() || name.value
  pages.value = [...draftPages.value]
  editing.value = false
}
</script>

<template>
  <CurPage :title="name" :eyebrow="`My Footers · ${name}`" :back-to="listPath">
    <template #actions>
      <MpSegmentedControl v-model="device" :items="DEVICES" ariaLabel="Preview device" />
      <v-btn icon="external-link" variant="outlined" size="small" aria-label="Open preview in a new window" />
      <v-btn color="primary" variant="flat" :to="listPath">Exit</v-btn>
    </template>

    <v-row>
      <v-col cols="12" md="4">
        <v-card flat border rounded="lg" class="mp-card-inset fd-card">
          <MpFormGrid v-if="editing">
            <v-text-field v-model="draftName" label="Name *" />
            <div v-for="(page, i) in PREFERENCE_PAGES" :key="page.key" class="mp-form-grid__trailing">
              <v-select v-model="draftPages[i]" :items="page.options" :label="page.selectLabel" />
              <v-btn
                icon="eye"
                variant="text"
                :disabled="draftPages[i] === NOT_REQUIRED"
                :aria-label="`Preview ${page.label}`"
              />
            </div>
            <div class="d-flex ga-3">
              <v-btn variant="outlined" @click="editing = false">Cancel</v-btn>
              <v-btn color="primary" variant="flat" @click="save">Save</v-btn>
            </div>
          </MpFormGrid>

          <template v-else>
            <MpSectionHeader :title="name">
              <template #actions>
                <v-btn icon="pencil" variant="text" aria-label="Edit footer details" @click="edit" />
              </template>
            </MpSectionHeader>
            <div class="d-flex flex-column ga-5">
              <div><MpStatusChip :status="EDITOR_CHIP[footer.editorType]" size="sm" variant="outlined" /></div>
              <dl class="mp-label-value fd-card__pages">
                <div v-for="(page, i) in PREFERENCE_PAGES" :key="page.key">
                  <dt>{{ page.label }}</dt>
                  <dd>{{ pages[i] }}</dd>
                </div>
              </dl>
            </div>
          </template>
        </v-card>
      </v-col>

      <v-col cols="12" md="8">
        <v-card flat border rounded="lg" class="mp-card-inset fd-card">
          <div class="d-flex justify-end">
            <v-btn icon="pencil" variant="text" aria-label="Edit footer content" :to="editPath" />
          </div>
          <v-sheet border rounded="lg" class="fd-preview" :class="`fd-preview--${device}`">
            <FooterContent />
          </v-sheet>
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>

<style scoped>
/* Both cards as tall as each other, as live's. */
.fd-card {
  height: 100%;
}

/* Live stacks each label over its value, one page to a line. */
.fd-card__pages {
  grid-template-columns: minmax(0, 1fr);
}

/* The preview as a screen: the footer at its top, the page's width on desktop, narrower on a
   tablet or phone. */
.fd-preview {
  width: 100%;
  min-height: calc(var(--mp-space-80) * 4);
  margin-inline: auto;
  padding: var(--mp-space-12) var(--mp-space-16);
}

.fd-preview--tablet {
  max-width: calc(var(--mp-space-80) * 6);
}

.fd-preview--mobile {
  max-width: var(--mp-layout-previewPanelWidth);
}
</style>
