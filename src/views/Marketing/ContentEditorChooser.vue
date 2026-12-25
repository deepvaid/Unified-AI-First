<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useContentStore, type ContentEditorType, type ContentItem } from '@/stores/useContent'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { useToast } from '@/composables/useToast'
import { formatAgo } from '@/composables/useRelativeTime'
import { hasResults } from '@/marketing/campaignRules'
import { formatCurrency } from '@/utils/formatCurrency'
import EmailThumb from '@/components/marketing/EmailThumb.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpPageHeader from '@/components/MpPageHeader.vue'
import MpOptionCard from '@/components/MpOptionCard.vue'
import MpWidgetCard from '@/components/MpWidgetCard.vue'

/**
 * Select Builder. Rebuilt from UAT `/contents/select` (4 options, creates
 * *content*) and `/content_templates/select_editor` (2 options, creates a
 * *template*). See docs/rebuild/email-content/.
 *
 * The source ships these as two near-identical pages whose titles differ by one
 * word, with no description on any card — `Pull from URL` in particular is left
 * completely unexplained. One component serves both, and every option says what
 * it does.
 */
const route = useRoute()
const router = useRouter()
const store = useContentStore()
const campaigns = useCampaignsStore()
const toast = useToast()

const accountId = computed(() => String(route.params.accountId))
/** Route meta decides which of the two choosers this is. */
const mode = computed<'content' | 'template'>(() => (route.meta.chooserMode === 'template' ? 'template' : 'content'))
const galleryPath = computed(() => `/accounts/${accountId.value}/contents/template`)

interface EditorChoice {
  type: ContentEditorType
  icon: string
  description: string
}

const ALL_CHOICES: EditorChoice[] = [
  {
    type: 'Drag & Drop',
    icon: 'layout-dashboard',
    description: 'Build the email visually from blocks. The best choice if you are not writing code.',
  },
  {
    type: 'WYSIWYG',
    icon: 'type',
    description: 'Write and format in a rich-text editor, like a word processor.',
  },
  {
    type: 'HTML Code Editor',
    icon: 'code',
    description: 'Paste or hand-write the HTML yourself, with full control over the markup.',
  },
  {
    type: 'Pull from URL',
    icon: 'link',
    description: 'Point at a live web page and import its markup as the email body.',
  },
]

// Templates can only be authored in the two visual builders.
const choices = computed(() => (mode.value === 'template' ? ALL_CHOICES.slice(0, 2) : ALL_CHOICES))

function choose(choice: EditorChoice) {
  if (mode.value === 'template' && choice.type === 'Drag & Drop') {
    // The Drag & Drop template path inserts a layout step before its editor.
    router.push({ name: 'TemplateLayouts', params: { accountId: accountId.value } })
    return
  }
  const name = mode.value === 'template' ? 'Untitled template' : 'Untitled content'
  const item = store.createContent(name, choice.type)
  toast.success(`New ${mode.value} started in ${choice.type}`)
  router.push(editorOf(item))
}

// Under the builders: what someone who came here may want instead of a blank email. A template starts
// from its layout, so the template chooser has none of this.
const editorOf = (item: ContentItem) => ({ name: 'EmailContentEditor', params: { accountId: accountId.value, id: String(item.id) } })
const latest = computed(() => (mode.value === 'content' ? [...store.activeItems].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3) : []))

/** The emails behind the campaigns that earned the most, each with its best campaign. */
const best = computed(() => {
  if (mode.value !== 'content') return []
  const rows = new Map<number, { item: ContentItem; revenue: number }>()
  for (const campaign of campaigns.campaigns.filter((c) => hasResults(c) && c.metrics.revenue > 0).sort((a, b) => b.metrics.revenue - a.metrics.revenue)) {
    // An A/B test's revenue belongs to no one of its emails.
    const [item, ...others] = store.emailsOf(campaign)
    if (item && !others.length && !item.archived && !rows.has(item.id)) rows.set(item.id, { item, revenue: campaign.metrics.revenue })
  }
  return [...rows.values()].slice(0, 3)
})

function duplicate(item: ContentItem) {
  const copy = store.cloneContent(item.id)
  if (!copy) return
  toast.success(`"${copy.name}" created`)
  router.push(editorOf(copy))
}
</script>

<template>
  <div class="d-flex flex-column ga-6 cec-page">
    <MpPageHeader
      :title="mode === 'template' ? 'Create an email template' : 'Create email content'"
      :subtitle="mode === 'template'
        ? 'A template is a reusable starting point. Choose how you want to build it.'
        : 'Choose how you want to build this email body.'"
      :back-to="galleryPath"
      emphasis="prominent"
    />

    <div class="cec-grid">
      <MpOptionCard
        v-for="choice in choices"
        :key="choice.type"
        :title="choice.type"
        :description="choice.description"
        :icon="choice.icon"
        @click="choose(choice)"
      />
    </div>

    <div v-if="latest.length || best.length" class="cec-instead">
      <MpWidgetCard v-if="latest.length" title="Carry on with an email">
        <MpListRow v-for="item in latest" :key="item.id" variant="divided" :to="editorOf(item)" :title="item.name" :subtitle="`Edited ${formatAgo(item.updatedAt)}`">
          <template #lead><EmailThumb size="sm" :blocks="item.blocks" /></template>
        </MpListRow>
      </MpWidgetCard>
      <MpWidgetCard v-if="best.length" title="Start from one that sold">
        <MpListRow
          v-for="{ item, revenue } in best"
          :key="item.id"
          variant="divided"
          :to="{ name: 'EmailContentPreview', params: { accountId, id: String(item.id) } }"
          :title="item.name"
          :subtitle="`${formatCurrency(revenue)} from one campaign`"
        >
          <template #lead><EmailThumb size="sm" :blocks="item.blocks" /></template>
          <template #actions>
            <v-btn variant="outlined" size="small" prepend-icon="copy" class="text-none" :aria-label="`Duplicate ${item.name}`" @click="duplicate(item)">Duplicate</v-btn>
          </template>
        </MpListRow>
      </MpWidgetCard>
    </div>
  </div>
</template>

<style scoped lang="scss">
.cec-page {
  max-width: var(--mp-layout-contentMaxWidth);
}

.cec-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--mp-space-20);
}

.cec-instead {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--mp-space-20);
}

@media (max-width: $mp-layout-breakpointCompact) {
  .cec-instead {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
