'use client';

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  SortingState,
  ColumnFiltersState,
  VisibilityState,
  RowSelectionState,
  OnChangeFn,
  Updater,
} from '@tanstack/react-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Columns3 } from 'lucide-react';
import { useState, useCallback, useMemo } from 'react';

/** Native checkbox styled to the accent, with a visible keyboard focus ring. */
const checkboxClass =
  'size-4 cursor-pointer rounded border-input accent-brand outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Props for a generic, feature-rich data table built on @tanstack/react-table. */
interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  loading?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  sortable?: boolean;
  selectable?: boolean;
  columnVisibility?: boolean;
  controlledSorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  controlledRowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  controlledColumnVisibility?: VisibilityState;
  onColumnVisibilityChange?: OnChangeFn<VisibilityState>;
  emptyMessage?: string;
}

/**
 * Generic data table component with sorting, pagination, row selection, column visibility, and loading state.
 * - Supports both controlled and uncontrolled sorting/selection/column-visibility
 * - Skeleton rows shown during loading
 * - Pagination with page size selector, ellipsized page numbers, and prev/next buttons
 * - Optional checkbox-based row selection (prepended as first column)
 * - Optional column visibility toggle dropdown
 */
export function DataTable<TData, TValue>({
  columns,
  data,
  loading,
  pageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  sortable = true,
  selectable = false,
  columnVisibility: showColumnVisibility = false,
  controlledSorting,
  onSortingChange,
  controlledRowSelection,
  onRowSelectionChange,
  controlledColumnVisibility,
  onColumnVisibilityChange,
  emptyMessage = 'No results found',
}: DataTableProps<TData, TValue>) {
  const [internalSorting, setInternalSorting] = useState<SortingState>([]);
  const [internalRowSelection, setInternalRowSelection] = useState<RowSelectionState>({});
  const [internalColumnVisibility, setInternalColumnVisibility] = useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const sorting = controlledSorting ?? internalSorting;
  const rowSelection = controlledRowSelection ?? internalRowSelection;
  const columnVisibilityState = controlledColumnVisibility ?? internalColumnVisibility;

  const handleSortingChange: OnChangeFn<SortingState> = useCallback(
    (updaterOrValue: Updater<SortingState>) => {
      const newValue = typeof updaterOrValue === 'function' ? updaterOrValue(sorting) : updaterOrValue;
      if (onSortingChange) {
        onSortingChange(newValue);
      } else {
        setInternalSorting(newValue);
      }
    },
    [sorting, onSortingChange]
  );

  const handleRowSelectionChange: OnChangeFn<RowSelectionState> = useCallback(
    (updaterOrValue: Updater<RowSelectionState>) => {
      const newValue = typeof updaterOrValue === 'function' ? updaterOrValue(rowSelection) : updaterOrValue;
      if (onRowSelectionChange) {
        onRowSelectionChange(newValue);
      } else {
        setInternalRowSelection(newValue);
      }
    },
    [rowSelection, onRowSelectionChange]
  );

  const handleColumnVisibilityChange: OnChangeFn<VisibilityState> = useCallback(
    (updaterOrValue: Updater<VisibilityState>) => {
      const newValue = typeof updaterOrValue === 'function' ? updaterOrValue(columnVisibilityState) : updaterOrValue;
      if (onColumnVisibilityChange) {
        onColumnVisibilityChange(newValue);
      } else {
        setInternalColumnVisibility(newValue);
      }
    },
    [columnVisibilityState, onColumnVisibilityChange]
  );

  const allColumns = useMemo(() => {
    if (!selectable) return columns;
    return [
      {
        id: 'select',
        header: ({ table }) => {
          const ref = (el: HTMLInputElement | null) => {
            if (el) el.indeterminate = table.getIsSomeRowsSelected();
          };
          return (
            <input
              ref={ref}
              type="checkbox"
              className={checkboxClass}
              checked={table.getIsAllRowsSelected()}
              onChange={table.getToggleAllRowsSelectedHandler()}
              aria-label="Select all rows"
            />
          );
        },
        cell: ({ row }) => (
          <input
            type="checkbox"
            className={checkboxClass}
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            aria-label={`Select row ${row.id}`}
          />
        ),
        enableSorting: false,
        size: 40,
      } as ColumnDef<TData, TValue>,
      ...columns,
    ];
  }, [columns, selectable]);

  const table = useReactTable({
    data,
    columns: allColumns,
    state: {
      sorting,
      columnFilters,
      rowSelection,
      columnVisibility: columnVisibilityState,
    },
    onSortingChange: handleSortingChange,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: handleRowSelectionChange,
    onColumnVisibilityChange: handleColumnVisibilityChange,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: sortable ? getSortedRowModel() : undefined,
    getFilteredRowModel: getFilteredRowModel(),
    enableRowSelection: selectable,
    enableSorting: sortable,
    initialState: { pagination: { pageSize } },
  });

  const pageIndex = table.getState().pagination.pageIndex;
  const pageCount = table.getPageCount();
  const totalRows = table.getFilteredRowModel().rows.length;
  const { pageSize: currentPageSize } = table.getState().pagination;

  const startRow = pageIndex * currentPageSize + 1;
  const endRow = Math.min((pageIndex + 1) * currentPageSize, totalRows);

  const pageButtonClass = (active: boolean) =>
    cn('tabular-nums', active ? 'bg-muted text-foreground' : 'text-muted-foreground');

  const renderPageNumbers = () => {
    const pages: React.ReactNode[] = [];
    const maxVisible = 5;
    let start = Math.max(0, pageIndex - Math.floor(maxVisible / 2));
    let end = Math.min(pageCount, start + maxVisible);
    if (end - start < maxVisible) {
      start = Math.max(0, end - maxVisible);
    }

    if (start > 0) {
      pages.push(
        <Button key="first" variant="ghost" size="icon-sm" className={pageButtonClass(false)} onClick={() => table.setPageIndex(0)} aria-label="First page">
          1
        </Button>
      );
      if (start > 1) {
        pages.push(<span key="dots-start" className="px-1 text-muted-foreground" aria-hidden>…</span>);
      }
    }

    for (let i = start; i < end; i++) {
      pages.push(
        <Button
          key={i}
          variant="ghost"
          size="icon-sm"
          className={pageButtonClass(i === pageIndex)}
          onClick={() => table.setPageIndex(i)}
          aria-current={i === pageIndex ? 'page' : undefined}
          aria-label={`Page ${i + 1}`}
        >
          {i + 1}
        </Button>
      );
    }

    if (end < pageCount) {
      if (end < pageCount - 1) {
        pages.push(<span key="dots-end" className="px-1 text-muted-foreground" aria-hidden>…</span>);
      }
      pages.push(
        <Button key="last" variant="ghost" size="icon-sm" className={pageButtonClass(false)} onClick={() => table.setPageIndex(pageCount - 1)} aria-label="Last page">
          {pageCount}
        </Button>
      );
    }

    return pages;
  };

  return (
    <div>
      {showColumnVisibility && (
        <div className="mb-2 flex justify-end">
          <div className="relative group">
            <Button variant="outline" size="sm">
              <Columns3 strokeWidth={1.5} /> Columns
            </Button>
            <div className="absolute right-0 top-full z-50 mt-1 hidden min-w-40 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-[0_8px_24px_rgba(0,0,0,0.06)] group-focus-within:block group-hover:block">
              {table.getAllLeafColumns().map((column) => {
                if (column.id === 'select') return null;
                return (
                  <label
                    key={column.id}
                    className="flex h-8 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-2 text-sm transition-colors duration-150 ease-ui hover:bg-muted has-focus-visible:bg-muted"
                  >
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      checked={column.getIsVisible()}
                      onChange={column.getToggleVisibilityHandler()}
                    />
                    {typeof column.columnDef.header === 'string'
                      ? column.columnDef.header
                      : column.id}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sortDirection = header.column.getIsSorted();
                  const content = flexRender(header.column.columnDef.header, header.getContext());
                  return (
                    <TableHead
                      key={header.id}
                      className={cn(canSort && 'cursor-pointer select-none', sortDirection && 'text-foreground')}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      aria-sort={
                        sortDirection === 'asc'
                          ? 'ascending'
                          : sortDirection === 'desc'
                            ? 'descending'
                            : undefined
                      }
                      style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        /* No handler of its own: clicks (and Enter/Space) bubble to the
                           <th> onClick above, so sorting fires exactly once. The button
                           only makes the header reachable and visibly focusable by keyboard. */
                        <button
                          type="button"
                          className="-mx-1 inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1 font-medium outline-none transition-colors duration-150 ease-ui hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {content}
                          {sortDirection === 'asc' ? (
                            <ArrowUp className="size-3.5 shrink-0 text-foreground" strokeWidth={1.5} />
                          ) : sortDirection === 'desc' ? (
                            <ArrowDown className="size-3.5 shrink-0 text-foreground" strokeWidth={1.5} />
                          ) : (
                            <ArrowUpDown className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                          )}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1">{content}</span>
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {allColumns.map((_, ci) => (
                    <TableCell key={ci}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={allColumns.length} className="h-32 text-center">
                  <p className="text-sm text-muted-foreground">{emptyMessage}</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="tabular-nums">
              {startRow}–{endRow} of {totalRows}
            </span>
            <label className="flex items-center gap-2">
              <span>Rows per page</span>
              <select
                className="h-8 cursor-pointer rounded-lg border border-input bg-transparent px-2 text-sm text-foreground tabular-nums outline-none transition-colors duration-150 ease-ui focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 [&>option]:bg-popover [&>option]:text-popover-foreground"
                value={currentPageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                aria-label="Rows per page"
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
            >
              <ChevronLeft strokeWidth={1.5} />
            </Button>
            {renderPageNumbers()}
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
            >
              <ChevronRight strokeWidth={1.5} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
