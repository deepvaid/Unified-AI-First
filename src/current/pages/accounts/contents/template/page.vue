<script setup lang="ts">
// Select Template — live /accounts/:accountId/contents/template (docs/current-app/specs/email-content-templates.md).
// Breadcrumb, the onboarding card, title, Library and My Templates tabs. Library is the category cards over
// the template cards (shared with Landing Pages); My Templates is the target app's table card with its
// folders (the product owner's ask, 16 Dec 2026): New Template and Start from Scratch at the top right, the
// folder menu (kit/CurFolders.vue) and the type select in the card's toolbar, and Back below.
// New Template and Start from Scratch start an editor on live; here they do nothing.
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpFilterTabs from '@/components/MpFilterTabs.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpProgressCard from '@/components/MpProgressCard.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import CurFolders from '../../../../kit/CurFolders.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { useCurFolders } from '../../../../kit/folders'
import { cur } from '../../../../paths'
import TemplateLibrary from '../../landing_pages/template/TemplateLibrary.vue'
import { GROUPS, MY_HEADERS, TEMPLATES, TYPE_OPTIONS, myTemplateRows } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/contents`)

const tab = ref(route.query.activeTab === 'mytemplate' ? 'mytemplate' : 'library')
const tabs = [
  { label: 'Library', key: 'library' },
  { label: 'My Templates', key: 'mytemplate' },
]
const type = ref('All')
const byType = computed(() => myTemplateRows.filter((row) => type.value === 'All' || row.editorType === type.value))
const folders = useCurFolders('content_templates', () => byType.value)
</script>

<template>
  <CurPage title="Select Template" :breadcrumb="[{ title: 'My Email Contents', to: listPath }, { title: 'Templates' }]">
    <template #actions>
      <template v-if="tab === 'mytemplate'">
        <v-btn color="primary" variant="flat" prepend-icon="plus">New Template</v-btn>
        <v-btn variant="outlined">Start from Scratch</v-btn>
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
      <CurTable :headers="MY_HEADERS" :items="[...folders.visible.value]" title="My templates">
        <template #actions>
          <CurFolders :folders="folders" />
          <!-- Live's type filter: no label, no message line. -->
          <v-select v-model="type" :items="TYPE_OPTIONS" aria-label="Editor type" hide-details class="cur-type-select" />
        </template>
        <template #item.name="{ item }">
          <div>
            <div class="font-weight-medium">{{ item.name }}</div>
            <div class="text-caption text-medium-emphasis">{{ folders.folderName(item) }}</div>
          </div>
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-end">
            <MpRowActionsMenu ariaLabel="Template actions" :itemLabel="item.name">
              <MpMenuItem title="Move to folder" icon="folder-input" @click="folders.startMove(item)" />
            </MpRowActionsMenu>
          </div>
        </template>
      </CurTable>
      <div>
        <v-btn variant="outlined" :to="listPath">Back</v-btn>
      </div>
    </template>
  </CurPage>
</template>

<style scoped>
.cur-type-select {
  width: var(--mp-component-toolbar-searchMinWidth);
  flex: 0 0 auto;
}
</style>
