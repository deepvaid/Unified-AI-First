<script setup lang="ts">
// New Dynamic Content — live /accounts/:accountId/dynamic_contents/new (docs/current-app/specs/dynamic-content.md),
// first screen: Name, the original content with its feed and editor, Rule 1, Add New Rule, Cancel, Save.
// Save and Cancel go back to the list; nothing is stored.
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpFormSection from '@/components/MpFormSection.vue'
import MpRichTextArea from '@/components/MpRichTextArea.vue'
import CurPage from '../../../../kit/CurPage.vue'
import { cur } from '../../../../paths'

const route = useRoute()
const router = useRouter()
const accountId = String(route.params.accountId)
const listPath = cur(`/accounts/${accountId}/dynamic_contents`)
const crumbs = [{ title: 'Dynamic Content', to: listPath }, { title: 'New Dynamic Content' }]

const name = ref('')
const original = ref('')
const feed = ref<string | null>(null)
const rules = ref([{ id: 1, segment: null as string | null, feed: null as string | null, body: '' }])
const FEEDS: string[] = ['Spring products', 'Weekly offers', 'New arrivals']
const SEGMENTS: string[] = ['All subscribers', 'VIP customers', 'Lapsed buyers']

const TAG_GROUPS = [
  { title: 'Campaign Tags', tags: [{ key: 'CAMPAIGN_NAME', label: 'Campaign name' }] },
  { title: 'Contact Tags', tags: [{ key: 'FIRST_NAME', label: 'First name' }, { key: 'LAST_NAME', label: 'Last name' }] },
  { title: 'Other Tags', tags: [{ key: 'CURRENT_DATE', label: 'Current date' }] },
  { title: 'Dynamic Areas', tags: [{ key: 'DYNAMIC_AREA', label: 'Dynamic area' }] },
  { title: 'Table Tags', tags: [{ key: 'TABLE_ROW', label: 'Table row' }] },
  { title: 'Coupon Tags', tags: [{ key: 'COUPON_CODE', label: 'Coupon code' }] },
  { title: 'Product Feed Templates Tags', tags: [{ key: 'PRODUCT_NAME', label: 'Product name' }] },
]

function addRule() {
  rules.value.push({ id: rules.value.length + 1, segment: null, feed: null, body: '' })
}
function back() {
  router.push(listPath)
}
</script>

<template>
  <CurPage title="New Dynamic Content" :breadcrumb="crumbs">
    <div class="d-flex flex-column ga-6">
      <v-text-field v-model="name" label="Name *" hint="Must only contain lowercase alphabets, numbers or underscores." persistent-hint />

      <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <MpFormSection title="Original Content Preview" description="This content will be displayed to the contacts who do not fall into any of the below segment groups (under rules)." />
        <MpFormGrid :cols="2">
          <v-select v-model="feed" :items="FEEDS" label="Content Feed" />
        </MpFormGrid>
        <MpRichTextArea v-model="original" ariaLabel="Original content" :tagGroups="TAG_GROUPS" :rows="8" />
        <div><v-btn variant="outlined">Preview</v-btn></div>
      </v-card>

      <v-card v-for="rule in rules" :key="rule.id" flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
        <MpFormSection :title="`Rule ${rule.id}`" />
        <MpFormGrid :cols="2">
          <v-select v-model="rule.segment" :items="SEGMENTS" label="Segment *" />
          <v-select v-model="rule.feed" :items="FEEDS" label="Content Feed" />
        </MpFormGrid>
        <MpRichTextArea v-model="rule.body" :ariaLabel="`Rule ${rule.id} content`" :tagGroups="TAG_GROUPS" :rows="8" />
        <div><v-btn variant="outlined">Preview</v-btn></div>
      </v-card>

      <div class="d-flex ga-3">
        <v-btn variant="outlined" @click="addRule">Add New Rule</v-btn>
        <v-spacer />
        <v-btn variant="outlined" @click="back">Cancel</v-btn>
        <v-btn color="primary" variant="flat" @click="back">Save</v-btn>
      </div>
    </div>
  </CurPage>
</template>
