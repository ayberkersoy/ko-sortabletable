# @low-res/sortabletable

A headless, framework-agnostic table model with sorting, filtering, pagination, row selection, bulk actions, and CSV export. Zero runtime dependencies.

The core (`SortableTable`) is pure ES6 — it manages state and notifies subscribers when something changes. You bring your own UI. A ready-to-use **Svelte 5** demo component is included in `demo/` as a reference implementation.

---

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Constructor Options](#constructor-options)
- [Field Definition](#field-definition)
- [Public API](#public-api)
  - [Data](#data)
  - [Sorting](#sorting)
  - [Search / Filtering](#search--filtering)
  - [Pagination](#pagination)
  - [Row Selection](#row-selection)
  - [Bulk Actions](#bulk-actions)
  - [CSS Helpers](#css-helpers)
  - [CSV Export](#csv-export)
  - [Snapshot](#snapshot)
  - [Lifecycle](#lifecycle)
- [Subscription Pattern](#subscription-pattern)
- [Snapshot Reference](#snapshot-reference)
- [Settings Persistence](#settings-persistence)
- [External Handlers](#external-handlers)
- [Svelte 5 Integration](#svelte-5-integration)
- [Vanilla JS Integration](#vanilla-js-integration)
- [Running the Demo](#running-the-demo)

---

## Installation

```bash
npm install @low-res/sortabletable
```

Or directly from GitHub:

```bash
npm install github:low-res/ko-sortabletable#es6rework
```

---

## Quick Start

```js
import { SortableTable } from '@low-res/sortabletable';

const fields = [
  {
    name: 'name',
    label: 'Name',
    getFieldValue: (row) => row.name,
    getFormatedFieldValue: (row) => row.name,
    getFieldValueForExport: (row) => row.name,
  },
  {
    name: 'age',
    label: 'Age',
    getFieldValue: (row) => row.age,
    getFormatedFieldValue: (row) => `${row.age} yrs`,
    getFieldValueForExport: (row) => String(row.age),
  },
];

const table = new SortableTable({
  fields,
  data: [
    { name: 'Alice', age: 30 },
    { name: 'Bob',   age: 25 },
    { name: 'Carol', age: 35 },
  ],
  sortable: true,
  searchable: true,
  pagination: true,
  rowsPerPage: 10,
});

const unsubscribe = table.subscribe(() => {
  const snapshot = table.getSnapshot();
  render(snapshot); // your render function
});
```

---

## Constructor Options

```js
new SortableTable(options)
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `fields` | `Field[]` | **required** | Column definitions (see [Field Definition](#field-definition)) |
| `data` | `object[]` | `[]` | Initial data array |
| `id` | `string` | `null` | Unique ID for [settings persistence](#settings-persistence) |
| `headline` | `string` | `''` | Table headline/title |
| `sortable` | `boolean` | `true` | Enable column sorting |
| `searchable` | `boolean` | `false` | Show search input |
| `exportable` | `boolean` | `false` | Enable CSV export |
| `pagination` | `boolean` | `false` | Enable pagination |
| `rowsPerPage` | `number` | `0` | Initial rows per page (requires `pagination: true`) |
| `rowsPerPageSelection` | `number[]` | `[25, 50, 100, 250]` | Options for rows-per-page selector |
| `sorting` | `SortEntry[]` | `[]` | Initial sort state, e.g. `[{ field, direction: 'asc' }]` |
| `searchterm` | `string` | `''` | Initial search term |
| `rowOptions` | `Action[]` | `[]` | Per-row action buttons |
| `multiRowActions` | `Action[]` | `[]` | Bulk actions for selected rows |
| `headerOptions` | `Action[]` | `[]` | Table-wide action buttons (e.g. in a toolbar) |
| `allowRowSelectOnCompleteRow` | `boolean` | `true` | Clicking the row toggles selection (when multiRowActions active) |
| `forceRowClick` | `boolean` | `false` | Always execute `rowOptions[0]` on row click |
| `trClassCalculators` | `Function[]` | `[]` | Additional row CSS class functions `(row, index) => string` |
| `tdClassCalculators` | `Function[]` | `[]` | Additional cell CSS class functions `(field, row) => string` |
| `columnDelimiter` | `string` | `';'` | CSV column delimiter |
| `columnWrapper` | `string` | `'"'` | CSV value wrapper character |
| `rowDelimiter` | `string` | `'\n'` | CSV row delimiter |
| `sortByHandler` | `Function` | `null` | [External sort handler](#external-handlers) |
| `searchHandler` | `Function` | `null` | [External search handler](#external-handlers) |

---

## Field Definition

Fields are plain objects. No special class is required — duck typing is used.

```js
const field = {
  // Required
  name: 'salary',                              // Unique field identifier
  label: 'Salary',                             // Column header label
  getFieldValue: (row) => row.salary,          // Raw value (used for sorting & search)
  getFormatedFieldValue: (row) =>              // Display value (used for search & rendering)
    new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(row.salary),
  getFieldValueForExport: (row) =>             // Value used in CSV export
    String(row.salary),

  // Optional
  outputFormat: 'currency',                   // Adds CSS class "format-currency" to cells
  renderRaw: true,                             // Render getFormatedFieldValue() as HTML (use with care!)
  trClassCalculator: (row, index) => '',       // Extra row CSS class for this field
  tdClassCalculator: (field, row) => '',       // Extra cell CSS class for this field
};
```

**`getFieldValue`** should return a raw, comparable value (number, string, Date) — used for sorting and as a fallback in search.

**`getFormatedFieldValue`** should return a human-readable string — used for rendering and as the primary search target. If `renderRaw` is `true`, the return value is injected as HTML.

**`getFieldValueForExport`** should return a plain string suitable for CSV.

### Example: currency field

```js
const fmt = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

{
  name: 'salary',
  label: 'Salary',
  outputFormat: 'currency',
  getFieldValue: (row) => row.salary,
  getFormatedFieldValue: (row) => fmt.format(row.salary),
  getFieldValueForExport: (row) => String(row.salary),
}
```

### Example: boolean field with HTML badge

```js
{
  name: 'active',
  label: 'Active',
  renderRaw: true,
  getFieldValue: (row) => row.active,
  getFormatedFieldValue: (row) =>
    row.active
      ? '<span class="badge green">Yes</span>'
      : '<span class="badge red">No</span>',
  getFieldValueForExport: (row) => (row.active ? 'Yes' : 'No'),
}
```

> **Security note:** When using `renderRaw: true`, you are responsible for sanitizing the HTML returned by `getFormatedFieldValue`. Consider using [DOMPurify](https://github.com/cure53/DOMPurify) if the content comes from user input.

---

## Public API

### Data

#### `setData(rows: object[]): void`

Replaces the table's data. Resets `currentPage` to 0.

```js
table.setData(await fetchEmployees());
```

---

### Sorting

#### `sortBy(field: Field, shiftKey?: boolean): void`

Sorts the table by the given field.

- First call → sorts ascending
- Second call on the same field → toggles to descending
- With `shiftKey: true` → adds the field as an additional sort key (multi-column sort). The new field becomes the primary sort key.

```js
table.sortBy(fields[0]);             // sort by first column ascending
table.sortBy(fields[0]);             // toggle to descending
table.sortBy(fields[1], true);       // add second column as primary sort
```

If a `sortByHandler` is configured, it is called with the current sort state and internal sorting is skipped (useful for server-side sorting).

---

### Search / Filtering

#### `setSearchTerm(term: string): void`

Sets the search term. Filtering is applied when the term is **longer than 2 characters**. An empty string clears the filter. The current page is reset to 0 on every change.

The search checks both `getFormatedFieldValue()` and `getFieldValue()` across all fields (case-insensitive).

```js
table.setSearchTerm('alice');
```

#### `clearSearch(): void`

Resets the search term to `''`.

```js
table.clearSearch();
```

If a `searchHandler` is configured, it is called for terms of length 0 or > 2, and internal filtering is skipped.

---

### Pagination

Pagination requires `pagination: true` and `rowsPerPage > 0`.

#### `setPage(index: number): void`

Navigates to a specific page (0-based). Clamps to valid range.

#### `nextPage(): void` / `prevPage(): void`

Move one page forward or backward. Clamped — won't go out of bounds.

#### `setRowsPerPage(n: number): void`

Changes how many rows are shown per page. Re-clamps the current page.

```js
table.setRowsPerPage(25);
table.nextPage();
table.setPage(0);
```

---

### Row Selection

Row selection requires `multiRowActions` to be configured.

#### `toggleRowSelection(row: object): void`

Selects or deselects a single row.

#### `toggleSelectAll(): void`

If any rows are selected → deselects all. Otherwise → selects all currently visible rows.

#### `isRowSelected(row: object): boolean`

Returns `true` if the given row object is currently selected.

#### `handleRowClick(row: object, event: Event): void`

Convenience handler for row click events. Behavior:
- If `forceRowClick: true` and `rowOptions` exist → executes `rowOptions[0].callback`
- If `multiRowActions` exist and `allowRowSelectOnCompleteRow: true` → toggles row selection

```js
// In your template:
tr.addEventListener('click', (e) => table.handleRowClick(row, e));
```

---

### Bulk Actions

#### `setMultirowAction(action: Action | null): void`

Sets the currently selected bulk action.

#### `executeMultirowAction(): Promise<void>`

Executes the selected bulk action with the currently selected rows as argument. If the callback returns a Promise, the selection is cleared after it resolves. Errors are caught and logged.

```js
const multiRowActions = [
  {
    title: 'Delete selected',
    callback: async (rows) => {
      await api.deleteMany(rows.map(r => r.id));
      table.setData(await api.fetchAll());
    },
  },
];
```

---

### CSS Helpers

These methods are intended to be called from your render/template code to compute CSS class strings.

#### `getColumnHeaderClass(field: Field): string`

Returns one of:
- `'sorting'` — field is not the current sort key
- `'sorting_asc'` — field is sorted ascending
- `'sorting_desc'` — field is sorted descending

#### `getRowClass(row: object, index: number): string`

Returns a space-separated class string including:

| Class | Condition |
|-------|-----------|
| `even` / `odd` | Alternating rows |
| `no-options` | No `rowOptions` defined |
| `single-option` | Exactly one `rowOption` |
| `multiple-options` | More than one `rowOption` |
| `selectable` | `multiRowActions` are configured |
| `clickable` | Single `rowOption` or `forceRowClick: true` |
| `selected` | Row is currently selected |
| *(custom)* | From `trClassCalculators` (field-level or global) |

#### `getCellClass(field: Field, row: object): string`

Returns a space-separated class string including:
- `format-{outputFormat}` if `field.outputFormat` is set
- Any additional classes from `tdClassCalculators`

---

### CSV Export

#### `exportAsCsv(filename?: string): void`

Generates a CSV from the currently **filtered and sorted** data (not just the visible page) and triggers a browser download.

- Default filename: `'data.csv'`
- Uses `getFieldValueForExport()` for cell values
- Uses `field.label` for headers
- Respects `columnDelimiter`, `columnWrapper`, `rowDelimiter` constructor options

```js
table.exportAsCsv('employees-2025.csv');
```

---

### Snapshot

#### `getSnapshot(): Snapshot`

Returns the current state as a plain object. Call this after each subscription notification to get data for rendering. See [Snapshot Reference](#snapshot-reference) for the full shape.

```js
const unsubscribe = table.subscribe(() => {
  const s = table.getSnapshot();
  // use s.visibleData, s.totalPages, s.searchTerm, etc.
});
```

---

### Lifecycle

#### `dispose(): void`

- Persists current settings to `localStorage` (if `id` is set)
- Removes all subscribers

Call this when the table is unmounted to avoid memory leaks and save state.

---

## Subscription Pattern

`SortableTable` uses a simple publish/subscribe model. Register a callback that is called whenever the table state changes. The callback receives no arguments — call `getSnapshot()` to read the current state.

```js
const table = new SortableTable({ ... });

// Subscribe — returns an unsubscribe function
const unsubscribe = table.subscribe(() => {
  renderTable(table.getSnapshot());
});

// Later, clean up
unsubscribe();
// or
table.dispose();
```

Multiple subscribers are supported. Each returns its own unsubscribe function.

---

## Snapshot Reference

`table.getSnapshot()` returns an object with the following properties:

### Config (static, set at construction)

| Key | Type | Description |
|-----|------|-------------|
| `headline` | `string` | Table headline |
| `sortable` | `boolean` | Sorting enabled |
| `searchable` | `boolean` | Search enabled |
| `exportable` | `boolean` | CSV export enabled |
| `pagination` | `boolean` | Pagination enabled |
| `rowOptions` | `Action[]` | Per-row action definitions |
| `multiRowActions` | `Action[]` | Bulk action definitions |
| `headerOptions` | `Action[]` | Toolbar action definitions |
| `rowsPerPageSelection` | `number[]` | Available page size options |
| `allowRowSelectOnCompleteRow` | `boolean` | Row click toggles selection |
| `forceRowClick` | `boolean` | Row click executes first rowOption |

### State (changes over time)

| Key | Type | Description |
|-----|------|-------------|
| `searchTerm` | `string` | Current search term |
| `sortByFields` | `SortEntry[]` | Active sort columns: `[{ field, direction }]` |
| `currentPage` | `number` | Current page index (0-based) |
| `rowsPerPage` | `number` | Current rows per page |
| `selectedRows` | `object[]` | Currently selected row objects |
| `selectedMultirowAction` | `Action \| null` | Currently chosen bulk action |

### Computed

| Key | Type | Description |
|-----|------|-------------|
| `fields` | `Field[]` | The field definitions |
| `data` | `object[]` | The full unfiltered data |
| `filteredData` | `object[]` | Data after search and sort |
| `visibleData` | `object[]` | Data after pagination (what to render) |
| `totalPages` | `number` | Total number of pages |
| `hasData` | `boolean` | `data.length > 0` |

---

## Settings Persistence

When a table is created with an `id`, the following settings are automatically saved to `localStorage` on `dispose()` and restored on the next construction with the same `id`:

- `searchTerm`
- `sortByFields` (matched by field `name`)
- `rowsPerPage`
- `currentPage`

```js
// Settings are saved here:
localStorage.getItem('sortabletable-my-table-id');

const table = new SortableTable({
  id: 'my-table-id',
  fields,
  data,
  // ... other options
});

// On unmount:
table.dispose(); // saves settings
```

---

## External Handlers

By default, sorting and filtering happen internally. You can take over both for server-side operations.

### `sortByHandler(sortByFields: SortEntry[]): void`

When provided, internal sorting is **skipped**. The handler is called with the current sort state whenever `sortBy()` is called. You are responsible for fetching/sorting data and calling `setData()`.

```js
const table = new SortableTable({
  fields,
  data: [],
  sortByHandler: async (sortFields) => {
    const sorted = await api.fetch({ sort: sortFields });
    table.setData(sorted);
  },
});
```

### `searchHandler(term: string): void`

When provided, internal filtering is **skipped**. Called when the search term is empty (`''`) or longer than 2 characters. You are responsible for fetching filtered data and calling `setData()`.

```js
const table = new SortableTable({
  fields,
  data: [],
  searchHandler: async (term) => {
    const results = await api.search(term);
    table.setData(results);
  },
});
```

---

## Svelte 5 Integration

The `demo/DataTable.svelte` component shows a complete, styled Svelte 5 integration. The key pattern:

```svelte
<script>
  import { SortableTable } from '@low-res/sortabletable';

  let { table } = $props();

  // Use $state.raw() to prevent Svelte from deep-proxying the snapshot.
  // This is important: field object identity must be preserved for
  // sorting comparisons (===) to work correctly.
  let snapshot = $state.raw(table.getSnapshot());

  $effect(() => {
    return table.subscribe(() => {
      snapshot = table.getSnapshot();
    });
  });
</script>

{#each snapshot.visibleData as row, i}
  <tr class={table.getRowClass(row, i)}>
    {#each snapshot.fields as field}
      <td class={table.getCellClass(field, row)}>
        {field.getFormatedFieldValue(row)}
      </td>
    {/each}
  </tr>
{/each}
```

> **Important:** Use `$state.raw()` instead of `$state()` for the snapshot. Svelte 5's deep proxy wraps field objects, which breaks the `===` identity checks used internally for sort state lookup. `$state.raw()` keeps the snapshot unproxied while still triggering re-renders when the reference changes.

Creating the table instance in the parent component:

```svelte
<script>
  import DataTable from './DataTable.svelte';
  import { SortableTable } from '@low-res/sortabletable';
  import { onDestroy } from 'svelte';

  const table = new SortableTable({
    fields: [...],
    data: [...],
    sortable: true,
    searchable: true,
    pagination: true,
    rowsPerPage: 25,
  });

  onDestroy(() => table.dispose());
</script>

<DataTable {table} />
```

---

## Vanilla JS Integration

No framework required. Subscribe to changes and re-render the DOM manually:

```js
import { SortableTable } from '@low-res/sortabletable';

const table = new SortableTable({
  fields,
  data,
  sortable: true,
  searchable: true,
  pagination: true,
  rowsPerPage: 10,
});

function render() {
  const { visibleData, fields, totalPages, currentPage, searchTerm } =
    table.getSnapshot();

  document.querySelector('tbody').innerHTML = visibleData
    .map(
      (row) => `
      <tr>
        ${fields.map((f) => `<td>${f.getFormatedFieldValue(row)}</td>`).join('')}
      </tr>`
    )
    .join('');

  document.querySelector('#page-info').textContent =
    `Page ${currentPage + 1} of ${totalPages}`;
}

table.subscribe(render);
render(); // initial render

// Wire up controls
document.querySelector('#search').addEventListener('input', (e) => {
  table.setSearchTerm(e.target.value);
});

document.querySelector('#prev').addEventListener('click', () => table.prevPage());
document.querySelector('#next').addEventListener('click', () => table.nextPage());

document.querySelectorAll('th[data-field]').forEach((th) => {
  const field = fields.find((f) => f.name === th.dataset.field);
  th.addEventListener('click', (e) => table.sortBy(field, e.shiftKey));
});
```

---

## Running the Demo

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173/`. The demo shows 52 employees with all features enabled: sorting, search, pagination, row selection, bulk actions, per-row actions, and CSV export.

```bash
npm test    # run Vitest test suite (48 tests)
npm run build  # build library to dist/
```
