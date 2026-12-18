<script setup lang="ts">
// The smiley in Subject and Preheader: live opens an emoji picker; here a short set of the ones
// campaigns use, each put at the end of the field.
defineProps<{ field: string }>()
defineEmits<{ pick: [emoji: string] }>()
const EMOJIS = ['🎉', '🎁', '🔥', '⚡', '⭐', '❤️', '🛒', '🚚', '⏰', '✅', '👋', '🙌', '💸', '🏷️', '📣', '☀️', '❄️', '🎄']
</script>

<template>
  <v-menu location="bottom end">
    <template #activator="{ props: activator }">
      <v-btn v-bind="activator" icon="smile" variant="text" size="small" :aria-label="`Insert emoji in ${field}`" aria-haspopup="menu" />
    </template>
    <v-card class="emoji-grid" role="menu" :aria-label="`Emoji for ${field}`">
      <button v-for="emoji in EMOJIS" :key="emoji" type="button" role="menuitem" class="emoji-grid__item" @click="$emit('pick', emoji)">{{ emoji }}</button>
    </v-card>
  </v-menu>
</template>

<style scoped>
.emoji-grid {
  display: grid;
  grid-template-columns: repeat(6, var(--mp-component-control-height));
  padding: var(--mp-space-8);
}

.emoji-grid__item {
  height: var(--mp-component-control-height);
  border-radius: var(--mp-radius-8);
  font-size: var(--mp-fontSize-20);
}

.emoji-grid__item:hover,
.emoji-grid__item:focus-visible {
  background: var(--surface-secondary);
}

.emoji-grid__item:focus-visible {
  outline: 2px solid var(--focus-ring);
}
</style>
