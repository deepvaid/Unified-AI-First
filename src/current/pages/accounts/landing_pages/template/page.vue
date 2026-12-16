<script setup lang="ts">
// Select Template — live /accounts/:accountId/landing_pages/template (docs/current-app/specs/landing-page-template.md).
// The older layout: breadcrumb, title, Library and My Templates tabs. Library is the category cards over the
// template cards; My Templates is a table with "Start from scratch" at the top right and Back below.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import TemplateLibrary from './TemplateLibrary.vue'
import { GROUPS, MY_HEADERS, TEMPLATES } from './data'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/landing_pages`)
const tab = ref('library')
const tabs = [
  { label: 'Library', key: 'library' },
  { label: 'My Templates', key: 'mytemplate' },
]
const myTemplates: Record<string, string>[] = []
</script>

<template>
  <CurPage title="Select Template" :breadcrumb="[{ title: 'My Landing Pages', to: listPath }, { title: 'Select Template' }]">
    <template #actions>
      <v-btn v-if="tab === 'mytemplate'" color="primary" variant="flat">Start from scratch</v-btn>
    </template>
    <template #tabs>
      <MpFilterTabs v-model="tab" :tabs="tabs" aria-label="Templates" />
    </template>

    <TemplateLibrary v-if="tab === 'library'" :groups="GROUPS" :templates="TEMPLATES" />
    <template v-else>
      <CurTable :headers="MY_HEADERS" :items="myTemplates" />
      <div>
        <v-btn variant="outlined" :to="listPath">Back</v-btn>
      </div>
    </template>
  </CurPage>
</template>
