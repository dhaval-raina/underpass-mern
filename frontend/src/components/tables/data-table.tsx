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
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Columns3 } from 'lucide-react';
import { useState, useCallback, useMemo } from 'react';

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
  emptyMessage = 'No results found.',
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
              className="h-4 w-4 rounded border-gray-300 cursor-pointer"
              checked={table.getIsAllRowsSelected()}
              onChange={table.getToggleAllRowsSelectedHandler()}
              aria-label="Select all rows"
            />
          );
        },
        cell: ({ row }) => (
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-gray-300 cursor-pointer"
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
        <Button key="first" variant="outline" size="icon-xs" onClick={() => table.setPageIndex(0)} aria-label="First page">
          1
        </Button>
      );
      if (start > 1) {
        pages.push(<span key="dots-start" className="px-1 text-muted-foreground">...</span>);
      }
    }

    for (let i = start; i < end; i++) {
      pages.push(
        <Button
          key={i}
          variant={i === pageIndex ? 'default' : 'outline'}
          size="icon-xs"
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
        pages.push(<span key="dots-end" className="px-1 text-muted-foreground">...</span>);
      }
      pages.push(
        <Button key="last" variant="outline" size="icon-xs" onClick={() => table.setPageIndex(pageCount - 1)} aria-label="Last page">
          {pageCount}
        </Button>
      );
    }

    return pages;
  };

  return (
    <div>
      {showColumnVisibility && (
        <div className="flex justify-end mb-2">
          <div className="relative group">
            <Button variant="outline" size="sm">
              <Columns3 className="mr-2 h-4 w-4" /> Columns
            </Button>
            <div className="absolute right-0 top-full z-50 mt-1 hidden group-focus-within:block group-hover:block rounded-md border bg-popover p-2 shadow-md min-w-40">
              {table.getAllLeafColumns().map((column) => {
                if (column.id === 'select') return null;
                return (
                  <label key={column.id} className="flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-muted rounded cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300 cursor-pointer"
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

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sortDirection = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      className={canSort ? 'cursor-pointer select-none' : ''}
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
                      {header.isPlaceholder ? null : (
                        <span className="inline-flex items-center gap-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {canSort && (
                            sortDirection === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5 shrink-0" />
                            ) : sortDirection === 'desc' ? (
                              <ArrowDown className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />
                            )
                          )}
                        </span>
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
                <TableRow key={i}>
                  {allColumns.map((_, ci) => (
                    <TableCell key={ci}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row, i) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className={row.getIsSelected() ? 'bg-muted/50' : ''}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={allColumns.length} className="h-32 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <p className="text-muted-foreground">{emptyMessage}</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalRows > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between py-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>
              Showing {startRow} to {endRow} of {totalRows} results
            </span>
            <select
              className="h-8 rounded border border-input bg-background px-2 text-xs cursor-pointer"
              value={currentPageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              aria-label="Results per page"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-xs"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {renderPageNumbers()}
            <Button
              variant="outline"
              size="icon-xs"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
