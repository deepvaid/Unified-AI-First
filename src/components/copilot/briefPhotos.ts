import { PRODUCT_IMAGE_TYPES, prepareProductImage } from '@/components/products/productMedia'
import { makeId } from '@/davinci/conversation'
import type { BriefPhoto } from '@/storeMaker/brief'
import { colorsOfPhoto } from '@/utils/photoColors'

/** Picked files as a brief keeps them: shrunk, with their colors read, in this browser. `unread` counts the ones that were no picture. */
export async function readBriefPhotos(files: readonly File[]): Promise<{ read: BriefPhoto[]; unread: number }> {
  const read: BriefPhoto[] = []
  let unread = 0
  for (const file of files) {
    try {
      if (!PRODUCT_IMAGE_TYPES.includes(file.type)) throw new Error('not a picture')
      const url = await prepareProductImage(file)
      read.push({ id: makeId('photo'), name: file.name, url, colors: await colorsOfPhoto(url) })
    } catch {
      unread++
    }
  }
  return { read, unread }
}

export const unreadPhotos = (count: number): string =>
  count === 1 ? 'One photo could not be read. Use a PNG, JPEG or WebP file.' : `${count} photos could not be read. Use PNG, JPEG or WebP files.`
