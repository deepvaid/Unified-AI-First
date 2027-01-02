<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { findQuickOrderRows } from '@/b2b/ordering'
import { listNameProblem, sameLine } from '@/b2b/savedLists'
import type { KeptLine, SavedList } from '@/b2b/savedLists'
import { placedOn } from '@/storefront/shopperOrders'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { useTradeDeskStore } from '@/stores/useTradeDesk'
import MpConfirmDialog from '@/components/MpConfirmDialog.vue'
import StorefrontAnchor from './StorefrontAnchor.vue'
import StorefrontBusinessNav from './StorefrontBusinessNav.vue'
import { lineOfRow, useBuyerLines } from './buyerLines'
import type { BuyerRow } from './buyerLines'

// /account/lists: what a business buyer and their colleagues saved to order again, and one list (/account/lists/:id)
// with its quantities, at today's prices. A list keeps products and quantities, never prices (src/b2b/savedLists.ts).

const route = useRoute()
const router = useRouter()
const desk = useTradeDeskStore()
const cart = useStorefrontCartStore()
const { storefront, channelId, rows, nameOf, resolve, totalOf, addToCart } = useBuyerLines()
const format = storefront.formatExact
const buyer = storefront.trade.buyer

const lists = computed(() => (buyer.value ? desk.listsOf(buyer.value) : []))
const list = computed(() => lists.value.find(({ id }) => id === route.params.id))
const linesOf = (one: SavedList) => one.lines.map(resolve)
const about = (one: SavedList) => [`${one.lines.length} ${one.lines.length === 1 ? 'product' : 'products'}`, `${format(totalOf(linesOf(one)))} today`, one.shared ? `Shared by ${one.by === buyer.value?.email ? 'you' : one.byName}` : 'Only you see it'].join(' · ')
const lastUsed = (one: SavedList) => (one.usedAt ? `Ordered from ${placedOn(one.usedAt)}` : `Saved ${placedOn(one.updatedAt)}`)

async function order(one: SavedList) {
  const { added, left } = addToCart(linesOf(one))
  cart.noteUnavailable(channelId.value, [], left)
  desk.usedList(channelId.value, one.id)
  storefront.announce(`Added ${added} ${added === 1 ? 'item' : 'items'} to your cart.`)
  await router.push(storefront.link('/cart-page'))
}

/* ── One list ── */

const name = ref('')
const shared = ref(false)
const lines = ref<KeptLine[]>([])
watch(list, (now) => {
  name.value = now?.name ?? ''
  shared.value = now?.shared ?? false
  lines.value = (now?.lines ?? []).map((line) => ({ ...line }))
}, { immediate: true })
const shown = computed(() => lines.value.map(resolve))
const nameProblem = computed(() => (list.value && buyer.value ? listNameProblem(desk.allLists(channelId.value), buyer.value.companyId, name.value, list.value.id) : ''))
/** Kept as it is changed: a list has no Save to forget. */
function keep() {
  if (!list.value || !buyer.value || nameProblem.value) return
  desk.saveList(buyer.value, { id: list.value.id, name: name.value, shared: shared.value, lines: lines.value.filter(({ qty }) => qty > 0) })
}
function setQty(line: KeptLine, value: string) {
  const qty = Math.max(1, Math.round(Number(value)) || 1)
  lines.value = lines.value.map((one) => (sameLine(one, line) ? { ...one, qty } : one))
  keep()
}
function take(line: KeptLine) {
  lines.value = lines.value.filter((one) => !sameLine(one, line))
  keep()
}
const find = ref('')
const found = computed(() => (find.value.trim() ? findQuickOrderRows(rows.value, find.value).slice(0, 5) : []))
function add(row: BuyerRow) {
  const line = lineOfRow(row, row.terms?.offers.find(({ item }) => item)?.item?.min ?? 1)
  if (!lines.value.some((one) => sameLine(one, line))) lines.value = [...lines.value, line]
  find.value = ''
  keep()
}
const removing = ref(false)
async function remove() {
  if (!list.value) return
  desk.removeList(channelId.value, list.value.id)
  await router.push(storefront.link('/account/lists'))
}
</script>

<template>
  <div class="sfb">
    <StorefrontBusinessNav />
    <div v-if="!buyer" class="sfb__empty"><h1 class="sf-page-title">Lists</h1><p>Lists are for business accounts. Sign in with the email your company buys with.</p><StorefrontAnchor href="/account" class="sf-button">Sign in</StorefrontAnchor></div>

    <template v-else-if="!route.params.id">
      <div class="sfb__head"><div><h1 class="sf-page-title">Lists</h1><p class="sfb__sub sf-muted">What {{ buyer.company.name }} orders again and again. Each at today’s prices.</p></div></div>
      <ul v-if="lists.length" class="sfb__list">
        <li v-for="one in lists" :key="one.id" class="sfb__card">
          <div class="sfb__what">
            <StorefrontAnchor :href="`/account/lists/${one.id}`" class="sfb__name">{{ one.name }}</StorefrontAnchor>
            <span class="sfb__fact">{{ about(one) }}</span>
            <span class="sfb__fact">{{ lastUsed(one) }}</span>
          </div>
          <button type="button" class="sf-button" :aria-label="`Add ${one.name} to cart`" @click="order(one)">Add to cart</button>
        </li>
      </ul>
      <div v-else class="sfb__empty"><p><strong>No lists yet</strong></p><p>Fill your cart or Quick order as usual, and choose “Save as a list”.</p><StorefrontAnchor href="/quick-order" class="sf-button">Open Quick order</StorefrontAnchor></div>
    </template>

    <div v-else-if="!list" class="sfb__empty"><h1 class="sf-page-title">List not found</h1><p>It may have been deleted, or it is for somebody else.</p><StorefrontAnchor href="/account/lists" class="sf-button">See your lists</StorefrontAnchor></div>

    <template v-else>
      <StorefrontAnchor href="/account/lists" class="sfb__link">All lists</StorefrontAnchor>
      <div class="sfb__head sfl__head">
        <div><h1 class="sf-page-title">{{ list.name }}</h1><p class="sfb__sub sf-muted">{{ about(list) }}</p></div>
        <div class="sfb__actions">
          <StorefrontAnchor :href="`/account/repeat-orders?list=${list.id}`" class="sf-button sf-button--secondary">Repeat it</StorefrontAnchor>
          <button type="button" class="sf-button" :disabled="!shown.some(({ problem }) => !problem)" @click="order(list)">Add to cart</button>
        </div>
      </div>
      <div class="sfb__scroll" role="region" aria-label="Products on this list" tabindex="0">
        <table class="sfb__table">
          <thead><tr><th scope="col">Product</th><th scope="col">Quantity</th><th scope="col" class="is-num">Each</th><th scope="col" class="is-num">Total</th><th scope="col"><span class="sfb__sr">Remove</span></th></tr></thead>
          <tbody>
            <tr v-for="item in shown" :key="`${item.line.productId}/${item.line.variantId}`">
              <th scope="row">{{ item.row ? nameOf(item.row) : 'A product that is no longer sold' }}<span v-if="item.row" class="sfb__fact d-block">{{ item.row.sku }}</span><span v-if="item.problem" class="sf-field__error d-block">{{ item.problem }}</span></th>
              <td><input class="sf-input" type="number" min="1" inputmode="numeric" :value="item.line.qty" :aria-label="`Quantity of ${item.row ? nameOf(item.row) : 'this product'}`" @change="setQty(item.line, ($event.target as HTMLInputElement).value)"></td>
              <td class="is-num">{{ item.row ? format(item.unit) : '—' }}</td>
              <td class="is-num">{{ item.problem ? '—' : format(item.total) }}</td>
              <td><button type="button" class="sf-icon-btn" :aria-label="`Remove ${item.row ? nameOf(item.row) : 'this product'}`" @click="take(item.line)"><v-icon size="18">trash-2</v-icon></button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <dl class="sfb__sums"><div class="is-total"><dt>Today</dt><dd>{{ format(totalOf(shown)) }}</dd></div></dl>

      <div class="sfl__more">
        <div class="sf-field sfl__find">
          <label for="sfl-find">Add a product</label>
          <input id="sfl-find" v-model="find" class="sf-input" type="search" autocomplete="off" placeholder="Part number or name">
          <ul v-if="found.length" class="sfl__found"><li v-for="row in found" :key="row.key"><button type="button" @click="add(row)">{{ nameOf(row) }}<small>{{ row.sku }}</small></button></li></ul>
          <span v-else-if="find.trim()" class="sf-muted" role="status">Nothing matches.</span>
        </div>
        <div class="sf-field"><label for="sfl-name">Name of the list</label><input id="sfl-name" v-model="name" class="sf-input" type="text" maxlength="60" :aria-invalid="!!nameProblem" @change="keep"><span v-if="nameProblem" class="sf-field__error">{{ nameProblem }}</span></div>
      </div>
      <div class="sfb__actions sfl__foot">
        <label v-if="list.by === buyer.email" class="d-flex align-center ga-2"><input v-model="shared" type="checkbox" @change="keep"> Everybody at {{ buyer.company.name }} can use it</label>
        <button v-if="list.by === buyer.email || buyer.isCompanyAdmin" type="button" class="sfb__link" @click="removing = true">Delete this list</button>
      </div>
      <MpConfirmDialog v-model="removing" danger :title="`Delete ${list.name}?`" :message="list.shared ? 'Your colleagues lose it too. Orders made from it stay.' : 'Orders made from it stay.'" confirm-label="Delete" @confirm="remove" />
    </template>
  </div>
</template>

<style scoped src="./storefront-controls.css"></style>
<style scoped src="./storefront-business.css"></style>
<style scoped>
.sfl__head {
  margin-top: 12px;
}

.sfl__more {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 20px;
  margin-top: 32px;
}

.sfl__find {
  position: relative;
}

.sfl__found {
  margin: 4px 0 0;
  padding: 0;
  border: 1px solid var(--sf-divider, #e3e3e0);
  border-radius: 8px;
  list-style: none;
}

.sfl__found button {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  text-align: start;
}

.sfl__found button:hover {
  background: var(--sf-surface, #f7f7f5);
}

.sfl__found small {
  color: var(--sf-muted, #5f5f5f);
}

.sfl__foot {
  justify-content: space-between;
  margin-top: 24px;
}
</style>
