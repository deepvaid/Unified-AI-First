<script setup lang="ts">
// Reply templates — live /service/:accountId/settings/reply-templates (docs/current-app/specs/settings-reply-templates.md).
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import MpSectionHeader from '@/components/MpSectionHeader.vue'
import CurPage from '../../../../kit/CurPage.vue'
import CurTable from '../../../../kit/CurTable.vue'
import { cur } from '../../../../paths'
import { templateRows, TAG_GROUPS, type TemplateRow } from './data'

const route = useRoute()
const accountId = String(route.params.accountId)

const rows = ref<TemplateRow[]>([...templateRows])
const open = ref(false)
const name = ref('')
const message = ref('')
const valid = computed(() => name.value.trim() !== '' && message.value.replace(/<[^>]*>/g, '').trim() !== '')

const headers = [
  { title: 'Name', key: 'name', sortable: false },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const },
]

function remove(row: TemplateRow) {
  rows.value = rows.value.filter((r) => r.id !== row.id)
}
function save() {
  open.value = false
  name.value = ''
  message.value = ''
}
</script>

<template>
  <CurPage
    title="Reply templates"
    :breadcrumb="[{ title: 'Settings', to: cur(`/accounts/${accountId}/settings`) }, { title: 'Reply Template' }]"
  >
    <template #actions>
      <v-btn color="primary" variant="flat" @click="open = true">New Reply Template</v-btn>
    </template>

    <CurTable :headers="headers" :items="rows" title="All reply templates" empty-text="No records found">
      <template #item.actions="{ item }">
        <div class="d-flex justify-end">
          <MpRowActionsMenu ariaLabel="Reply template actions" :itemLabel="item.name">
            <MpMenuItem title="Edit" icon="pencil" @click="open = true" />
            <v-divider class="my-1" />
            <MpMenuItem title="Delete" icon="trash-2" danger @click="remove(item)" />
          </MpRowActionsMenu>
        </div>
      </template>
    </CurTable>

    <MpDrawerWrapper v-model="open" title="New Reply Template" size="md">
      <div class="text-body-2 text-medium-emphasis">Provide the following details to create a new reply template.</div>
      <v-text-field v-model="name" label="Template Name" />
      <MpRichTextArea v-model="message" label="Response Message" required :tagGroups="TAG_GROUPS" />
      <MpSectionHeader title="Attachments" :headingLevel="3" />
      <div><v-btn variant="outlined">Attach File</v-btn></div>
      <template #footer>
        <v-btn variant="outlined" @click="open = false">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!valid" @click="save">Save</v-btn>
      </template>
    </MpDrawerWrapper>
  </CurPage>
</template>
