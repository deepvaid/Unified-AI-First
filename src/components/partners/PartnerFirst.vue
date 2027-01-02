<script setup lang="ts">
import { useId } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import PartnerMark from './PartnerMark.vue'
import type { PartnerLook } from '@/partners/model'

// The one thing to do first on a page, by itself: why it is first, what it is, what was asked or said word for word, and one button
// that opens where it is done. With a picture of what it is about, or only words. It decides nothing itself.

withDefaults(defineProps<{
  /** Why it is first: "Needs you now", "Late, waiting 8 days". */
  why?: string
  late?: boolean
  title: string
  /** The mark of what it is about; none where it is about nothing in particular. */
  look?: PartnerLook
  /** At most two are shown. */
  lines?: string[]
  /** In place of the lines. */
  detail?: string
  button: string
  to: RouteLocationRaw
  picture?: string
  /** `compact` on a page of work, where the rest has to stay in sight: lower, and without the picture on a phone. */
  density?: 'default' | 'compact'
}>(), { density: 'default' })

const id = useId()
</script>

<template>
  <section class="partner-first" :class="{ 'partner-first--words': !picture, 'partner-first--compact': density === 'compact' }" :aria-labelledby="id">
    <div class="partner-first__words">
      <p v-if="why" class="partner-first__why" :class="{ 'partner-first__why--late': late }">{{ why }}</p>
      <div class="partner-first__name">
        <PartnerMark v-if="look" :look="look" />
        <h2 :id="id">{{ title }}</h2>
      </div>
      <ul v-if="lines?.length" class="partner-first__lines">
        <li v-for="line in lines.slice(0, 2)" :key="line">{{ line }}</li>
        <li v-if="lines.length > 2" class="text-medium-emphasis">And {{ lines.length - 2 }} more</li>
      </ul>
      <p v-else-if="detail">{{ detail }}</p>
      <v-btn color="primary" :to="to">{{ button }}</v-btn>
    </div>
    <img v-if="picture" :src="picture" alt="" width="640" height="400">
  </section>
</template>

<style scoped lang="scss">
@use '@/design-tokens/generated/variables' as *;

/* The one thing to do first, as the app store's front shows one app: words beside a picture. */
.partner-first {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border: 1px solid var(--border-default);
  border-radius: var(--mp-component-card-radius);
  background: var(--surface-primary);
  color: var(--on-surface);
  font-size: var(--mp-fontSize-14);

  p {
    margin: 0;
  }

  /* Never cut: the app's own screen can be anywhere in it. */
  img {
    display: block;
    align-self: center;
    justify-self: end;
    width: calc(100% - 2 * var(--mp-space-20));
    max-width: var(--mp-component-dialog-width-md);
    height: auto;
    margin: var(--mp-space-20);
    border-radius: var(--mp-radius-12);
    aspect-ratio: 16 / 10;
    object-fit: cover;
  }
}

/* Nothing to picture: what it is, and its button at the end of the line. */
.partner-first--words {
  grid-template-columns: minmax(0, 1fr);

  .partner-first__words {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--mp-space-8) var(--mp-space-24);

    > :not(.v-btn) {
      grid-column: 1;
    }

    > .v-btn {
      grid-column: 2;
      grid-row: 1 / span 3;
      align-self: center;
    }
  }
}

.partner-first__words {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--mp-space-14);
  padding: var(--mp-space-28) var(--mp-space-32);

  > .v-btn {
    align-self: flex-start;
  }
}

.partner-first__why {
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}

.partner-first__why--late {
  color: var(--warn-ink);
  font-weight: var(--mp-fontWeight-medium);
}

.partner-first__name {
  display: flex;
  align-items: center;
  gap: var(--mp-space-14);

  h2 {
    margin: 0;
    font-size: var(--mp-fontSize-20);
    font-weight: var(--mp-fontWeight-semibold);
    letter-spacing: var(--mp-letterSpacing-snug);
    line-height: 1.3;
  }
}

/* What was asked, or said, word for word. */
.partner-first__lines {
  display: grid;
  gap: var(--mp-space-8);
  margin: 0;
  padding: 0;
  list-style: none;
  text-wrap: pretty;

  li + li {
    padding-top: var(--mp-space-8);
    border-top: 1px solid var(--border-subtle);
  }
}

/* On a page of work the rest of it has to stay in sight. */
.partner-first--compact {
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);

  &.partner-first--words {
    grid-template-columns: minmax(0, 1fr);
  }

  .partner-first__words {
    padding: var(--mp-space-20) var(--mp-space-24);
  }
}

@media (max-width: $mp-layout-breakpointCompact) {
  .partner-first,
  .partner-first--compact {
    grid-template-columns: minmax(0, 1fr);
  }

  .partner-first__words,
  .partner-first--compact .partner-first__words {
    padding: var(--mp-space-20);
  }

  /* The work comes first there. */
  .partner-first--compact img {
    display: none;
  }

  .partner-first--words .partner-first__words {
    grid-template-columns: minmax(0, 1fr);

    > .v-btn {
      grid-column: 1;
      grid-row: auto;
      justify-self: start;
      margin-top: var(--mp-space-8);
    }
  }

  /* Under the words, from edge to edge. */
  .partner-first img {
    width: 100%;
    margin: 0;
    border-radius: 0 0 var(--mp-component-card-radius) var(--mp-component-card-radius);
  }
}
</style>
