<script setup lang="ts">
// The drag-and-drop editor — live /accounts/:accountId/contents/drag_and_drop_beta/:contentId, what
// a content page's Edit opens (docs/current-app/specs/email-content-editor.md). The content's name
// under "My Email Contents › Templates" with its pencil, Back, Save (off until a change, so always
// off here) and Save and Close, then the Content, Footer, Preview, Advanced and Custom Row
// Categories tabs. Nothing saves: Back and Save and Close return to the content page. The pencil
// (rename) was not used during capture and does nothing.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import { findContent } from '../../[contentId]/email'
import AdvancedTab from './AdvancedTab.vue'
import ContentTab from './ContentTab.vue'
import CustomRowsTab from './CustomRowsTab.vue'
import FooterTab from './FooterTab.vue'
import PreviewTab from './PreviewTab.vue'
import { EDITOR_TABS } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const contentId = String(route.params.contentId)
const a = (path: string) => cur(`/accounts/${accountId}${path}`)

const name = findContent(contentId)?.name ?? 'Email Content'
const contentPath = a(`/contents/${contentId}`)
const crumbs = [
  { title: 'My Email Contents', to: a('/contents') },
  { title: 'Templates', to: a('/contents/template') },
  { title: name },
]

const tab = ref('content')
</script>

<template>
  <CurPage :title="name" :breadcrumb="crumbs">
    <template #title-append>
      <v-btn icon="pencil" size="small" variant="text" aria-label="Rename content" />
    </template>
    <template #actions>
      <v-btn variant="outlined" :to="contentPath">Back</v-btn>
      <v-btn variant="outlined" disabled>Save</v-btn>
      <v-btn color="primary" variant="flat" :to="contentPath">Save and Close</v-btn>
    </template>
    <template #tabs>
      <div data-tabs="page">
        <MpFilterTabs v-model="tab" :tabs="EDITOR_TABS" ariaLabel="Editor" />
      </div>
    </template>

    <ContentTab v-if="tab === 'content'" />
    <FooterTab v-else-if="tab === 'footer'" />
    <PreviewTab v-else-if="tab === 'preview'" />
    <AdvancedTab v-else-if="tab === 'advanced'" />
    <CustomRowsTab v-else />
  </CurPage>
</template>
