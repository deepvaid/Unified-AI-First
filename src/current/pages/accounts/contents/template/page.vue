<script setup lang="ts">
// Select Template — live /accounts/:accountId/contents/template (docs/current-app/specs/email-content-templates.md).
// The older layout: breadcrumb, the onboarding card, title, Library and My Templates tabs. Library is the
// category cards over the template cards (shared with Landing Pages); My Templates is a table with a type
// select, New Template and Start from Scratch at the top right, a folder button at its edge, and Back below.
// New Template and Start from Scratch start an editor on live; here they do nothing.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import TemplateLibrary from '../../landing_pages/template/TemplateLibrary.vue'
import { GROUPS, MY_HEADERS, TEMPLATES, TYPE_OPTIONS } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/contents`)

const tab = ref(route.query.activeTab === 'mytemplate' ? 'mytemplate' : 'library')
const tabs = [
  { label: 'Library', key: 'library' },
  { label: 'My Templates', key: 'mytemplate' },
]
const type = ref('All')
const myTemplates: Record<string, string>[] = []
const foldersOpen = ref(false)
const alwaysOpen = ref(false)
</script>

<template>
  <CurPage title="Select Template" :breadcrumb="[{ title: 'My Email Contents', to: listPath }, { title: 'Templates' }]">
    <template v-if="tab === 'mytemplate'" #lead>
      <v-btn icon="folder" variant="tonal" aria-label="New Folder" @click="foldersOpen = true" />
    </template>
    <template #actions>
      <template v-if="tab === 'mytemplate'">
        <!-- A filter in the title row: no label, no message line, as live. -->
        <v-select v-model="type" :items="TYPE_OPTIONS" aria-label="Editor type" hide-details class="cur-type-select" />
        <v-btn color="primary" variant="flat">New Template</v-btn>
        <v-btn color="primary" variant="flat">Start from Scratch</v-btn>
      </template>
    </template>

    <MpProgressCard
      :done="7"
      :total="16"
      title="Onboarding: Create an email"
      caption="You're completing this task as part of Connect with Your Customers onboarding process"
      actionLabel="View all tasks"
      :to="cur(`/accounts/${accountId}/onboarding`)"
    />

    <MpFilterTabs v-model="tab" :tabs="tabs" ariaLabel="Templates" />

    <TemplateLibrary v-if="tab === 'library'" :groups="GROUPS" :templates="TEMPLATES" />
    <template v-else>
      <CurTable :headers="MY_HEADERS" :items="myTemplates" />
      <div>
        <v-btn variant="outlined" :to="listPath">Back</v-btn>
      </div>
    </template>

    <MpDrawerWrapper v-model="foldersOpen" title="Folders" size="sm">
      <v-switch v-model="alwaysOpen" label="Always Open" hide-details />
      <div>
        <v-btn variant="outlined" prepend-icon="plus">New Folder</v-btn>
      </div>
      <v-list density="compact" aria-label="Folders">
        <v-list-item prepend-icon="folder" title="My Content Templates" active rounded="lg" />
      </v-list>
    </MpDrawerWrapper>
  </CurPage>
</template>

<style scoped>
.cur-type-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
