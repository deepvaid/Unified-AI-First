<script setup lang="ts">
// The footer editor — live /accounts/:accountId/footers/:footerId/edit, what Footer Management's
// Edit Footer and the details page's preview pencil open (docs/current-app/specs/footer-edit.md,
// screenshots footer-edit, --rows and --settings). The footer's name under "Footer Management",
// Back and Save, the sentence on the tags a footer must carry, then the drag-and-drop builder.
// Nothing saves: Back returns to Footer Management and Save does nothing.
import { useRoute } from 'vue-router'
import CurPage from '../../../../../kit/CurPage.vue'
import { cur } from '../../../../../paths'
import { FOOTER_ADDRESS_TAG, FOOTER_UNSUBSCRIBE_TAGS } from '../../../contents/drag_and_drop_beta/[contentId]/data'
import { findFooter } from '../data'
import FooterBuilder from './FooterBuilder.vue'

const route = useRoute()
const accountId = String(route.params.accountId)
const footer = findFooter(String(route.params.footerId))
const [unsubscribeLink, unsubscribeUrl, oneClick] = FOOTER_UNSUBSCRIBE_TAGS
</script>

<template>
  <CurPage :title="footer.name" :eyebrow="`Footer Management · ${footer.name}`">
    <template #actions>
      <v-btn variant="outlined" :to="cur(`/accounts/${accountId}/footers`)">Back</v-btn>
      <v-btn color="primary" variant="flat">Save</v-btn>
    </template>

    <p class="text-body-2">
      The footer content must have an address tag <strong>{{ FOOTER_ADDRESS_TAG }}</strong> and an unsubscribe link tag
      <strong>{{ unsubscribeLink }}</strong> or <strong>{{ unsubscribeUrl }}</strong> or <strong>{{ oneClick }}</strong>
      to comply with anti-spam legislation.
    </p>

    <FooterBuilder />
  </CurPage>
</template>
