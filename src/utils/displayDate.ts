/**
 * Orders dates written for reading ("May 19, 2026 at 4:22 PM", "May 3, 2026") by when they are.
 * A table column that holds them passes this as its `sort`: sorted as text, April came before
 * February and "May 10" before "May 3".
 */
export function byDisplayDate(a: string, b: string): number {
  const time = (text: string): number => Date.parse(String(text ?? '').replace(' at ', ' ')) || 0
  return time(a) - time(b)
}
