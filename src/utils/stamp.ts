/** A short mark of what a record holds: another one says that something in it has changed since. */
export function stampOf(value: unknown): string {
  const text = JSON.stringify(value) ?? ''
  let [a, b] = [0x811c9dc5, text.length]
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193)
    b = Math.imul(b + text.charCodeAt(i), 0x5bd1e995) ^ (b >>> 13)
  }
  return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`
}
