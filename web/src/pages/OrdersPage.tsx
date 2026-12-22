import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useRef, useState, type ReactNode } from 'react'

import { DataTable } from '@/components/DataTable'
import { PageHeader, Panel } from '@/components/layout/Page'
import { OrderDrawer } from '@/components/OrderDrawer'
import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { useAppData } from '@/data/useData'
import { actionName, modeName, regionName } from '@/domain/labels'
import { toRows, type OrderRow } from '@/domain/orders'
import { ACTION_IDS, type Action, type Region } from '@/domain/types'
import { useLang } from '@/i18n/lang'
import { formatFixed, formatNumber, formatPercent, formatTaka } from '@/lib/format'
import { cn } from '@/lib/utils'
import { usePolicy } from '@/state/PolicyState'

const RISK_BANDS = [
  { id: 'low', from: 0, to: 0.2 },
  { id: 'mid', from: 0.2, to: 0.4 },
  { id: 'upper', from: 0.4, to: 0.6 },
  { id: 'high', from: 0.6, to: 1.01 },
]

type FilterProps = { label: string; value: string; onChange: (value: string) => void; className?: string; children: ReactNode }

function Filter({ label, value, onChange, className, children }: FilterProps) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-1 text-sm font-semibold text-fg-muted', className)}>
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-2 font-normal text-fg md:min-h-10"
      >
        {children}
      </select>
    </label>
  )
}

export function OrdersPage() {
  const { orders } = useAppData()
  const { config, log, clearLog } = usePolicy()
  const logRef = useRef<HTMLDivElement>(null)
  const clearAndFocus = () => {
    clearLog()
    logRef.current?.focus() // the button is about to disappear
  }
  const { t, lang } = useLang()
  const [area, setArea] = useState('all')
  const [action, setAction] = useState('all')
  const [risk, setRisk] = useState('all')
  const [openId, setOpenId] = useState<string>()

  const rows = useMemo(() => toRows(orders, config, log), [orders, config, log])
  const band = RISK_BANDS.find((b) => b.id === risk)
  const shown = rows.filter(
    (row) =>
      (area === 'all' || row.order.region === area) &&
      (action === 'all' || row.action === action) &&
      (!band || (row.order.p_fail >= band.from && row.order.p_fail < band.to)),
  )

  const pct = (value: number) => formatPercent(value, lang)

  // Memoised: a new cell function would remount its cells and lose keyboard focus.
  const columns = useMemo<ColumnDef<OrderRow, unknown>[]>(() => {
    const modeOf = (row: OrderRow) =>
      row.override ? t('Changed by staff', 'কর্মী পদক্ষেপ বদলেছেন') : row.action === 'ship' ? t('No check', 'যাচাই ছাড়াই') : modeName(config.modes[row.action], t)

    return [
      {
        id: 'order',
        header: t('Order', 'অর্ডার'),
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <>
            {/* Its click reaches the row, which opens the order. */}
            <button
              type="button"
              aria-label={t(`Open order ${original.order.order_id}`, `অর্ডার ${original.order.order_id} খুলুন`)}
              className="num min-h-11 whitespace-nowrap font-semibold text-primary underline underline-offset-4 md:min-h-8"
            >
              {original.order.order_id}
            </button>
            <span className="num block text-xs text-fg-muted lg:hidden">{regionName(original.order.region, t)}</span>
            <span className="num block text-xs text-fg-muted md:hidden">{formatTaka(original.order.amount_tk, lang)}</span>
          </>
        ),
      },
      {
        id: 'area',
        header: t('Area', 'এলাকা'),
        accessorFn: (row) => regionName(row.order.region, t),
        meta: { className: 'hidden lg:table-cell' },
      },
      {
        id: 'amount',
        header: t('Amount', 'টাকা'),
        accessorFn: (row) => row.order.amount_tk,
        cell: ({ row: { original } }) => formatTaka(original.order.amount_tk, lang),
        meta: { align: 'right', className: 'hidden md:table-cell' },
      },
      {
        id: 'risk',
        header: t('Risk', 'ঝুঁকি'),
        accessorFn: (row) => row.order.p_fail,
        cell: ({ row: { original } }) => formatPercent(original.order.p_fail, lang, { minimumFractionDigits: 1 }),
        meta: { align: 'right' },
      },
      {
        id: 'action',
        header: t('Action', 'পদক্ষেপ'),
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <>
            <span className="font-semibold">{actionName(original.action, t)}</span>
            <span className="block text-xs text-fg-muted lg:hidden">{modeOf(original)}</span>
          </>
        ),
      },
      {
        id: 'value',
        header: t('Gain (Tk)', 'লাভ (৳)'),
        accessorFn: (row) => row.value,
        cell: ({ row: { original } }) => formatFixed(original.value, lang),
        meta: { align: 'right' },
      },
      {
        id: 'mode',
        header: t('Mode', 'মোড'),
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <StatusBadge
            status={{
              tone: original.override ? 'review' : original.action !== 'ship' && config.modes[original.action] === 'auto' ? 'info' : 'unknown',
              label: modeOf(original),
            }}
          />
        ),
        meta: { className: 'hidden lg:table-cell' },
      },
    ]
  }, [config, lang, t])

  return (
    <>
      <PageHeader
        title={t('The action worth most after its cost', 'প্রতিটি অর্ডারে খরচ বাদে সবচেয়ে লাভজনক পদক্ষেপ')}
        description={t(
          `${formatNumber(orders.length, lang)} sample orders. Open one to see why, or to change its action.`,
          `${formatNumber(orders.length, lang)}টি নমুনা অর্ডার। কারণ দেখতে বা পদক্ষেপ বদলাতে যেকোনো অর্ডার খুলুন।`,
        )}
      />

      <div className="mb-3 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3">
        <Filter label={t('Area', 'এলাকা')} value={area} onChange={setArea}>
          <option value="all">{t('All areas', 'সব এলাকা')}</option>
          {(['dhaka', 'chattogram', 'other'] as Region[]).map((region) => (
            <option key={region} value={region}>
              {regionName(region, t)}
            </option>
          ))}
        </Filter>
        <Filter label={t('Action', 'পদক্ষেপ')} value={action} onChange={setAction}>
          <option value="all">{t('All actions', 'সব পদক্ষেপ')}</option>
          {(['ship', ...ACTION_IDS] as Action[]).map((id) => (
            <option key={id} value={id}>
              {actionName(id, t)}
            </option>
          ))}
        </Filter>
        <Filter label={t('Risk', 'ঝুঁকি')} value={risk} onChange={setRisk} className="col-span-2 sm:col-span-1">
          <option value="all">{t('All risk levels', 'সব মাত্রার ঝুঁকি')}</option>
          <option value="low">{t(`Under ${pct(0.2)}`, `${pct(0.2)}-এর কম`)}</option>
          <option value="mid">{t(`${pct(0.2)} to under ${pct(0.4)}`, `${pct(0.2)} থেকে ${pct(0.4)}-এর কম`)}</option>
          <option value="upper">{t(`${pct(0.4)} to under ${pct(0.6)}`, `${pct(0.4)} থেকে ${pct(0.6)}-এর কম`)}</option>
          <option value="high">{t(`${pct(0.6)} or more`, `${pct(0.6)} বা বেশি`)}</option>
        </Filter>
      </div>

      <p role="status" className="num mb-2 text-sm text-fg-muted">
        {t(`${formatNumber(shown.length, lang)} orders`, `${formatNumber(shown.length, lang)}টি অর্ডার`)}
      </p>

      <div className="rounded-panel border border-line bg-surface">
        <DataTable
          label={t('Sample orders', 'নমুনা অর্ডার')}
          data={shown}
          pageKey={`${area} ${action} ${risk}`}
          columns={columns}
          getRowId={(row) => row.order.order_id}
          onRowClick={(row) => setOpenId(row.order.order_id)}
          empty={
            <p className="p-6 text-center text-sm text-fg-muted">
              {t('No order matches these filters. Change a filter to see more.', 'এই ফিল্টারে কোনো অর্ডার নেই। আরও দেখতে একটি ফিল্টার বদলান।')}
            </p>
          }
        />
      </div>

      <div ref={logRef} tabIndex={-1} className="focus:outline-none">
        <Panel
          title={t('Override log', 'পরিবর্তনের লগ')}
          className="mt-4"
          actions={log.length ? <Button onClick={clearAndFocus}>{t('Clear log', 'লগ মুছুন')}</Button> : undefined}
        >
          {log.length === 0 ? (
            <p className="px-4 py-3 text-sm text-fg-muted">
              {t('No overrides yet. Open an order to change its action.', 'এখনো কোনো পরিবর্তন নেই। পদক্ষেপ বদলাতে একটি অর্ডার খুলুন।')}
            </p>
          ) : (
            <ul className="text-sm">
              {[...log].reverse().map((entry) => (
                <li key={entry.at + entry.orderId} className="border-b border-line px-4 py-2 last:border-b-0">
                  <p className="font-semibold">
                    {t(
                      `${entry.orderId}: ${actionName(entry.from, t)} changed to ${actionName(entry.to, t)}`,
                      `${entry.orderId}: “${actionName(entry.from, t)}” বদলে “${actionName(entry.to, t)}”`,
                    )}
                  </p>
                  <p className="break-words text-fg-muted">{entry.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <OrderDrawer row={rows.find((row) => row.order.order_id === openId)} onClose={() => setOpenId(undefined)} />
    </>
  )
}
