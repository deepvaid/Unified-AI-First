<script setup lang="ts">
// The Order Line card of a draft order (docs/current-app/specs/draft-order-new.md): a product search,
// "OR" and "+ Add Custom Items" (a dialog), and below them whatever the page puts in the default slot
// (the draft's items). Nothing saves.
import { ref } from 'vue'
import MpDialog from '@/components/MpDialog.vue'

const dialogOpen = ref(false)
const title = ref('')
const price = ref('')
const qty = ref('')
const NO_PRODUCTS: string[] = []

function close() {
  dialogOpen.value = false
  title.value = price.value = qty.value = ''
}
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset d-flex flex-column ga-4">
    <div>
      <h2 class="mp-section-title">Order Line</h2>
      <div class="text-body-2">Add Products to the order</div>
    </div>
    <div class="d-flex align-center ga-4">
      <!-- No label and no message line, as live: a search with its placeholder only. -->
      <v-autocomplete
        :items="NO_PRODUCTS"
        class="dc-search"
        placeholder="Search existing products"
        aria-label="Search existing products"
        prepend-inner-icon="search"
        no-data-text="Loading…"
        hide-details
      >
        <template #prepend-item>
          <div class="d-flex justify-space-between px-4 py-2 text-body-2 text-medium-emphasis">
            <span>Products</span>
            <span>In Stock</span>
          </div>
        </template>
      </v-autocomplete>
      <span class="font-weight-bold">OR</span>
      <v-btn variant="outlined" prepend-icon="plus" @click="dialogOpen = true">Add Custom Items</v-btn>
    </div>
    <slot />
  </v-card>

  <MpDialog v-model="dialogOpen" title="Add Custom Items" size="sm" @close="close">
    <v-text-field v-model="title" label="Title *" />
    <v-text-field v-model="price" label="Price *" />
    <v-text-field v-model="qty" label="QTY *" />
    <template #footer>
      <v-btn variant="text" @click="close">Cancel</v-btn>
      <v-btn color="primary" variant="flat" @click="close">Save</v-btn>
    </template>
  </MpDialog>
</template>

<style scoped>
.dc-search {
  flex: 0 1 70%;
}
</style>
