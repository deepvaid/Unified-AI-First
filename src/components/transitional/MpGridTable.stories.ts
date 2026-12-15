import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MpGridTable, { type GridColumn, type GridRow } from './MpGridTable.vue'
import { liquidskyDocs, transitionalDocs } from '@/stories/storyTemplate'

const COLUMNS: GridColumn[] = [
  { key: 'id', title: 'ID', readonly: true },
  { key: 'name', title: 'Product name' },
  { key: 'sku', title: 'SKU' },
  { key: 'price', title: 'Price', type: 'currency', prefix: '$' },
  { key: 'quantity', title: 'Quantity', type: 'number' },
  { key: 'weight', title: 'Weight', type: 'number', suffix: 'kg' },
  { key: 'active', title: 'Active', type: 'boolean' },
]

const ROWS: GridRow[] = [
  { id: 1, name: 'Premium Full Face Helmet', sku: 'HLM-FF-001', price: 329.99, quantity: 100, weight: 1.45, active: true },
  { id: 2, name: 'City Commuter Scooter', sku: 'SCT-CC-014', price: 1499, quantity: 50, weight: 18.2, active: true },
  { id: 3, name: 'Reflective Rain Jacket', sku: 'APP-RJ-203', price: 79.99, quantity: 25, weight: 0.6, active: false },
  { id: 4, name: 'Replacement Brake Pads', sku: 'PRT-BP-088', price: 24.5, quantity: 200, weight: 0.2, active: true },
  { id: 5, name: 'Handlebar Phone Mount', sku: 'ACC-PM-031', price: 19, quantity: 0, weight: 0.15, active: false },
]

/** A grid bound to its own copy of the rows, so edits and Undo work in the story. */
function grid(args: Record<string, unknown> = {}, note = '') {
  return () => ({
    components: { MpGridTable },
    setup: () => ({ args, rows: ref(ROWS.map((row) => ({ ...row }))), columns: COLUMNS, last: ref('') }),
    template: `
      <div>
        <MpGridTable
          v-model:rows="rows"
          :columns="columns"
          ariaLabel="Products"
          v-bind="args"
          @change="(change) => last = change.key + ': ' + change.previous + ' → ' + change.value"
        />
        <p class="text-caption text-medium-emphasis mt-3 mb-0">${note}<span v-if="last"> Last change: {{ last }}</span></p>
      </div>
    `,
  })
}

const meta = {
  title: 'Transitional/MpGridTable',
  component: MpGridTable,
  tags: ['autodocs', 'liquidsky', 'transitional'],
  parameters: {
    docs: {
      description: {
        component: transitionalDocs('Future Maropost edits a record in a drawer and uses tables to read and select (the *Data Table* pattern).')
          + liquidskyDocs('transitional-mpgridtable') + `
### Overview
A table whose cells are edited in place, like a small spreadsheet. Every cell is a field: click it
and type. A change is kept when the cell is left, and Undo takes it back.

- **Header and rows** are the Data Table's (\`component.table.*\`): the same header type, the same row line.
- **A line between columns** is what tells a grid from a table.
- **A cell** has a tighter inset than a table's (\`component.grid.cellPaddingInline\`) and is
  \`control.height\` tall. The cell being edited has a 2px focus ring on its edge.
- **Numbers** are right-aligned in tabular figures; a currency sign or a unit sits muted beside the value.
- **Yes / no** is a checkbox in the middle of its column. **Read-only** columns are muted text.
- **Above the grid:** a search that narrows the rows, and Undo and Redo.

**Use when:** re-skinning a screen of the current app where many rows are edited at once (prices, stock).

**Don't use when:** designing for future Maropost. Read and select in a table (*Patterns › Data
Table*), and edit one record in \`MpDrawerWrapper\`.

### Usage
\`\`\`html
<MpGridTable
  v-model:rows="products"
  :columns="[
    { key: 'id', title: 'ID', readonly: true },
    { key: 'name', title: 'Product name' },
    { key: 'price', title: 'Price', type: 'currency', prefix: '$' },
    { key: 'active', title: 'Active', type: 'boolean' },
  ]"
  ariaLabel="Products"
  @change="save"
/>
\`\`\`

### 🟢 Do's
- **Do** make the identifying column read-only and put it first.
- **Do** save from \`change\`, one change at a time, so Undo has something to take back.

### 🔴 Don'ts
- **Don't** put a status chip, a link or a menu in a cell: a grid's cells are fields.
- **Don't** use it for a few fields of one record. That is a form.

### A11y
- **Provides:** a real table with column headers; every cell's field is named with its column and
  row ("Price, row 2"); Up, Down and Enter move by a row, Left and Right by a cell once the caret
  is at the edge of the text, and read-only columns are skipped; Escape puts back what the cell
  held; a number column refuses anything that is not a number.
- **Consumer must:** pass \`ariaLabel\`, and say in the page when a change could not be saved.
- **Gaps:** the first column is not pinned when the grid is wider than its frame.
        `,
      },
    },
  },
  argTypes: {
    columns: { control: false, description: 'The columns: `{ key, title, type?, readonly?, prefix?, suffix? }`. `type` is text, number, currency or boolean.' },
    rows: { control: false, description: '`v-model:rows`: the records.' },
    itemKey: { control: 'text', description: 'The field of a row that identifies it.' },
    ariaLabel: { control: 'text', description: 'Names the grid: it has no visible title.' },
    searchable: { control: 'boolean', description: 'A search field above the grid.' },
    searchPlaceholder: { control: 'text' },
    history: { control: 'boolean', description: 'Undo and Redo buttons above the grid.' },
    change: { control: false, description: 'Event — one cell changed: `{ row, key, value, previous }`.', table: { category: 'events' } },
  },
} satisfies Meta<typeof MpGridTable>

export default meta
type Story = StoryObj<typeof meta>

/** Text, currency, number and yes / no columns after a read-only ID. Click a cell and type; leave it to keep the change. */
export const Default: Story = {
  render: grid({}, 'Edit a cell, then press Undo.'),
  args: {} as never,
}

/** What sits above the grid: search with Undo and Redo, search alone, or nothing. */
export const Variants: Story = {
  render: () => ({
    components: { MpGridTable },
    setup: () => ({ a: ref(ROWS.slice(0, 2)), b: ref(ROWS.slice(0, 2)), c: ref(ROWS.slice(0, 2)), columns: COLUMNS }),
    template: `
      <div class="d-flex flex-column ga-6">
        <div>
          <div class="text-caption text-medium-emphasis mb-2">search, Undo and Redo (default)</div>
          <MpGridTable v-model:rows="a" :columns="columns" ariaLabel="Products with search and history" />
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">search only: :history="false"</div>
          <MpGridTable v-model:rows="b" :columns="columns" ariaLabel="Products with search" :history="false" />
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">no controls: :searchable="false" :history="false"</div>
          <MpGridTable v-model:rows="c" :columns="columns" ariaLabel="Products, grid only" :searchable="false" :history="false" />
        </div>
      </div>
    `,
  }),
  args: {} as never,
}

/** A cell being edited (the focus ring on its edge), and a search that matches nothing. */
export const States: Story = {
  render: () => ({
    components: { MpGridTable },
    setup: () => ({ a: ref(ROWS.slice(0, 3)), b: ref(ROWS.slice(0, 3)), columns: COLUMNS }),
    template: `
      <div class="d-flex flex-column ga-6">
        <div>
          <div class="text-caption text-medium-emphasis mb-2">a cell in focus</div>
          <MpGridTable v-model:rows="a" :columns="columns" ariaLabel="Products, a cell in focus" class="story-focus" />
        </div>
        <div>
          <div class="text-caption text-medium-emphasis mb-2">a search with no match</div>
          <MpGridTable v-model:rows="b" :columns="columns" ariaLabel="Products, no match" class="story-empty" />
        </div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    await new Promise(resolve => setTimeout(resolve, 400))
    const search = canvasElement.querySelector<HTMLInputElement>('.story-empty .mp-grid-table__search input')
    if (search) {
      search.value = 'tyres'
      search.dispatchEvent(new Event('input', { bubbles: true }))
    }
    canvasElement.querySelector<HTMLInputElement>('.story-focus [data-cell="1:3"]')?.focus()
  },
  args: {} as never,
}
