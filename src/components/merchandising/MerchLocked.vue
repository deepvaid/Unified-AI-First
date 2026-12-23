<script setup lang="ts">
// A Merchandising page (or a part of one) the store's package leaves out: what it is, the package
// that has it, and that nothing made before is lost.
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import MpEmptyState from '@/components/MpEmptyState.vue'
import PlgTalkToSalesDialog from '@/components/plg/PlgTalkToSalesDialog.vue'
import { useMerchPackage } from '@/composables/useMerchPackage'
import { setPageTitle } from '@/composables/usePageTitle'
import { MERCH_FEATURES, type MerchFeature } from '@/plg/merchandising'

const props = withDefaults(defineProps<{
  feature: MerchFeature
  /** What the store already has of it and is not running now ("3 synonyms"). */
  kept?: string
  /** The page's own name, when it is about more than the one feature. */
  title?: string
  /** 1 when it stands in for a whole page. */
  headingLevel?: number
}>(), { headingLevel: 2 })

const router = useRouter()
const heading = computed(() => props.title ?? MERCH_FEATURES[props.feature].label)
const { lockText, plansFor } = useMerchPackage()
const salesOpen = ref(false)
// In place of a page it names the document, as the page's header would have.
const nameDocument = () => { if (props.headingLevel === 1) setPageTitle(heading.value) }
onMounted(nameDocument)
watch(heading, nameDocument, { flush: 'post' })
const description = computed(() => [
  lockText(props.feature),
  ...(props.kept ? [`Kept for when you upgrade: ${props.kept}.`] : []),
].join(' '))
</script>

<template>
  <v-card flat border rounded="lg" class="merch-locked">
    <MpEmptyState
      icon="crown"
      :title="heading"
      :description="description"
      :heading-level="headingLevel"
      action-label="See packages"
      @action="router.push(plansFor(feature))"
    />
    <v-btn variant="text" class="text-none" @click="salesOpen = true">Talk to sales</v-btn>
    <PlgTalkToSalesDialog v-model="salesOpen" />
  </v-card>
</template>

<style scoped>
.merch-locked {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-bottom: var(--mp-component-card-paddingSpacious);
}
</style>
