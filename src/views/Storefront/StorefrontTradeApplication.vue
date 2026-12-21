<script setup lang="ts">
import { computed, inject, nextTick, ref } from 'vue'
import { useRoute } from 'vue-router'
import { applicationNumber } from '@/b2b/applications'
import { localDateKey } from '@/maropay/model'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontTradeStatus from './StorefrontTradeStatus.vue'
import type { ReplyFile } from './StorefrontTradeStatus.vue'
import { STOREFRONT } from './storefrontContext'

// One trade account application's own page (/trade/applications/:id): the link an
// applicant keeps after sending the form. Signed in as the applicant it is the same
// card as on the account page: the store's question to answer, a new document to
// send, withdraw. Anyone else with the link (signed out, or signed in with another
// email) sees only the number, the status and the dates, and is asked to sign in:
// nothing the store or the applicant wrote. An id this store has no application for
// says so and offers the form. In production the link would carry a signed token;
// here the id is enough (docs/store-builder/bkm-build-tracker.md).

const route = useRoute()
const storefront = inject(STOREFRONT)!
const shopper = useStorefrontShopperStore()
const tradeAccounts = useTradeAccountsStore()

const channelId = computed(() => storefront.channel.value.id)
const application = computed(() => {
  const id = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id
  const found = id ? tradeAccounts.applicationById(id) : undefined
  return found?.channelId === channelId.value ? found : undefined
})
const email = computed(() => shopper.emailFor(channelId.value))
const own = computed(() => !!application.value && !!email.value && application.value.applicant.email.trim().toLowerCase() === email.value.trim().toLowerCase())
const today = (): string => localDateKey(Date.now())

const message = ref('')
const messageLine = ref<HTMLElement | null>(null)
/** Says what happened, where a screen reader hears it and a keyboard lands on it. */
async function done(text: string): Promise<void> {
  message.value = text
  await nextTick()
  messageLine.value?.focus()
}

function reply(text: string, files: ReplyFile[]): void {
  const documents = files.map(({ kind, file }) => tradeAccounts.documentFromFile(kind, file))
  if (application.value && tradeAccounts.reply(application.value.id, text, documents)) void done('Thank you. We have your reply and will pick your application up again.')
}

function withdraw(): void {
  if (application.value && tradeAccounts.withdraw(application.value.id)) void done('Your trade account application is withdrawn.')
}
</script>

<template>
  <div class="sf-tapp">
    <template v-if="application">
      <h1 class="sf-page-title">Trade account application {{ applicationNumber(application) }}</h1>
      <p v-if="message" ref="messageLine" class="sf-tapp__message" role="status" tabindex="-1">{{ message }}</p>
      <StorefrontTradeStatus
        :application="application"
        :settings="storefront.trade.settings.value"
        :today="today()"
        :discount-pct="own ? storefront.trade.discount.value : 0"
        :summary="!own"
        @reply="reply"
        @withdraw="withdraw"
      />
      <p v-if="own" class="sf-muted sf-tapp__note">
        This page always shows where your application stands. Your <StorefrontAnchor href="/account">account page</StorefrontAnchor> shows it too.
      </p>
      <p v-else class="sf-muted sf-tapp__note">
        <template v-if="email">You are signed in as {{ email }}, which is not the email this application was sent with.</template>
        <StorefrontAnchor href="/account">{{ email ? 'Go to your account' : 'Sign in' }}</StorefrontAnchor>
        with the applicant’s email to read our messages, answer a question or withdraw the application.
      </p>
    </template>

    <!-- A link to an application this store does not have. -->
    <section v-else class="sf-tapp__state" aria-labelledby="sf-tapp-none">
      <h1 id="sf-tapp-none" class="sf-page-title">We can’t find that application</h1>
      <p>The link may be out of date, or the application may be on another store.</p>
      <StorefrontAnchor v-if="storefront.trade.settings.value.enabled" href="/trade/apply" class="sf-button">Apply for a trade account</StorefrontAnchor>
      <StorefrontAnchor v-else href="/" class="sf-button">Back to the store</StorefrontAnchor>
    </section>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
/* P4-8 — out of system on purpose: see StorefrontLayout.vue. Laid out like the
   apply form it follows: one column at the form's width. */
.sf-tapp {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 720px;
  margin: 0 auto;
  padding: 40px var(--sf-gutter, 24px) 0;
}

.sf-page-title {
  margin: 0;
  font-weight: var(--sf-heading-weight, 700);
  text-transform: var(--sf-heading-case, none);
}

.sf-tapp p {
  margin: 0;
}

.sf-tapp__note {
  font-size: 14px;
  line-height: 22px;
}

.sf-tapp__note a {
  color: inherit;
  text-decoration: underline;
}

/* Its own fill and text, so it reads on any theme. */
.sf-tapp__message {
  padding: 14px 16px;
  border-radius: var(--sf-corner, 8px);
  background: #e3f2e6;
  color: #1b4d20;
  font-size: 14px;
  line-height: 20px;
}

.sf-tapp__message:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.sf-tapp__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  text-align: center;
}

@media (max-width: 640px) {
  .sf-tapp {
    padding-top: 24px;
  }
}
</style>
