<script setup lang="ts">
import { computed } from 'vue'
import type { ApplicationDocument } from '@/b2b/applications'
import { certificateToCheck, reasonLabel, taxStanding } from '@/b2b/tax'
import type { StoreTax, TaxDecision } from '@/b2b/tax'
import { placedOn } from '@/storefront/shopperOrders'
import MpSectionHeader from '@/components/MpSectionHeader.vue'

/**
 * Whether a company pays the store's tax, and the certificate that says it need not. Staff decide
 * on the company's page (`review`); one of its shops only shows what was decided.
 */
const props = defineProps<{
  tax: StoreTax
  /** What was decided about the business; undefined while nobody has. */
  decision?: TaxDecision
  /** Every certificate the business sent. */
  sent: ApplicationDocument[]
  urlOf: (document: ApplicationDocument) => string | undefined
  /** On a shop's page: the business it belongs to, which is where this is decided. */
  partOf?: string
}>()
defineEmits<{ review: [] }>()

const standing = computed(() => taxStanding(props.sent, props.decision))
const waiting = computed(() => certificateToCheck(props.sent, props.decision))
const name = computed(() => props.tax.label.toLowerCase())
const headline = computed(() => (standing.value === 'exempt' ? ['Buys', `without ${name.value}`] : ['Pays', `${props.tax.ratePct}% ${name.value}`]))
const url = computed(() => props.decision && props.urlOf(props.decision.certificate))
</script>

<template>
  <v-card flat border rounded="lg" class="mp-card-inset tax-card">
    <MpSectionHeader :title="tax.label">
      <template v-if="standing === 'exempt' && !partOf" #actions><v-btn variant="text" @click="$emit('review')">Edit</v-btn></template>
    </MpSectionHeader>

    <p class="tax-card__says">{{ headline[0] }} <span>{{ headline[1] }}</span></p>

    <dl v-if="decision?.exempt" class="mp-label-value mp-label-value--inline">
      <div>
        <dt>Certificate</dt>
        <dd>
          <a v-if="url" :href="url" target="_blank" rel="noopener" class="mp-link">{{ decision.number || decision.certificate.name }}</a>
          <template v-else>{{ decision.number || decision.certificate.name }}</template>
        </dd>
      </div>
      <div><dt>Why</dt><dd>{{ reasonLabel(decision.reason) }}</dd></div>
      <div><dt>Checked by</dt><dd>{{ decision.by }}, {{ placedOn(decision.at) }}</dd></div>
    </dl>

    <p v-if="partOf" class="tax-card__note">Decided for all of {{ partOf }}.</p>
    <template v-else-if="waiting">
      <p class="tax-card__note">{{ standing === 'exempt' ? 'They sent a newer certificate' : 'They sent a certificate' }} on {{ placedOn(waiting.addedAt) }}. Nobody has checked it yet.</p>
      <v-btn :variant="standing === 'exempt' ? 'outlined' : 'flat'" :color="standing === 'exempt' ? undefined : 'primary'" class="align-self-start" @click="$emit('review')">Check certificate</v-btn>
    </template>
    <template v-else-if="standing === 'pays'">
      <p class="tax-card__note">{{ decision ? `Decided by ${decision.by} on ${placedOn(decision.at)}.` : 'With a certificate on file they can buy without it.' }}</p>
      <v-btn variant="outlined" class="align-self-start" @click="$emit('review')">Stop charging tax</v-btn>
    </template>
  </v-card>
</template>

<style scoped>
.tax-card {
  display: flex;
  flex-direction: column;
  gap: var(--mp-space-12);
}

.tax-card__says {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-20);
  font-weight: var(--mp-fontWeight-semibold);
  line-height: var(--mp-lineHeight-snug);
  text-wrap: balance;
}

.tax-card__says span {
  color: var(--on-surface);
}

.tax-card__note {
  margin: 0;
  color: var(--on-surface-muted);
  font-size: var(--mp-fontSize-13);
}
</style>
