<script setup lang="ts">
// Edit Transactional Campaign — live /accounts/:accountId/transactional_campaigns/:id/edit
// (docs/current-app/specs/transactional-edit.md). The New form, filled from the list's sample row.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import CampaignForm, { type CampaignValues } from '../../new/CampaignForm.vue'
import { transactionalRows } from '../../data'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/transactional_campaigns`)
const row = transactionalRows.find((r) => String(r.id) === String(route.params.campaignId)) ?? transactionalRows[0]!
// Live's trail says NEW even while editing.
const crumbs = [{ title: 'Campaign', to: listPath }, { title: `New Transactional Campaign "${row.name}"` }]

const event = row.name.replace(/^Email Campaign for /, '').replace(/ - .*$/, '')
const values = ref<CampaignValues>({
  name: row.name,
  subject: `Your ${event.replace(/ /g, '_')} email`,
  preheader: '',
  fromName: 'Default',
  fromEmail: 'store@example.com',
  replyTo: 'store@example.com',
  language: 'English',
  content: 'Email Content For Rma_email - Sales Channel 1',
  previewLink: true,
  tag: null,
  address: '100 Example Street, Springfield',
})
</script>

<template>
  <CurPage title="Edit Transactional Campaign" subtitle="Enter the details of your campaign." :breadcrumb="crumbs">
    <CampaignForm v-model="values" :list-path="listPath" />
  </CurPage>
</template>
