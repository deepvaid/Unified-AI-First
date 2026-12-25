// The text a contact receives and how many SMS it takes. The app adds the store's name, a tracked link
// and the opt-out line to what the merchant types, so those count too.
//
// Pure: node:test loads it (tests/marketing/smsLength.test.ts).

const OPT_OUT = ' Text STOP to opt-out'
/** What a {{link}} becomes when click tracking shortens it. */
const SHORT_LINK = '0.mpt1.co/x7Fh2'

/** What the merchant wrote, with its links as the contact sees them. */
export const smsBody = (message: string): string => message.trim().split('{{link}}').join(SHORT_LINK)

/** The message as it is sent, under the store's name. */
export const smsText = (message: string, sender = 'Scooter Village'): string => `${sender}: ${smsBody(message)}${OPT_OUT}`

// The GSM alphabet: seven bits a character. Those in the second set take two places. Any other
// character (an emoji, most accents of other alphabets) turns the whole text into 16-bit characters.
const GSM = new Set('@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà')
const GSM_DOUBLE = new Set('^{}\\[~]|€')

export interface SmsSize {
  /** Places the text takes. */
  length: number
  /** Texts it is sent as. */
  parts: number
  /** Places in that many texts. */
  capacity: number
  /** True when a character outside the GSM alphabet makes each text hold 70 places instead of 160. */
  special: boolean
}

/** A text sent in parts loses a few places of each to the header that joins them. */
export function smsSize(text: string): SmsSize {
  const characters = [...text]
  const special = characters.some((c) => !GSM.has(c) && !GSM_DOUBLE.has(c))
  const length = special ? text.length : characters.reduce((sum, c) => sum + (GSM_DOUBLE.has(c) ? 2 : 1), 0)
  const [single, joined] = special ? [70, 67] : [160, 153]
  const parts = length <= single ? 1 : Math.ceil(length / joined)
  return { length, parts, capacity: parts === 1 ? single : parts * joined, special }
}
