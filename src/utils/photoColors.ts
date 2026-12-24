import { mainColors } from '@/storeMaker/colors'

/** The side a photo is drawn at to read its colors: plenty for colors, and quick. */
const SIDE = 96

/** The colors a picture is remembered by, strongest first. Read in the browser: the picture goes nowhere. Empty when it cannot be read. */
export async function colorsOfPhoto(url: string): Promise<string[]> {
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = SIDE
    canvas.height = SIDE
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return []
    context.drawImage(image, 0, 0, SIDE, SIDE)
    return mainColors(context.getImageData(0, 0, SIDE, SIDE).data)
  } catch {
    return []
  }
}
