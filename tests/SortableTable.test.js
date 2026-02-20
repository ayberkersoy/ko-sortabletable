import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SortableTable } from '../src/SortableTable.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeField(name, getValue = (r) => r[name]) {
  return {
    name,
    label: name,
    getFieldValue: getValue,
    getFormatedFieldValue: (r) => String(getValue(r)),
    getFieldValueForExport: (r) => String(getValue(r)),
  };
}

function makeTable(overrides = {}) {
  return new SortableTable({
    fields: [makeField('name'), makeField('age', (r) => r.age)],
    data: [
      { name: 'Alice', age: 30 },
      { name: 'Bob',   age: 25 },
      { name: 'Carol', age: 35 },
    ],
    sortable: true,
    searchable: true,
    pagination: true,
    rowsPerPage: 2,
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Constructor + validation
// ---------------------------------------------------------------------------

describe('constructor', () => {
  it('throws when fields is missing', () => {
    expect(() => new SortableTable({ data: [] })).toThrow();
  });

  it('creates a table with defaults', () => {
    const t = makeTable();
    const s = t.getSnapshot();
    expect(s.sortable).toBe(true);
    expect(s.searchable).toBe(true);
    expect(s.pagination).toBe(true);
    expect(s.rowsPerPage).toBe(2);
    expect(s.currentPage).toBe(0);
    expect(s.searchTerm).toBe('');
    expect(s.sortByFields).toEqual([]);
    expect(s.selectedRows).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// getSnapshot() completeness
// ---------------------------------------------------------------------------

describe('getSnapshot()', () => {
  it('contains all required keys', () => {
    const t = makeTable();
    const s = t.getSnapshot();
    const requiredKeys = [
      'searchable', 'sortable', 'exportable', 'pagination', 'headline',
      'rowOptions', 'multiRowActions', 'headerOptions', 'rowsPerPageSelection',
      'allowRowSelectOnCompleteRow', 'forceRowClick',
      'searchTerm', 'sortByFields', 'currentPage', 'rowsPerPage',
      'selectedRows', 'selectedMultirowAction',
      'fields', 'visibleData', 'filteredData', 'totalPages', 'hasData',
    ];
    for (const key of requiredKeys) {
      expect(s).toHaveProperty(key);
    }
  });

  it('computes hasData correctly', () => {
    const t = makeTable({ data: [] });
    expect(t.getSnapshot().hasData).toBe(false);

    const t2 = makeTable();
    expect(t2.getSnapshot().hasData).toBe(true);
  });

  it('computes totalPages correctly', () => {
    const t = makeTable({ rowsPerPage: 2 });
    // 3 rows / 2 per page = 2 pages
    expect(t.getSnapshot().totalPages).toBe(2);
  });

  it('returns snapshot copies (no external mutation)', () => {
    const t = makeTable();
    const s = t.getSnapshot();
    s.sortByFields.push({ field: 'fake' });
    expect(t.getSnapshot().sortByFields).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Subscription
// ---------------------------------------------------------------------------

describe('subscribe()', () => {
  it('calls listener on state changes', () => {
    const t = makeTable();
    const listener = vi.fn();
    t.subscribe(listener);
    t.setSearchTerm('ali');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('returns an unsubscribe function that stops notifications', () => {
    const t = makeTable();
    const listener = vi.fn();
    const unsub = t.subscribe(listener);
    unsub();
    t.setSearchTerm('ali');
    expect(listener).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// setData
// ---------------------------------------------------------------------------

describe('setData()', () => {
  it('replaces data and resets page', () => {
    const t = makeTable();
    t.setPage(1);
    t.setData([{ name: 'New', age: 99 }]);
    const s = t.getSnapshot();
    expect(s.data).toHaveLength(1);
    expect(s.currentPage).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Sorting
// ---------------------------------------------------------------------------

describe('sortBy()', () => {
  it('sorts ascending on first click', () => {
    const t = makeTable({ pagination: false });
    const field = t.getSnapshot().fields[0]; // name field
    t.sortBy(field);
    const names = t.getSnapshot().visibleData.map((r) => r.name);
    expect(names).toEqual(['Alice', 'Bob', 'Carol']);
  });

  it('toggles to descending on second click', () => {
    const t = makeTable({ pagination: false });
    const field = t.getSnapshot().fields[0];
    t.sortBy(field);
    t.sortBy(field); // second click → desc
    const names = t.getSnapshot().visibleData.map((r) => r.name);
    expect(names).toEqual(['Carol', 'Bob', 'Alice']);
  });

  it('supports multi-column sort with Shift', () => {
    const t = new SortableTable({
      fields: [makeField('department'), makeField('name')],
      data: [
        { department: 'Eng', name: 'Zara' },
        { department: 'HR',  name: 'Anna' },
        { department: 'Eng', name: 'Anna' },
      ],
      sortable: true,
      pagination: false,
    });
    const [deptField, nameField] = t.getSnapshot().fields;
    t.sortBy(deptField);
    t.sortBy(nameField, true); // shift → multi-sort
    // sortBy(deptField) → primary: dept asc
    // sortBy(nameField, shift) → nameField unshifted → primary: name asc, secondary: dept asc
    // So: Anna(Eng), Anna(HR), Zara(Eng)
    const rows = t.getSnapshot().visibleData;
    expect(rows[0]).toEqual({ department: 'Eng', name: 'Anna' });
    expect(rows[1]).toEqual({ department: 'HR',  name: 'Anna' });
    expect(rows[2]).toEqual({ department: 'Eng', name: 'Zara' });
  });

  it('does nothing when sortable is false', () => {
    const t = makeTable({ sortable: false });
    const field = t.getSnapshot().fields[0];
    t.sortBy(field);
    expect(t.getSnapshot().sortByFields).toHaveLength(0);
  });

  it('calls sortByHandler when provided', () => {
    const handler = vi.fn();
    const t = makeTable({ sortByHandler: handler });
    const field = t.getSnapshot().fields[0];
    t.sortBy(field);
    expect(handler).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ field, direction: 'asc' }),
    ]));
  });
});

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------

describe('setSearchTerm()', () => {
  it('does not filter with 1-2 character term', () => {
    const t = makeTable({ pagination: false });
    t.setSearchTerm('al');
    expect(t.getSnapshot().filteredData).toHaveLength(3);
  });

  it('filters by name with 3+ characters', () => {
    const t = makeTable({ pagination: false });
    t.setSearchTerm('ali');
    const names = t.getSnapshot().filteredData.map((r) => r.name);
    expect(names).toEqual(['Alice']);
  });

  it('is case-insensitive', () => {
    const t = makeTable({ pagination: false });
    t.setSearchTerm('BOB');
    expect(t.getSnapshot().filteredData).toHaveLength(1);
    expect(t.getSnapshot().filteredData[0].name).toBe('Bob');
  });

  it('resets currentPage to 0 when filtering', () => {
    const t = makeTable({ rowsPerPage: 1 });
    t.setPage(1);
    t.setSearchTerm('ali');
    expect(t.getSnapshot().currentPage).toBe(0);
  });

  it('calls searchHandler for 0 or 3+ char terms', () => {
    const handler = vi.fn();
    const t = makeTable({ searchHandler: handler });
    t.setSearchTerm('ali');
    expect(handler).toHaveBeenCalledWith('ali');
    t.setSearchTerm('');
    expect(handler).toHaveBeenCalledWith('');
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('does not call searchHandler for 1-2 char terms', () => {
    const handler = vi.fn();
    const t = makeTable({ searchHandler: handler });
    t.setSearchTerm('al');
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('clearSearch()', () => {
  it('resets the search term', () => {
    const t = makeTable();
    t.setSearchTerm('ali');
    t.clearSearch();
    expect(t.getSnapshot().searchTerm).toBe('');
  });
});

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

describe('pagination', () => {
  it('shows correct visibleData for page 0', () => {
    const t = makeTable({ rowsPerPage: 2, pagination: true });
    const names = t.getSnapshot().visibleData.map((r) => r.name);
    expect(names).toHaveLength(2);
  });

  it('shows last row on page 1', () => {
    const t = makeTable({ rowsPerPage: 2, pagination: true });
    t.setPage(1);
    const names = t.getSnapshot().visibleData.map((r) => r.name);
    expect(names).toHaveLength(1);
  });

  it('nextPage() advances page', () => {
    const t = makeTable({ rowsPerPage: 2 });
    t.nextPage();
    expect(t.getSnapshot().currentPage).toBe(1);
  });

  it('prevPage() does not go below 0', () => {
    const t = makeTable({ rowsPerPage: 2 });
    t.prevPage();
    expect(t.getSnapshot().currentPage).toBe(0);
  });

  it('nextPage() does not exceed totalPages-1', () => {
    const t = makeTable({ rowsPerPage: 2 });
    t.nextPage(); // page 1
    t.nextPage(); // should clamp to 1
    expect(t.getSnapshot().currentPage).toBe(1);
  });

  it('setRowsPerPage() updates rowsPerPage and clamps currentPage', () => {
    const t = makeTable({ rowsPerPage: 2 });
    t.setPage(1);
    t.setRowsPerPage(10); // all rows fit → page 0
    expect(t.getSnapshot().rowsPerPage).toBe(10);
    expect(t.getSnapshot().currentPage).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Row selection
// ---------------------------------------------------------------------------

describe('row selection', () => {
  it('toggleRowSelection selects a row', () => {
    const t = makeTable({ multiRowActions: [{ title: 'x', callback: () => {} }] });
    const row = t.getSnapshot().data[0];
    t.toggleRowSelection(row);
    expect(t.isRowSelected(row)).toBe(true);
  });

  it('toggleRowSelection deselects an already-selected row', () => {
    const t = makeTable({ multiRowActions: [{ title: 'x', callback: () => {} }] });
    const row = t.getSnapshot().data[0];
    t.toggleRowSelection(row);
    t.toggleRowSelection(row);
    expect(t.isRowSelected(row)).toBe(false);
  });

  it('toggleSelectAll selects all visible rows', () => {
    const t = makeTable({ rowsPerPage: 10, multiRowActions: [{ title: 'x', callback: () => {} }] });
    t.toggleSelectAll();
    expect(t.getSnapshot().selectedRows).toHaveLength(3);
  });

  it('toggleSelectAll deselects when rows are already selected', () => {
    const t = makeTable({ rowsPerPage: 10, multiRowActions: [{ title: 'x', callback: () => {} }] });
    t.toggleSelectAll();
    t.toggleSelectAll();
    expect(t.getSnapshot().selectedRows).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// getColumnHeaderClass / getRowClass / getCellClass
// ---------------------------------------------------------------------------

describe('CSS class helpers', () => {
  it('getColumnHeaderClass returns "sorting" for unsorted field', () => {
    const t = makeTable();
    const field = t.getSnapshot().fields[0];
    expect(t.getColumnHeaderClass(field)).toBe('sorting');
  });

  it('getColumnHeaderClass returns "sorting_asc" after sort', () => {
    const t = makeTable();
    const field = t.getSnapshot().fields[0];
    t.sortBy(field);
    expect(t.getColumnHeaderClass(field)).toBe('sorting_asc');
  });

  it('getColumnHeaderClass returns "sorting_desc" after double sort', () => {
    const t = makeTable();
    const field = t.getSnapshot().fields[0];
    t.sortBy(field);
    t.sortBy(field);
    expect(t.getColumnHeaderClass(field)).toBe('sorting_desc');
  });

  it('getRowClass includes even/odd', () => {
    const t = makeTable();
    const row = t.getSnapshot().data[0];
    expect(t.getRowClass(row, 0)).toContain('even');
    expect(t.getRowClass(row, 1)).toContain('odd');
  });

  it('getRowClass includes "selected" for selected rows', () => {
    const t = makeTable({ multiRowActions: [{ title: 'x', callback: () => {} }] });
    const row = t.getSnapshot().data[0];
    t.toggleRowSelection(row);
    expect(t.getRowClass(row, 0)).toContain('selected');
  });

  it('getCellClass includes format- prefix from outputFormat', () => {
    const field = { ...makeField('salary'), outputFormat: 'currency' };
    const t = new SortableTable({
      fields: [field],
      data: [{ salary: 1000 }],
    });
    expect(t.getCellClass(field, { salary: 1000 })).toContain('format-currency');
  });
});

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

describe('exportAsCsv()', () => {
  beforeEach(() => {
    // Mock DOM for CSV download
    global.URL = { createObjectURL: vi.fn(() => 'blob:url'), revokeObjectURL: vi.fn() };
    const linkEl = {
      href: '',
      download: '',
      click: vi.fn(),
    };
    const realCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      if (tag === 'a') return linkEl;
      return realCreateElement(tag);
    });
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {});
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('generates CSV with header row', () => {
    const t = makeTable({ pagination: false });
    // Access the private method indirectly via exportAsCsv (observing Blob)
    let blobContent = '';
    global.Blob = class {
      constructor(parts) { blobContent = parts.join(''); }
    };
    t.exportAsCsv('test.csv');
    expect(blobContent).toContain('"name"');
    expect(blobContent).toContain('"age"');
  });

  it('includes all data rows in CSV', () => {
    const t = makeTable({ pagination: false });
    let blobContent = '';
    global.Blob = class {
      constructor(parts) { blobContent = parts.join(''); }
    };
    t.exportAsCsv();
    expect(blobContent).toContain('Alice');
    expect(blobContent).toContain('Bob');
    expect(blobContent).toContain('Carol');
  });

  it('exports only filtered rows when search is active', () => {
    const t = makeTable({ pagination: false });
    t.setSearchTerm('ali');
    let blobContent = '';
    global.Blob = class {
      constructor(parts) { blobContent = parts.join(''); }
    };
    t.exportAsCsv();
    expect(blobContent).toContain('Alice');
    expect(blobContent).not.toContain('Bob');
  });
});

// ---------------------------------------------------------------------------
// Settings persistence (localStorage)
// ---------------------------------------------------------------------------

describe('localStorage persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('dispose() saves settings to localStorage', () => {
    const t = makeTable({ id: 'test-table' });
    t.setSearchTerm('ali');
    t.dispose();
    const stored = JSON.parse(localStorage.getItem('sortabletable-test-table'));
    expect(stored.searchTerm).toBe('ali');
  });

  it('recovers searchTerm from localStorage on init', () => {
    localStorage.setItem('sortabletable-test-table', JSON.stringify({
      searchTerm: 'ali',
      sortByFields: [],
      rowsPerPage: 0,
      currentPageIdx: 0,
    }));
    const t = makeTable({ id: 'test-table' });
    expect(t.getSnapshot().searchTerm).toBe('ali');
  });

  it('recovers sortByFields from localStorage on init', () => {
    const nameField = makeField('name');
    const t1 = new SortableTable({
      id: 'sort-test',
      fields: [nameField],
      data: [{ name: 'A' }, { name: 'B' }],
    });
    t1.sortBy(t1.getSnapshot().fields[0]);
    t1.dispose();

    const t2 = new SortableTable({
      id: 'sort-test',
      fields: [makeField('name')],
      data: [{ name: 'A' }, { name: 'B' }],
    });
    expect(t2.getSnapshot().sortByFields).toHaveLength(1);
    expect(t2.getSnapshot().sortByFields[0].direction).toBe('asc');
  });

  it('does not persist when no id is provided', () => {
    const t = makeTable(); // no id
    t.setSearchTerm('ali');
    t.dispose();
    expect(localStorage.length).toBe(0);
  });

  it('handles invalid JSON in localStorage gracefully', () => {
    localStorage.setItem('sortabletable-broken', 'NOT JSON');
    expect(() => makeTable({ id: 'broken' })).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// External handlers
// ---------------------------------------------------------------------------

describe('external handlers', () => {
  it('sortByHandler bypasses internal sort', () => {
    const handler = vi.fn();
    const t = makeTable({ sortByHandler: handler });
    const field = t.getSnapshot().fields[0];
    t.sortBy(field);
    // data order unchanged (handler takes over)
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('searchHandler is called for valid search terms', () => {
    const handler = vi.fn();
    const t = makeTable({ searchHandler: handler });
    t.setSearchTerm('ali');
    expect(handler).toHaveBeenCalledWith('ali');
  });
});

// ---------------------------------------------------------------------------
// dispose()
// ---------------------------------------------------------------------------

describe('dispose()', () => {
  it('removes all listeners', () => {
    const t = makeTable();
    const listener = vi.fn();
    t.subscribe(listener);
    t.dispose();
    t.setData([]);  // Would notify if listeners remain
    expect(listener).not.toHaveBeenCalled();
  });
});
