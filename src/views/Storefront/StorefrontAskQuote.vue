<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { fieldProblems } from '@/b2b/ownFields'
import type { QuoteLine } from '@/b2b/quotes'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpDialog from '@/components/MpDialog.vue'
import StorefrontOwnFields from './StorefrontOwnFields.vue'
import { STOREFRONT } from './storefrontContext'

// "Ask for a quote" on a business buyer's cart: what is in it, a note, and the fields the store asks for.
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ lines: QuoteLine[] }>()
const emit = defineEmits<{ asked: [] }>()
const router = useRouter()
const storefront = inject(STOREFRONT)!
const desk = useTradeDeskStore()
const buyer = storefront.trade.buyer
const fields = computed(() => desk.fieldsFor(storefront.channel.value.id, 'quote', true))
const note = ref('')
const own = ref<Record<string, string>>({})
const tried = ref(false)
watch(open, (now) => { if (now) { note.value = ''; own.value = {}; tried.value = false } })
const problems = computed(() => fieldProblems(fields.value, own.value))
const units = computed(() => props.lines.reduce((count, { qty }) => count + qty, 0))
async function ask() {
  tried.value = true
  if (Object.keys(problems.value).length || !buyer.value) return
  const quote = desk.askQuote(buyer.value, { lines: props.lines, note: note.value, own: own.value })
  open.value = false
  if (!quote) return
  emit('asked')
  storefront.announce(`${quote.number} is with ${storefront.chrome.value.wordmark}.`)
  await router.push(storefront.link(`/account/quotes/${quote.number}`))
}
</script>

<template>
  <MpDialog v-model="open" size="sm" title="Ask for a quote" :subtitle="`${units} ${units === 1 ? 'item' : 'items'} for ${buyer?.company.name ?? ''}. We answer with a price and how long it stands.`">
    <form id="sf-ask" class="d-flex flex-column ga-4" novalidate @submit.prevent="ask">
      <div class="sf-field"><label for="sf-ask-note">What should we know? (optional)</label><textarea id="sf-ask-note" v-model="note" class="sf-input sf-ask__note" rows="4" maxlength="500" placeholder="When you need it, or a price you have in mind" /></div>
      <StorefrontOwnFields v-model="own" :fields="fields" :problems="tried ? problems : {}" id-prefix="sf-ask" />
    </form>
    <template #footer>
      <button type="button" class="sf-button sf-button--secondary" @click="open = false">Cancel</button>
      <button type="submit" form="sf-ask" class="sf-button">Send request</button>
    </template>
  </MpDialog>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
.sf-ask__note {
  height: auto;
  padding-block: 10px;
  resize: vertical;
}
</style>
