/**
 * True for a click in a table row's select or expand cell. A list whose rows open on
 * a click leaves those cells to their control, the strip around it included:
 * `@click:row="(e, { item }) => { if (!inControlCell(e)) open(item) }"`.
 */
export function inControlCell(event: Event): boolean {
  return event.target instanceof Element && !!event.target.closest('.v-data-table-column--no-padding')
}
