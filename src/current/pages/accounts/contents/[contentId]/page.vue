<script setup lang="ts">
// An Email Content — live /accounts/:accountId/contents/:contentId, the page a row's name opens
// (docs/current-app/specs/email-content-editor.md, screenshot --content-page). The content's name
// under "My Email Contents", Edit and Send Campaign, the Preview and Statistics tabs, then Select
// User and Content Size & Score beside the Preview card. Statistics was not captured: its tab keeps
// its look and does nothing. Edit opens the content's editor (Drag & Drop: drag_and_drop_beta).
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import MpAlert from '@/components/MpAlert.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpStatusChip from '@/components/MpStatusChip.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import EmailPreview from './EmailPreview.vue'
import SelectUserCard from './SelectUserCard.vue'
import { EDITOR_SLUG, findContent } from './email'

const route = useRoute()
const accountId = String(route.params.accountId)
const contentId = String(route.params.contentId)
const a = (path: string) => cur(`/accounts/${accountId}${path}`)

const content = findContent(contentId)
const name = content?.name ?? 'Email Content'
const editPath = a(`/contents/${EDITOR_SLUG[content?.editorType ?? 'Drag & Drop']}/${contentId}`)
const crumbs = [{ title: 'My Email Contents', to: a('/contents') }, { title: name }]

const TABS = [
  { label: 'Preview', key: 'preview' },
  { label: 'Statistics', key: 'statistics' },
]
// Statistics was not captured, so choosing it leaves Preview on.
const tab = computed({ get: () => 'preview', set: () => {} })
</script>

<template>
  <CurPage :title="name" :breadcrumb="crumbs">
    <template #actions>
      <v-btn variant="outlined" :to="editPath">Edit</v-btn>
      <v-btn variant="outlined" :to="a(`/campaigns/content/${contentId}`)">Send Campaign</v-btn>
    </template>
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="TABS" ariaLabel="Content" />
    </template>

    <v-row>
      <v-col cols="12" md="3" class="d-flex flex-column ga-4">
        <SelectUserCard searchLabel="Search by Email/UID" />

        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <h2 class="mp-section-title">Content Size &amp; Score</h2>
          <dl class="mp-label-value mp-label-value--inline cp-score">
            <div><dt>Score:</dt><dd><MpStatusChip status="Excellent" size="sm" /></dd></div>
            <div><dt>Size:</dt><dd>3.12 KB</dd></div>
          </dl>
          <MpAlert tone="success" live="off">
            Your email content size is excellent! It is well within the optimal limit, ensuring fast delivery and
            a great user experience. Keep up the good work by maintaining concise and efficient content.
          </MpAlert>
        </v-card>
      </v-col>

      <v-col cols="12" md="9">
        <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
          <div class="d-flex align-center justify-space-between ga-2">
            <h2 class="mp-section-title">Preview</h2>
            <v-btn color="primary" variant="flat">Render Preview</v-btn>
          </div>
          <v-divider />
          <EmailPreview />
        </v-card>
      </v-col>
    </v-row>
  </CurPage>
</template>

<style scoped>
/* Label | value rows run the card's width, the value at the end. */
.cp-score {
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
}

.cp-score dd {
  text-align: end;
}
</style>
