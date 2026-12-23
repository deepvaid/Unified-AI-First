/**
 * A product's barcode in the demo data: a GTIN-13 made from its SKU, so it is the same on every
 * load. Prefix 27 is in the GS1 restricted-circulation range, so none is a real product's.
 */
export function demoBarcode(sku: string) {
  let hash = 0x811c9dc5
  for (const char of sku) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0
  const body = '27' + String(hash).padStart(10, '0')
  const sum = [...body].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 3 : 1), 0)
  return body + (10 - (sum % 10)) % 10
}
