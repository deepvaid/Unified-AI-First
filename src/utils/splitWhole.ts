/**
 * `total` shared out by `weights` in whole numbers that add up to it (largest remainder).
 *
 * Pure: no imports, so node:test can load it (tests/dashboards/).
 */
export function splitWhole(total: number, weights: readonly number[]): number[] {
  const all = weights.reduce((sum, weight) => sum + weight, 0)
  const raw = weights.map((weight) => (total * weight) / all)
  const parts = raw.map(Math.floor)
  const left = total - parts.reduce((sum, part) => sum + part, 0)
  raw
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, left)
    .forEach(({ index }) => { parts[index]! += 1 })
  return parts
}
