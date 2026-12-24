import type { BriefPhoto } from '@/storeMaker/brief'
import type { CatalogItem } from '@/storeMaker/catalog'
import type { Palette } from '@/storeMaker/looks'
import { productArt } from '@/storeMaker/productArt'

/** A product's picture: its first photo, or a drawing of it in the brand's colors. */
export function pictureOf(item: CatalogItem, items: readonly CatalogItem[], photos: readonly BriefPhoto[], palette: Palette): { url: string; drawn: boolean } {
  const photo = photos.find((each) => each.id === item.photoIds[0])
  if (photo) return { url: photo.url, drawn: false }
  const index = Math.max(0, items.findIndex((each) => each.id === item.id))
  const parts = item.parts?.map((id) => items.find((each) => each.id === id)?.art).filter((art): art is CatalogItem['art'] => !!art)
  return { url: productArt({ shape: item.art, palette, index, parts }), drawn: true }
}
