<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { listNameProblem } from '@/b2b/savedLists'
import type { KeptLine } from '@/b2b/savedLists'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpDialog from '@/components/MpDialog.vue'
import { STOREFRONT } from './storefrontContext'

// "Save as a list": what is in the cart, in Quick order or in an order, under a name, to order again.
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ lines: KeptLine[] }>()
const storefront = inject(STOREFRONT)!
const desk = useTradeDeskStore()
const buyer = storefront.trade.buyer
const name = ref('')
const shared = ref(true)
const tried = ref(false)
watch(open, (now) => { if (now) { name.value = ''; shared.value = true; tried.value = false } })
const problem = computed(() => (buyer.value ? listNameProblem(desk.allLists(buyer.value.company.channelId), buyer.value.companyId, name.value) : ''))
function save() {
  tried.value = true
  if (problem.value || !buyer.value) return
  desk.saveList(buyer.value, { name: name.value, shared: shared.value, lines: props.lines })
  storefront.announce(`Saved as ${name.value.trim()}. It is under Lists in your account.`)
  open.value = false
}
</script>

<template>
  <MpDialog v-model="open" size="sm" title="Save as a list" :subtitle="`${lines.length} ${lines.length === 1 ? 'product' : 'products'}, with their quantities. Prices are always today’s.`">
    <form id="sf-save-list" class="d-flex flex-column ga-4" novalidate @submit.prevent="save">
      <div class="sf-field">
        <label for="sf-list-name">Name</label>
        <input id="sf-list-name" v-model="name" class="sf-input" type="text" maxlength="60" placeholder="Brake job, trucks" :aria-invalid="tried && !!problem" :aria-describedby="tried && problem ? 'sf-list-name-err' : undefined">
        <span v-if="tried && problem" id="sf-list-name-err" class="sf-field__error">{{ problem }}</span>
      </div>
      <label class="d-flex align-center ga-2"><input v-model="shared" type="checkbox"> Everybody at {{ buyer?.company.name }} can use it</label>
    </form>
    <template #footer>
      <button type="button" class="sf-button sf-button--secondary" @click="open = false">Cancel</button>
      <button type="submit" form="sf-save-list" class="sf-button">Save list</button>
    </template>
  </MpDialog>
</template>

<style scoped src="./storefront-controls.css"></style>
