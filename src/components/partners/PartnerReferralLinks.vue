<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import MpMenuItem from '@/components/MpMenuItem.vue'
import MpRowActionsMenu from '@/components/MpRowActionsMenu.vue'
import { useCopyText } from '@/composables/useCopyText'
import { useToast } from '@/composables/useToast'
import type { Campaign } from '@/partners/referrals'
import { campaignProblem, referralPath } from '@/partners/referrals'
import { keepFocusOnPage } from '@/utils/returnFocus'

// The link a partner shares: whoever fills in the form behind it counts as the partner's referral. A link of its own
// for each campaign shows which of them brings referrals.

const props = defineProps<{
  /** What the link carries: "quillmark-labs". */
  code: string
  campaigns: (Campaign & { referrals: number })[]
  /** What a customer who signs brings the partner, in a sentence. */
  earns?: string
}>()
const emit = defineEmits<{
  /** `created` comes with a link that was deleted a moment ago. */
  add: [name: string, created?: string]
  remove: [name: string]
}>()

const toast = useToast()
const copy = useCopyText()
const linkTo = (campaign = '') => `${window.location.origin}${referralPath(props.code, campaign)}`
const bare = computed(() => linkTo().replace(/^https?:\/\//, ''))

const naming = ref(false)
const name = ref('')
const tried = ref(false)
const field = ref<{ focus: () => void } | null>(null)
const problem = computed(() => (tried.value ? campaignProblem(name.value, props.campaigns) : ''))
async function start() {
  name.value = ''
  tried.value = false
  naming.value = true
  await nextTick()
  field.value?.focus()
}
function add() {
  tried.value = true
  if (problem.value) return
  emit('add', name.value.trim())
  naming.value = false
}
let deleted = ''
function remove({ name, created }: Campaign) {
  emit('remove', name)
  deleted = toast.success(`The ${name} link is deleted.`, { action: { label: 'Undo', onClick: () => emit('add', name, created) } })
  void keepFocusOnPage()
}
// Undo needs the page that keeps the links.
onBeforeUnmount(() => toast.dismiss(deleted))
const brought = (count: number) => (count ? `${count} ${count === 1 ? 'referral' : 'referrals'}` : 'Nobody yet')
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset links">
    <div class="links__main">
      <h2 class="mp-section-title">Your referral link</h2>
      <p class="links__muted">{{ ['Share it anywhere. Whoever fills in the form behind it counts as your referral.', earns].filter(Boolean).join(' ') }}</p>
      <div class="links__link">
        <span class="links__address">{{ bare }}</span>
        <v-btn variant="text" size="small" class="text-none" :href="linkTo()" target="_blank" append-icon="external-link">Open</v-btn>
        <v-btn variant="outlined" size="small" prepend-icon="copy" class="text-none" @click="copy(linkTo(), 'Link copied')">Copy</v-btn>
      </div>
    </div>
    <div class="links__campaigns">
      <div class="d-flex align-center justify-space-between gap-3">
        <h3 class="links__title">Links for campaigns</h3>
        <v-btn v-if="!naming" variant="text" color="primary" size="small" prepend-icon="plus" class="text-none" @click="start">New link</v-btn>
      </div>
      <form v-if="naming" class="links__new" @submit.prevent="add">
        <v-text-field ref="field" v-model="name" density="compact" aria-label="Name of the campaign" placeholder="spring-webinar" :error-messages="problem" @keydown.esc="naming = false" />
        <v-btn type="submit" color="primary" variant="flat" size="small" class="text-none">Create</v-btn>
      </form>
      <ul v-if="campaigns.length" class="links__list">
        <li v-for="campaign in campaigns" :key="campaign.name">
          <span class="links__campaign">
            <span class="links__name">{{ campaign.name }}</span>
            <span class="links__muted">{{ brought(campaign.referrals) }}</span>
          </span>
          <v-btn icon="copy" variant="text" size="small" :aria-label="`Copy the ${campaign.name} link`" @click="copy(linkTo(campaign.name), 'Link copied')" />
          <MpRowActionsMenu ariaLabel="Link actions" :itemLabel="campaign.name">
            <MpMenuItem title="Open the form" icon="external-link" :href="linkTo(campaign.name)" target="_blank" />
            <MpMenuItem title="Delete the link" icon="trash-2" danger @click="remove(campaign)" />
          </MpRowActionsMenu>
        </li>
      </ul>
      <p v-else-if="!naming" class="links__muted">Give a webinar or a newsletter its own link, and see how many referrals it brings.</p>
    </div>
  </v-card>
</template>

<style scoped lang="scss">
.links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--mp-space-24) var(--mp-space-40);
  font-size: var(--mp-fontSize-14);
}

.links__main,
.links__campaigns {
  display: flex;
  flex: 1 1 320px;
  flex-direction: column;
  gap: var(--mp-space-8);
  min-width: 0;
}

.links__title {
  font-size: var(--mp-fontSize-14);
  font-weight: var(--mp-fontWeight-medium);
}

.links__muted {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.links__link {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--mp-space-4);
  margin-top: var(--mp-space-4);
  padding: var(--mp-space-6) var(--mp-space-6) var(--mp-space-6) var(--mp-space-14);
  border-radius: var(--mp-component-input-radius);
  background: var(--surface-secondary);
  color: var(--on-surface);
}

.links__address {
  flex: 1 1 200px;
  min-width: 0;
  padding-block: var(--mp-space-4);
  overflow-wrap: anywhere;
}

.links__new {
  display: flex;
  align-items: flex-start;
  gap: var(--mp-space-8);
}

.links__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.links__list li {
  display: flex;
  align-items: center;
  gap: var(--mp-space-8);
}

.links__list li + li {
  border-top: 1px solid var(--border-subtle);
}

/* What it brought goes under a name it does not fit beside. */
.links__campaign {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--mp-space-8);
  min-width: 0;
  padding-block: var(--mp-space-4);
}

.links__name {
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
