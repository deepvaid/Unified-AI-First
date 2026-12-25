<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAccountsStore } from '@/stores/useAccounts'
import { useImagesStore } from '@/stores/useImages'

// Chooses a picture from the account's image library, for an image block in the email and landing
// page builders. A picture the block had that is not in the library (a template's, a store's own) leads
// the list and stays there while the block is open, so choosing another can be taken back. Key it by block.

const src = defineModel<string>()
const images = useImagesStore()
const accounts = useAccountsStore()
const own = ref<string[]>([])
watch(src, (url) => {
  if (url && !own.value.includes(url) && !images.items.some((image) => image.url === url)) own.value.push(url)
}, { immediate: true })
const choices = computed(() => {
  const library = images.items.map((image) => ({ url: image.url, name: image.name }))
  return [...own.value.map((url) => ({ url, name: 'Picture it came with' })), ...library]
})
</script>

<template>
  <ul v-if="choices.length" class="image-picker">
    <li v-for="image in choices" :key="image.url">
      <button type="button" :aria-pressed="image.url === src" :aria-label="image.name" :title="image.name" @click="src = image.url">
        <img :src="image.url" alt="" loading="lazy">
      </button>
    </li>
  </ul>
  <p v-else class="text-body-2 text-medium-emphasis mb-0">
    No images yet. Add one in the <router-link class="mp-link" :to="{ name: 'ImageLibrary', params: { accountId: accounts.activeId } }">Image Library</router-link>.
  </p>
</template>

<style scoped>
.image-picker {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  list-style: none;
}

.image-picker button {
  display: block;
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--mp-component-chip-radius);
  cursor: pointer;
}

.image-picker button:hover {
  border-color: var(--border-strong);
}

.image-picker button[aria-pressed='true'] {
  outline: 2px solid var(--accent-default);
  outline-offset: 1px;
}

.image-picker button:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.image-picker img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}
</style>
