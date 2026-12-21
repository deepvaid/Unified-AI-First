/** Counts used in merchandising list and editor summaries (regular plurals). */
export function countLabel(count: number, unit: 'condition' | 'collection' | 'product' | 'result' | 'pinning rule' | 'merchandising rule') {
  return `${count} ${unit}${count === 1 ? '' : 's'}`
}
