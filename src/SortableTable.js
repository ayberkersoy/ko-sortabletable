export class SortableTable {
  #config;
  #state;
  #listeners;
  #trClassCalculators;
  #tdClassCalculators;

  constructor(params = {}) {
    if (!params.fields) throw new Error('SortableTable: "fields" is required');

    this.#config = {
      id: params.id || null,
      headline: params.headline || '',
      sortable: params.sortable !== false,
      searchable: params.searchable || false,
      exportable: params.exportable || false,
      pagination: params.pagination || false,
      rowOptions: params.rowOptions || [],
      multiRowActions: params.multiRowActions || [],
      headerOptions: params.headerOptions || [],
      rowsPerPageSelection: params.rowsPerPageSelection || [25, 50, 100, 250],
      allowRowSelectOnCompleteRow:
        params.allowRowSelectOnCompleteRow !== false,
      forceRowClick: params.forceRowClick || false,
      columnDelimiter: params.columnDelimiter || ';',
      columnWrapper:
        params.columnWrapper !== undefined ? params.columnWrapper : '"',
      rowDelimiter: params.rowDelimiter || '\n',
      sortByHandler: params.sortByHandler || null,
      searchHandler: params.searchHandler || null,
    };

    this.#state = {
      data: params.data || [],
      fields: params.fields || [],
      searchTerm: params.searchterm || '',
      sortByFields: params.sorting || [],
      currentPage: 0,
      rowsPerPage: params.rowsPerPage || 0,
      selectedRows: [],
      selectedMultirowAction:
        this.#config.multiRowActions.length === 1
          ? this.#config.multiRowActions[0]
          : null,
    };

    this.#listeners = [];
    this.#trClassCalculators = params.trClassCalculators
      ? [...params.trClassCalculators]
      : [];
    this.#tdClassCalculators = params.tdClassCalculators
      ? [...params.tdClassCalculators]
      : [];

    this.#gatherCssCalculatorsFromFields();
    this.#recoverSettings();
  }

  // ---------------------------------------------------------------------------
  // Subscription
  // ---------------------------------------------------------------------------

  subscribe(fn) {
    this.#listeners.push(fn);
    return () => {
      this.#listeners = this.#listeners.filter((l) => l !== fn);
    };
  }

  #notify() {
    for (const fn of this.#listeners) fn();
  }

  // ---------------------------------------------------------------------------
  // Public API — data
  // ---------------------------------------------------------------------------

  setData(arr) {
    this.#state.data = arr;
    this.#state.currentPage = 0;
    this.#notify();
  }

  // ---------------------------------------------------------------------------
  // Public API — sorting
  // ---------------------------------------------------------------------------

  sortBy(field, shiftKey = false) {
    if (!this.#config.sortable) return;

    let sortByFields = [...this.#state.sortByFields];
    const found = sortByFields.find((f) => f.field === field);

    if (shiftKey) {
      if (!found) sortByFields.unshift({ field, direction: 'asc' });
    } else {
      sortByFields = found ? [found] : [{ field, direction: 'asc' }];
    }

    if (found) {
      found.direction = found.direction === 'asc' ? 'desc' : 'asc';
    }

    this.#state.sortByFields = sortByFields;

    if (this.#config.sortByHandler) {
      this.#config.sortByHandler(sortByFields);
    }

    this.#notify();
  }

  // ---------------------------------------------------------------------------
  // Public API — search
  // ---------------------------------------------------------------------------

  setSearchTerm(term) {
    this.#state.searchTerm = term;
    this.#state.currentPage = 0;

    if (
      (term.length === 0 || term.length > 2) &&
      this.#config.searchHandler
    ) {
      this.#config.searchHandler(term);
    }

    this.#notify();
  }

  clearSearch() {
    this.setSearchTerm('');
  }

  // ---------------------------------------------------------------------------
  // Public API — pagination
  // ---------------------------------------------------------------------------

  setPage(idx) {
    const totalPages = this.#computeTotalPages(this.#computeFilteredAndSorted());
    if (idx < 0) idx = 0;
    if (idx >= totalPages) idx = Math.max(0, totalPages - 1);
    this.#state.currentPage = idx;
    this.#notify();
  }

  nextPage() {
    this.setPage(this.#state.currentPage + 1);
  }

  prevPage() {
    this.setPage(this.#state.currentPage - 1);
  }

  setRowsPerPage(n) {
    this.#state.rowsPerPage = n;
    this.setPage(this.#state.currentPage);
  }

  // ---------------------------------------------------------------------------
  // Public API — row selection
  // ---------------------------------------------------------------------------

  toggleRowSelection(row) {
    const sr = [...this.#state.selectedRows];
    const idx = sr.indexOf(row);
    if (idx === -1) {
      sr.push(row);
    } else {
      sr.splice(idx, 1);
    }
    this.#state.selectedRows = sr;
    this.#notify();
  }

  toggleSelectAll() {
    const visible = this.#computeVisibleData(this.#computeFilteredAndSorted());
    if (this.#state.selectedRows.length > 0) {
      this.#state.selectedRows = [];
    } else {
      this.#state.selectedRows = [...visible];
    }
    this.#notify();
  }

  handleRowClick(row, event) {
    const { rowOptions, forceRowClick, multiRowActions, allowRowSelectOnCompleteRow } =
      this.#config;
    const hasMultirow = multiRowActions.length > 0;

    if (rowOptions.length > 0 && forceRowClick) {
      rowOptions[0].callback(row, event);
    } else if (hasMultirow && allowRowSelectOnCompleteRow) {
      this.toggleRowSelection(row);
    }
  }

  isRowSelected(row) {
    return this.#state.selectedRows.includes(row);
  }

  // ---------------------------------------------------------------------------
  // Public API — bulk actions
  // ---------------------------------------------------------------------------

  setMultirowAction(action) {
    this.#state.selectedMultirowAction = action;
    this.#notify();
  }

  async executeMultirowAction() {
    const { selectedRows, selectedMultirowAction } = this.#state;
    if (
      selectedRows.length === 0 ||
      !selectedMultirowAction ||
      !selectedMultirowAction.callback
    ) {
      return;
    }

    try {
      await selectedMultirowAction.callback(selectedRows);
      this.#state.selectedRows = [];
      this.#notify();
    } catch (e) {
      console.error('executeMultirowAction failed:', e);
    }
  }

  // ---------------------------------------------------------------------------
  // Public API — CSS helpers
  // ---------------------------------------------------------------------------

  getColumnHeaderClass(field) {
    if (!this.#config.sortable) return '';
    const found = this.#state.sortByFields.find((f) => f.field === field);
    return found ? `sorting_${found.direction}` : 'sorting';
  }

  getRowClass(row, index) {
    const { rowOptions, forceRowClick, multiRowActions } = this.#config;
    const hasMultirow = multiRowActions.length > 0;

    let c = index % 2 === 0 ? 'even ' : 'odd ';

    if (rowOptions.length === 0) c += 'no-options ';
    else if (rowOptions.length === 1) c += 'single-option ';
    else c += 'multiple-options ';

    if (hasMultirow) c += 'selectable ';
    if (rowOptions.length === 1 || forceRowClick) c += 'clickable ';

    for (const calc of this.#trClassCalculators) {
      c += calc(row, index) + ' ';
    }

    if (this.#state.selectedRows.includes(row)) c += 'selected ';

    return c.trim();
  }

  getCellClass(field, row) {
    let c = field.outputFormat ? `format-${field.outputFormat} ` : '';
    for (const calc of this.#tdClassCalculators) {
      c += calc(field, row) + ' ';
    }
    return c.trim();
  }

  // ---------------------------------------------------------------------------
  // Public API — CSV export
  // ---------------------------------------------------------------------------

  exportAsCsv(filename = 'data.csv') {
    const csvString = this.#generateCSVString();
    const blob = new Blob([csvString], { type: 'text/csv' });
    const link = document.createElement('a');
    document.body.appendChild(link);
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  }

  // ---------------------------------------------------------------------------
  // Public API — snapshot
  // ---------------------------------------------------------------------------

  getSnapshot() {
    const filteredData = this.#computeFilteredAndSorted();
    const visibleData = this.#computeVisibleData(filteredData);
    const totalPages = this.#computeTotalPages(filteredData);

    const {
      headline, sortable, searchable, exportable, pagination,
      rowOptions, multiRowActions, headerOptions, rowsPerPageSelection,
      allowRowSelectOnCompleteRow, forceRowClick,
    } = this.#config;

    const {
      searchTerm, sortByFields, currentPage, rowsPerPage,
      selectedRows, selectedMultirowAction, fields, data,
    } = this.#state;

    return {
      // config flags
      headline, sortable, searchable, exportable, pagination,
      rowOptions, multiRowActions, headerOptions, rowsPerPageSelection,
      allowRowSelectOnCompleteRow, forceRowClick,
      // state
      searchTerm,
      sortByFields: [...sortByFields],
      currentPage,
      rowsPerPage,
      selectedRows: [...selectedRows],
      selectedMultirowAction,
      // computed
      fields,
      data,
      visibleData,
      filteredData,
      totalPages,
      hasData: data.length > 0,
    };
  }

  // ---------------------------------------------------------------------------
  // Public API — lifecycle
  // ---------------------------------------------------------------------------

  dispose() {
    this.#persistSettings();
    this.#listeners = [];
  }

  // ---------------------------------------------------------------------------
  // Private — filtering & sorting
  // ---------------------------------------------------------------------------

  #computeFilteredAndSorted() {
    let rows = [...this.#state.data];

    const { searchTerm, sortByFields } = this.#state;

    if (!this.#config.searchHandler && searchTerm.length > 2) {
      rows = this.#filterRows(rows, searchTerm);
    }

    if (sortByFields.length > 0 && !this.#config.sortByHandler) {
      rows = this.#sortRows(rows, sortByFields);
    }

    return rows;
  }

  #filterRows(rows, searchTerm) {
    const term = searchTerm.toLocaleLowerCase();
    const fields = this.#state.fields;

    return rows.filter((row) => {
      return fields.some((field) => {
        const formatted = (field.getFormatedFieldValue
          ? field.getFormatedFieldValue(row)
          : '') ?? '';
        const raw = (field.getFieldValue ? field.getFieldValue(row) : '') ?? '';
        return (
          formatted.toString().toLocaleLowerCase().includes(term) ||
          raw.toString().toLocaleLowerCase().includes(term)
        );
      });
    });
  }

  #sortRows(rows, sortByFields) {
    return [...rows].sort((a, b) => {
      for (const { field, direction } of sortByFields) {
        let va = field.getFieldValue ? field.getFieldValue(a) : '';
        let vb = field.getFieldValue ? field.getFieldValue(b) : '';

        if (typeof va === 'string') va = va.toLowerCase();
        if (typeof vb === 'string') vb = vb.toLowerCase();

        let cmp = 0;
        if (va < vb) cmp = -1;
        else if (va > vb) cmp = 1;

        if (cmp !== 0) return direction === 'asc' ? cmp : -cmp;
      }
      return 0;
    });
  }

  #computeVisibleData(filtered) {
    const { pagination, rowsPerPage: rpp } = this.#config;
    const rppState = this.#state.rowsPerPage;
    const effectiveRpp = rppState || rpp;

    if (this.#config.pagination && effectiveRpp > 0) {
      const start = this.#state.currentPage * effectiveRpp;
      return filtered.slice(start, start + effectiveRpp);
    }

    return filtered;
  }

  #computeTotalPages(filtered) {
    const rpp = this.#state.rowsPerPage;
    if (!this.#config.pagination || rpp <= 0) return 0;
    return Math.ceil(filtered.length / rpp);
  }

  // ---------------------------------------------------------------------------
  // Private — CSS calculators from fields
  // ---------------------------------------------------------------------------

  #gatherCssCalculatorsFromFields() {
    for (const field of this.#state.fields) {
      if (field.trClassCalculator)
        this.#trClassCalculators.push(field.trClassCalculator);
      if (field.tdClassCalculator)
        this.#tdClassCalculators.push(field.tdClassCalculator);
    }
  }

  // ---------------------------------------------------------------------------
  // Private — CSV generation
  // ---------------------------------------------------------------------------

  #generateCSVString() {
    const { columnDelimiter, columnWrapper, rowDelimiter } = this.#config;
    const fields = this.#state.fields;
    const filtered = this.#computeFilteredAndSorted();

    const wrap = (val) => `${columnWrapper}${val}${columnWrapper}`;

    const header = fields
      .map((f) => wrap(this.#stripHtml(f.label ?? '')))
      .join(columnDelimiter);

    const rows = filtered
      .map((row) =>
        fields
          .map((f) =>
            wrap(
              f.getFieldValueForExport
                ? f.getFieldValueForExport(row)
                : f.getFieldValue
                ? f.getFieldValue(row)
                : ''
            )
          )
          .join(columnDelimiter)
      )
      .join(rowDelimiter);

    return header + rowDelimiter + rows;
  }

  #stripHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  // ---------------------------------------------------------------------------
  // Private — settings persistence (localStorage)
  // ---------------------------------------------------------------------------

  #getSettingsId() {
    return this.#config.id ? `sortabletable-${this.#config.id}` : null;
  }

  #persistSettings() {
    const id = this.#getSettingsId();
    if (!id) return;

    const { searchTerm, sortByFields, rowsPerPage, currentPage } = this.#state;
    const serialized = JSON.stringify({
      searchTerm,
      sortByFields,
      rowsPerPage,
      currentPageIdx: currentPage,
    });

    try {
      localStorage.setItem(id, serialized);
    } catch (e) {
      // ignore storage errors
    }
  }

  #recoverSettings() {
    const id = this.#getSettingsId();
    if (!id) return;

    let stored;
    try {
      stored = JSON.parse(localStorage.getItem(id));
    } catch (e) {
      return;
    }

    if (!stored) return;

    if (stored.searchTerm) this.#state.searchTerm = stored.searchTerm;
    if (stored.rowsPerPage) this.#state.rowsPerPage = stored.rowsPerPage;
    if (stored.currentPageIdx) {
      const filteredLen = this.#computeFilteredAndSorted().length;
      const rpp = this.#state.rowsPerPage;
      const totalPages = rpp > 0 ? Math.ceil(filteredLen / rpp) : 0;
      const idx = stored.currentPageIdx;
      this.#state.currentPage =
        idx >= 0 && idx < totalPages ? idx : 0;
    }
    if (stored.sortByFields && Array.isArray(stored.sortByFields)) {
      const recovered = stored.sortByFields
        .map((sf) => {
          const field = this.#state.fields.find(
            (f) => f.name === sf.field?.name
          );
          return field ? { field, direction: sf.direction } : null;
        })
        .filter(Boolean);
      this.#state.sortByFields = recovered;
    }
  }
}
