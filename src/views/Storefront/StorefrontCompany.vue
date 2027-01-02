<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { manages, type TradeBuyer } from '@/b2b/accounts'
import { termsLabels } from '@/b2b/invoices'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { ruleText } from '@/b2b/buyerRules'
import { fromDecimal } from '@/maropay/money'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
import BuyerRuleDrawer from '@/components/b2b/BuyerRuleDrawer.vue'
import MpAlert from '@/components/MpAlert.vue'
import MpListRow from '@/components/MpListRow.vue'
import MpDrawerWrapper from '@/components/MpDrawerWrapper.vue'
import MpFormGrid from '@/components/MpFormGrid.vue'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import StorefrontSignIn from './StorefrontSignIn.vue'
import { STOREFRONT } from './storefrontContext'

const storefront = inject(STOREFRONT)!
const trade = useTradeAccountsStore()
const shopper = useStorefrontShopperStore()
const channel = computed(() => storefront.channel.value.id)
const admin = computed(() => storefront.trade.buyer.value?.isCompanyAdmin ? storefront.trade.buyer.value : undefined)
const locations = computed(() => trade.companiesOn(channel.value).filter(c => manages(admin.value, c)))
const root = computed(() => locations.value.find(c => !c.parentId))
const users = computed(() => root.value ? trade.members(root.value, true) : [])
const format = storefront.formatExact
const tax = computed(() => storefront.channel.value.webStore?.tax)
const decision = computed(() => root.value && trade.taxDecisionFor(root.value))
const adding = ref(false)
const removing = ref<TradeBuyer>()
const team = useTradeTeamStore()
const ruling = ref<TradeBuyer>()
const units = (amount: number) => format(fromDecimal(amount, storefront.currency.value)).replace(/\.00$/, '')
const salesperson = computed(() => root.value && team.salespersonOf(root.value))
const form = ref({ name: '', email: '', company: '' })
const message = ref('')
const error = ref('')

watch(() => admin.value?.id, () => {
  adding.value = false
  removing.value = undefined
  message.value = ''
})
function open() {
  form.value = { name: '', email: '', company: admin.value?.companyId ?? '' }
  error.value = ''
  adding.value = true
}
function add() {
  const c = locations.value.find(c => c.id === form.value.company)
  if (!admin.value || !c) {
    error.value = 'Choose a location.'
    return
  }
  error.value = trade.addUser(c, form.value.name, form.value.email, admin.value) ?? ''
  if (error.value) return
  message.value = form.value.name.trim() + ' can sign in now with ' + form.value.email.trim() + ' and any six digits.'
  adding.value = false
}
function remove() {
  if (admin.value && removing.value && trade.removeUser(removing.value, null, admin.value)) {
    message.value = removing.value.name + ' no longer has trade access. Their orders are still in Company orders.'
  }
}
</script>

<template>
  <div class="sf-company mx-auto pa-6 d-flex flex-column ga-5">
    <StorefrontBusinessNav />
    <StorefrontSignIn v-if="!shopper.emailFor(channel)" />
    <template v-else-if="admin && root">
      <header>
        <h1 class="sf-page-title">{{ root.name }}</h1>
        <p>Company admin · {{ admin.name }}</p>
        <p v-if="salesperson" class="sf-muted">{{ salesperson.name }} looks after you at {{ storefront.chrome.value.wordmark }}.</p>
      </header>
      <section>
        <h2>Locations and credit</h2>
        <MpListRow v-for="c in locations" :key="c.id" variant="divided" :title="c.name"
          :subtitle="c.address.line1 + ', ' + c.address.city" :meta="termsLabels[trade.creditFor(c).paymentTerms] + ' · ' + format(trade.creditFor(c).available) + ' available'" />
        <p class="sf-muted">Contact the store to change credit limits or payment terms.</p>
      </section>
      <section v-if="tax">
        <h2>{{ tax.label }}</h2>
        <p v-if="decision?.exempt">{{ root.name }} buys without it, by certificate {{ decision.number || decision.certificate.name }}.</p>
        <p v-else-if="storefront.trade.taxChecking.value">We are checking the certificate you sent. Until then we add {{ tax.ratePct }}% to your orders.</p>
        <p v-else-if="tax.included">{{ storefront.trade.exTax.value ? `Our prices are shown to you ${storefront.trade.exTax.value}. Checkout adds the ${tax.ratePct}%.` : `Our prices have ${tax.ratePct}% ${tax.label} in them.` }}</p>
        <p v-else>We add {{ tax.ratePct }}% to your orders. Send the store your resale or tax-exemption certificate to buy without it.</p>
      </section>
      <section>
        <div class="d-flex justify-space-between align-center flex-wrap ga-2 mb-3">
          <h2>Users</h2>
          <button type="button" class="sf-button" @click="open">Add user</button>
        </div>
        <MpAlert v-if="message" tone="success">{{ message }}</MpAlert>
        <MpListRow v-for="user in users" :key="user.id" variant="divided" :title="user.name"
          :subtitle="[user.email, user.company.name, user.isCompanyAdmin ? 'Company admin' : ruleText(team.ruleFor(user), units)].join(' · ')">
          <template v-if="!user.isCompanyAdmin" #actions>
            <button type="button" class="sf-button sf-button--secondary" :aria-label="`What ${user.name} can do`" @click="ruling = user">Limits</button>
            <button type="button" class="sf-button sf-button--secondary" :aria-label="'Remove ' + user.name" @click="removing = user">Remove</button>
          </template>
        </MpListRow>
      </section>
      <StorefrontAnchor href="/account?orders=company">Company orders</StorefrontAnchor>
      <MpDrawerWrapper v-model="adding" title="Add user" :subtitle="root.name">
        <MpFormGrid>
          <v-text-field v-model="form.name" label="Name *" />
          <v-text-field v-model="form.email" label="Email *" type="email" />
          <v-select v-model="form.company" label="Location *" :items="locations" item-title="name" item-value="id" />
          <p>This buyer can place orders using the location’s prices and credit. No email will be sent.</p>
          <MpAlert v-if="error" tone="error">{{ error }}</MpAlert>
        </MpFormGrid>
        <template #footer>
          <v-btn variant="text" @click="adding = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="add">Add user</v-btn>
        </template>
      </MpDrawerWrapper>
      <BuyerRuleDrawer v-model="ruling" :currency="storefront.currency.value" />
      <MpConfirmDialog :model-value="!!removing" :title="'Remove ' + removing?.name + '?'"
        message="They will lose trade access. Past orders will stay with the company." danger confirm-label="Remove"
        @confirm="remove" @update:model-value="!$event && (removing = undefined)" />
    </template>
    <template v-else>
      <h1 class="sf-page-title">Your account</h1>
      <p>Only the company admin can manage users. Go back to your account to see your orders.</p>
    </template>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped>
.sf-company {
  max-width: var(--mp-layout-contentMaxWidth);
  overflow-wrap: anywhere;
}
.sf-company a {
  color: inherit;
  text-decoration: underline;
}
/* Over a page of left-aligned lists. */
.sf-company .sf-page-title { text-align: start; }
</style>
