<script setup lang="ts">
// New Transactional Campaign — live /accounts/:accountId/transactional_campaigns/new
// (docs/current-app/specs/transactional-new.md). A single form; SAVE goes back to the list.
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'
import CampaignForm, { type CampaignValues } from './CampaignForm.vue'

const route = useRoute()
const listPath = cur(`/accounts/${String(route.params.accountId)}/transactional_campaigns`)
const crumbs = [{ title: 'Campaign', to: listPath }, { title: 'New Transactional Campaign' }]

const values = ref<CampaignValues>({
  name: '', subject: '', preheader: '', fromName: '', fromEmail: '', replyTo: '',
  language: 'English', content: null, previewLink: false, tag: null, address: '',
})
</script>

<template>
  <CurPage title="New Transactional Campaign" subtitle="Enter the details of your campaign." :breadcrumb="crumbs">
    <CampaignForm v-model="values" :list-path="listPath" />
  </CurPage>
</template>
