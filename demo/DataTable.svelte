<script>
  let { table } = $props();
  let snapshot = $state.raw(table.getSnapshot());

  $effect(() => {
    return table.subscribe(() => {
      snapshot = table.getSnapshot();
    });
  });

  function handleSort(field, event) {
    table.sortBy(field, event.shiftKey);
  }

  function handleSearch(event) {
    table.setSearchTerm(event.target.value);
  }
</script>

<div class="sortable-table">
  {#if snapshot.headline}
    <h2 class="headline">{snapshot.headline}</h2>
  {/if}

  <!-- Header bar: search + actions -->
  <div class="table-header-bar">
    {#if snapshot.searchable}
      <div class="search-wrapper">
        <input
          class="search-input"
          type="text"
          placeholder="Search..."
          value={snapshot.searchTerm}
          oninput={handleSearch}
        />
        {#if snapshot.searchTerm}
          <button class="clear-search" onclick={() => table.clearSearch()}>×</button>
        {/if}
      </div>
    {/if}

    <div class="header-actions">
      {#if snapshot.exportable}
        <button class="btn btn-export" onclick={() => table.exportAsCsv()}>
          Export CSV
        </button>
      {/if}
      {#each snapshot.headerOptions as opt}
        <button class="btn" onclick={() => opt.callback()}>{opt.label ?? opt.title}</button>
      {/each}
    </div>
  </div>

  <!-- Multi-row actions bar -->
  {#if snapshot.multiRowActions.length > 0}
    <div class="multirow-bar">
      <select
        class="multirow-select"
        onchange={(e) => {
          const action = snapshot.multiRowActions.find(
            (a) => (a.title ?? a.label) === e.target.value
          );
          table.setMultirowAction(action ?? null);
        }}
      >
        {#if snapshot.multiRowActions.length > 1}
          <option value="">— select action —</option>
        {/if}
        {#each snapshot.multiRowActions as action}
          <option
            value={action.title ?? action.label}
            selected={snapshot.selectedMultirowAction === action}
          >
            {action.title ?? action.label}
          </option>
        {/each}
      </select>
      <button
        class="btn btn-execute"
        disabled={!snapshot.selectedMultirowAction || snapshot.selectedRows.length === 0}
        onclick={() => table.executeMultirowAction()}
      >
        Execute ({snapshot.selectedRows.length})
      </button>
    </div>
  {/if}

  <!-- Table -->
  {#if snapshot.hasData}
    <div class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            {#if snapshot.multiRowActions.length > 0}
              <th class="col-checkbox">
                <input
                  type="checkbox"
                  checked={snapshot.selectedRows.length === snapshot.visibleData.length && snapshot.visibleData.length > 0}
                  onchange={() => table.toggleSelectAll()}
                />
              </th>
            {/if}

            {#each snapshot.fields as field}
              <th
                class={snapshot.sortable ? table.getColumnHeaderClass(field) : ''}
                onclick={(e) => snapshot.sortable && handleSort(field, e)}
              >
                {field.label ?? field.name}
              </th>
            {/each}

            {#if snapshot.rowOptions.length > 0 && !snapshot.forceRowClick}
              <th class="col-actions"></th>
            {/if}
          </tr>
        </thead>
        <tbody>
          {#each snapshot.visibleData as row, i}
            <tr
              class={table.getRowClass(row, i)}
              onclick={(e) => table.handleRowClick(row, e)}
            >
              {#if snapshot.multiRowActions.length > 0}
                <td class="col-checkbox" onclick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={snapshot.selectedRows.includes(row)}
                    onchange={() => table.toggleRowSelection(row)}
                  />
                </td>
              {/if}

              {#each snapshot.fields as field}
                <td class={table.getCellClass(field, row)}>
                  {#if field.renderRaw}
                    {@html field.getFormatedFieldValue(row)}
                  {:else}
                    {field.getFormatedFieldValue
                      ? field.getFormatedFieldValue(row)
                      : field.getFieldValue
                        ? field.getFieldValue(row)
                        : ''}
                  {/if}
                </td>
              {/each}

              {#if snapshot.rowOptions.length > 0 && !snapshot.forceRowClick}
                <td class="col-actions" onclick={(e) => e.stopPropagation()}>
                  {#each snapshot.rowOptions as opt}
                    <button
                      class="btn btn-row-action"
                      title={opt.title}
                      onclick={() => opt.callback(row)}
                    >
                      {opt.title}
                    </button>
                  {/each}
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <div class="empty-state">No data available.</div>
  {/if}

  <!-- Footer: pagination + rows per page -->
  {#if snapshot.pagination && snapshot.totalPages > 0}
    <div class="table-footer">
      <div class="pagination">
        <button
          class="btn btn-page"
          disabled={snapshot.currentPage === 0}
          onclick={() => table.prevPage()}
        >
          ‹ Prev
        </button>

        {#each Array.from({ length: snapshot.totalPages }, (_, i) => i) as pageIdx}
          <button
            class="btn btn-page {snapshot.currentPage === pageIdx ? 'active' : ''}"
            onclick={() => table.setPage(pageIdx)}
          >
            {pageIdx + 1}
          </button>
        {/each}

        <button
          class="btn btn-page"
          disabled={snapshot.currentPage >= snapshot.totalPages - 1}
          onclick={() => table.nextPage()}
        >
          Next ›
        </button>
      </div>

      {#if snapshot.rowsPerPageSelection.length > 0}
        <div class="rows-per-page">
          <label>
            Rows per page:
            <select
              onchange={(e) => table.setRowsPerPage(Number(e.target.value))}
            >
              {#each snapshot.rowsPerPageSelection as n}
                <option value={n} selected={snapshot.rowsPerPage === n}>{n}</option>
              {/each}
            </select>
          </label>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .sortable-table {
    font-family: system-ui, sans-serif;
    font-size: 14px;
    color: #1a1a2e;
  }

  .headline {
    font-size: 1.25rem;
    font-weight: 600;
    margin: 0 0 1rem;
  }

  .table-header-bar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
    flex-wrap: wrap;
  }

  .search-wrapper {
    position: relative;
    flex: 1;
    min-width: 200px;
  }

  .search-input {
    width: 100%;
    padding: 0.45rem 2rem 0.45rem 0.75rem;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 14px;
    box-sizing: border-box;
    outline: none;
    transition: border-color 0.15s;
  }

  .search-input:focus {
    border-color: #6366f1;
  }

  .clear-search {
    position: absolute;
    right: 0.5rem;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    cursor: pointer;
    font-size: 16px;
    color: #9ca3af;
    line-height: 1;
    padding: 0;
  }

  .header-actions {
    display: flex;
    gap: 0.5rem;
  }

  .multirow-bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }

  .multirow-select {
    padding: 0.4rem 0.6rem;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 14px;
  }

  .btn {
    padding: 0.4rem 0.8rem;
    border-radius: 6px;
    border: 1px solid #d1d5db;
    background: #fff;
    cursor: pointer;
    font-size: 13px;
    transition: background 0.15s, border-color 0.15s;
    white-space: nowrap;
  }

  .btn:hover:not(:disabled) {
    background: #f3f4f6;
    border-color: #9ca3af;
  }

  .btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .btn-export {
    background: #6366f1;
    color: #fff;
    border-color: #6366f1;
  }

  .btn-export:hover {
    background: #4f46e5;
    border-color: #4f46e5;
  }

  .btn-execute {
    background: #10b981;
    color: #fff;
    border-color: #10b981;
  }

  .btn-execute:hover:not(:disabled) {
    background: #059669;
    border-color: #059669;
  }

  .btn-row-action {
    font-size: 12px;
    padding: 0.25rem 0.5rem;
  }

  .table-wrapper {
    overflow-x: auto;
    border-radius: 8px;
    border: 1px solid #e5e7eb;
  }

  .data-table {
    width: 100%;
    border-collapse: collapse;
  }

  .data-table thead tr {
    background: #f9fafb;
  }

  .data-table th {
    padding: 0.65rem 0.9rem;
    text-align: left;
    font-weight: 600;
    border-bottom: 2px solid #e5e7eb;
    white-space: nowrap;
    user-select: none;
  }

  .data-table th.sorting {
    cursor: pointer;
  }

  .data-table th.sorting::after {
    content: ' ⇅';
    opacity: 0.35;
    font-size: 11px;
  }

  .data-table th.sorting_asc::after {
    content: ' ↑';
    opacity: 0.8;
  }

  .data-table th.sorting_desc::after {
    content: ' ↓';
    opacity: 0.8;
  }

  .data-table td {
    padding: 0.55rem 0.9rem;
    border-bottom: 1px solid #f3f4f6;
    vertical-align: middle;
  }

  .data-table tbody tr:last-child td {
    border-bottom: none;
  }

  .data-table tbody tr.even {
    background: #fff;
  }

  .data-table tbody tr.odd {
    background: #fafafa;
  }

  .data-table tbody tr.selected {
    background: #eef2ff;
  }

  .data-table tbody tr.clickable {
    cursor: pointer;
  }

  .data-table tbody tr.clickable:hover,
  .data-table tbody tr.selectable:hover {
    background: #f0f9ff;
  }

  .col-checkbox {
    width: 36px;
    text-align: center;
  }

  .col-actions {
    width: 1%;
    white-space: nowrap;
    text-align: right;
  }

  .empty-state {
    padding: 2.5rem;
    text-align: center;
    color: #9ca3af;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
  }

  .table-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 0.75rem;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .pagination {
    display: flex;
    gap: 0.25rem;
    flex-wrap: wrap;
  }

  .btn-page {
    min-width: 36px;
    text-align: center;
  }

  .btn-page.active {
    background: #6366f1;
    color: #fff;
    border-color: #6366f1;
  }

  .rows-per-page {
    font-size: 13px;
    color: #6b7280;
  }

  .rows-per-page select {
    margin-left: 0.35rem;
    padding: 0.3rem 0.5rem;
    border: 1px solid #d1d5db;
    border-radius: 4px;
    font-size: 13px;
  }
</style>
