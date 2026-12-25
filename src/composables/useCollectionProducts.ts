import { productsMatching } from '@/commerce/collectionRules'
import { useCommerceStore, type Product } from '@/stores/useCommerce'
import { useProductExtrasStore, type CatalogProduct, type Collection, type CollectionInput } from '@/stores/useProductExtras'
import { pictureForSku, productPicture } from '@/utils/productPicture'
import { computed } from 'vue'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useAccountsStore } from '@/stores/useAccounts'

/**
 * The products a collection holds right now, for the Collections list and its editor alike.
 * An automated one: the products of the shared catalogue that meet its conditions. A store's own:
 * the store's products that list it, as its storefront reads them. Any other: the products picked for it.
 * In an account someone signed up for, all of them are its own products.
 */
export function useCollectionProducts() {
  const commerce = useCommerceStore()
  const extras = useProductExtrasStore()
  const { own, products } = useAccountRecords(() => useAccountsStore().activeId)

  const matching = (rules: CollectionInput['rules'], mode: CollectionInput['matchMode']): Product[] =>
    productsMatching(own.value ? products.value : commerce.products.filter((p) => !p.channelIds?.length), rules, mode)

  const ofStore = (channelId: string, title: string): Product[] =>
    commerce.products.filter((p) => p.channelIds?.includes(channelId) && p.collections.includes(title))

  /** What a collection's products are picked from: the recommendation catalog, or a signed-up account's own products. */
  const pickable = computed<CatalogProduct[]>(() => (own.value
    ? products.value.map((p): CatalogProduct => ({
      itemId: p.sku, name: p.name, price: Number(p.price) || 0, imageUrl: productPicture(p) ?? '', storeUrl: '', source: 'Default',
      categories: [p.category], description: '', createdAt: '', updatedAt: '',
    }))
    : extras.catalog))

  const picked = (itemIds: readonly string[]): CatalogProduct[] =>
    itemIds.map((id) => pickable.value.find((p) => p.itemId === id)).filter((p): p is CatalogProduct => Boolean(p))

  /** The picture the Products list shows for the same item, else the one it was imported with. */
  const pickedPicture = (product: CatalogProduct): string | undefined => (own.value ? undefined : pictureForSku(product.itemId)) ?? (product.imageUrl || undefined)

  /** How many products are in a collection, and their pictures in the same order (undefined: a product without one). */
  function held(collection: Collection): { count: number; pictures: (string | undefined)[] } {
    const storeId = collection.salesChannels[0]
    const pictures = collection.type === 'Automated'
      ? matching(collection.rules, collection.matchMode).map(productPicture)
      : storeId ? ofStore(storeId, collection.title).map(productPicture) : picked(collection.productItemIds).map(pickedPicture)
    return { count: pictures.length, pictures }
  }

  return { own, matching, ofStore, pickable, picked, pickedPicture, held }
}
