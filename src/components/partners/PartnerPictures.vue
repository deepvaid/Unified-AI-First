<script setup lang="ts">
// The pictures of an app, or of the stores an agency built, side by side at the top of its page with what each shows.
// Up to four share the row; on a phone they stand under each other. Nothing to press: every picture is in view.

defineProps<{
  pictures: { src: string; alt: string; title?: string; line?: string }[]
}>()
</script>

<template>
  <div class="pictures-row">
    <ul class="pictures" :class="`pictures--${Math.min(pictures.length, 4)}`">
      <li v-for="(one, index) in pictures" :key="index">
        <figure>
          <img :src="one.src" :alt="one.alt" width="640" height="400" :loading="index ? 'lazy' : undefined">
          <figcaption v-if="one.title || one.line">
            <span v-if="one.title" class="pictures__title">{{ one.title }}</span>
            <span v-if="one.line" class="pictures__line">{{ one.line }}</span>
          </figcaption>
        </figure>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.pictures-row {
  container-type: inline-size;
}

.pictures {
  display: grid;
  gap: var(--mp-space-24);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pictures--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.pictures--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.pictures--4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

figure {
  margin: 0;
}

img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 10;
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-secondary);
  object-fit: cover;
  /* A store with a white top still has an edge on a white page. */
  outline: 1px solid color-mix(in srgb, var(--on-surface) 10%, transparent);
  outline-offset: -1px;
}

figcaption {
  margin-top: var(--mp-space-12);
  font-size: var(--mp-fontSize-14);
  text-wrap: pretty;
}

.pictures__title {
  display: block;
  font-weight: var(--mp-fontWeight-semibold);
}

.pictures__line {
  color: var(--on-surface-muted);
}

@container (max-width: 900px) {
  .pictures--4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container (max-width: 560px) {
  .pictures--3 {
    grid-template-columns: minmax(0, 1fr);
  }
}

@container (max-width: 440px) {
  .pictures {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
