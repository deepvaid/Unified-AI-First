import { CATALOGUE } from '@/business/catalogue'
import { productArt } from '@/business/productArt'

/** The scooter shop's drawn pictures, by product id (1000 + its place in the catalogue) and by SKU. */
const drawn = new Map<number | string, string>()
CATALOGUE.forEach((item, index) => {
  const picture = productArt(item)
  drawn.set(1000 + index, picture)
  drawn.set(`SKU-${10000 + index}`, picture)
})

/** A product's first photo, or the drawn picture of one of the shop's own. None for a product added without one. */
export const productPicture = (product: { id: number; imageUrls?: string[] }): string | undefined =>
  product.imageUrls?.[0] ?? drawn.get(product.id)

export const pictureForSku = (sku: string): string | undefined => drawn.get(sku)
