import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { Button } from './ui/button'

import { useLang } from '@/i18n/lang'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Column meta: right-align numbers; `className` hides a column on phones. */
type Meta = { align?: 'right'; className?: string } | undefined

export interface DataTableProps<Row> {
  data: readonly Row[]
  columns: ColumnDef<Row, unknown>[]
  getRowId: (row: Row) => string
  /** The first cell holds a button for keyboard users; clicking the row works too. */
  onRowClick?: (row: Row) => void
  initialSorting?: SortingState
  pageSize?: number
  /** The table goes back to its first page when this changes, e.g. with a filter. */
  pageKey?: string
  empty?: ReactNode
  /** Names the table for screen readers. */
  label: string
}

/** Paginated, sortable table. Numbers right-aligned via column meta. */
export function DataTable<Row>({ data, columns, getRowId, onRowClick, initialSorting = [], pageSize = 25, pageKey, empty, label }: DataTableProps<Row>) {
  const { t, lang } = useLang()
  const [sorting, setSorting] = useState<SortingState>(initialSorting)

  const table = useReactTable({
    data: data as Row[],
    columns,
    getRowId: (row) => getRowId(row),
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
    autoResetPageIndex: false,
  })

  useEffect(() => {
    table.setPageIndex(0)
  }, [pageKey, table])

  // Refreshes keep the page (autoResetPageIndex is off), but a filter that
  // leaves fewer pages must not strand the table on an empty page.
  const pageCount = table.getPageCount()
  useEffect(() => {
    const last = Math.max(0, pageCount - 1)
    if (table.getState().pagination.pageIndex > last) table.setPageIndex(last)
  }, [pageCount, table])

  const rows = table.getRowModel().rows
  const total = data.length
  const { pageIndex } = table.getState().pagination
  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(total, (pageIndex + 1) * pageSize)

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left" aria-label={label}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b border-line">
                {group.headers.map((header) => {
                  const meta = header.column.columnDef.meta as Meta
                  const sorted = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                      className={cn(
                        'bg-surface-sunk px-2 py-2 align-middle text-sm font-semibold text-fg-muted md:px-3',
                        meta?.align === 'right' && 'text-right',
                        meta?.className,
                      )}
                    >
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          className={cn('inline-flex min-h-11 items-center gap-1 hover:text-fg md:min-h-8', meta?.align === 'right' && 'flex-row-reverse text-right')}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' ? <ArrowUp className="size-3.5" aria-hidden /> : sorted === 'desc' ? <ArrowDown className="size-3.5" aria-hidden /> : null}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={
                  onRowClick
                    ? (event) => {
                        // Focus the row's button, so closing the panel comes back here.
                        if (!(event.target as HTMLElement).closest('button')) event.currentTarget.querySelector('button')?.focus()
                        onRowClick(row.original)
                      }
                    : undefined
                }
                className={cn('border-b border-line last:border-b-0', onRowClick && 'cursor-pointer hover:bg-surface-sunk')}
              >
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta as Meta
                  return (
                    <td key={cell.id} className={cn('px-2 py-2 align-middle text-sm md:px-3', meta?.align === 'right' && 'num text-right', meta?.className)}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {total === 0 ? empty : null}
      </div>
      {total > pageSize ? (
        <div className="flex items-center justify-between gap-4 border-t border-line px-3 py-2 text-sm text-fg-muted">
          <span className="num">{t(`${from} to ${to} of ${total}`, `${formatNumber(total, lang)}টির মধ্যে ${formatNumber(from, lang)} থেকে ${formatNumber(to, lang)}`)}</span>
          <div className="flex gap-2">
            <Button size="icon" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label={t('Previous page', 'আগের পাতা')}>
              <ChevronLeft aria-hidden />
            </Button>
            <Button size="icon" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label={t('Next page', 'পরের পাতা')}>
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
