import type { ColumnDef } from '@tanstack/react-table'
import { useState } from 'react'

import { DataTable } from '@/components/DataTable'
import { Kpi, KpiStrip } from '@/components/Kpi'
import { PageHeader, Panel } from '@/components/layout/Page'
import { SliderField } from '@/components/SliderField'
import { StatusBadge } from '@/components/StatusBadge'
import { SourceTag } from '@/components/Tag'
import { useAppData } from '@/data/useData'
import { planCut, type CampaignPlan } from '@/domain/marketing'
import type { T } from '@/domain/status'
import { modelInput } from '@/domain/types'
import { useLang } from '@/i18n/lang'
import { formatFixed, formatNumber, formatPercent, formatTaka } from '@/lib/format'

function campaignName(row: CampaignPlan, t: T, lang: 'en' | 'bn'): string {
  const channels: Record<string, string> = {
    facebook: t('Facebook', 'ফেসবুক'),
    google: t('Google', 'গুগল'),
    influencer: t('Influencer', 'ইনফ্লুয়েন্সার'),
    voucher: t('Voucher', 'ভাউচার'),
  }
  return `${channels[row.channel] ?? row.channel} ${formatNumber(Number(row.campaign_id.split('-')[1]), lang)}`
}

export function MarketingPage() {
  const { model, campaigns } = useAppData()
  const { t, lang } = useLang()
  const assumed = modelInput(model, 'marketing_cut') * 100
  const [percent, setPercent] = useState(assumed)

  const plan = planCut(campaigns, percent / 100)
  const whole = (value: number) => formatNumber(value, lang, { maximumFractionDigits: 0 })
  const share = (part: number, of: number) => formatPercent(of ? part / of : 0, lang)
  const assumedLost = formatPercent(modelInput(model, 'first_time_lost'), lang)

  const columns: ColumnDef<CampaignPlan, unknown>[] = [
    {
      id: 'campaign',
      header: t('Campaign', 'ক্যাম্পেইন'),
      enableSorting: false,
      cell: ({ row }) => (
        <>
          <span className="whitespace-nowrap font-semibold">
            <span className="num text-fg-subtle">{formatNumber(row.index + 1, lang)}.</span> {campaignName(row.original, t, lang)}
          </span>
          <span className="num block text-xs text-fg-muted md:hidden">{formatTaka(row.original.spend_tk, lang)}</span>
        </>
      ),
    },
    {
      id: 'spend',
      header: t('Spend', 'খরচ'),
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-nowrap">{formatTaka(row.original.spend_tk, lang)}</span>,
      meta: { align: 'right', className: 'hidden md:table-cell' },
    },
    {
      id: 'orders',
      header: t('First orders', 'প্রথম অর্ডার'),
      enableSorting: false,
      cell: ({ row }) => whole(row.original.orders),
      meta: { align: 'right', className: 'hidden lg:table-cell' },
    },
    {
      id: 'delivered',
      header: t('Delivered', 'ডেলিভারি'),
      enableSorting: false,
      cell: ({ row }) => whole(row.original.delivered),
      meta: { align: 'right', className: 'hidden lg:table-cell' },
    },
    {
      id: 'returning',
      header: t('Will return (predicted)', 'ফিরবেন (পূর্বাভাস)'),
      enableSorting: false,
      cell: ({ row }) => whole(row.original.predicted_returning_customers),
      meta: { align: 'right', className: 'hidden sm:table-cell' },
    },
    {
      id: 'perTk',
      header: t('Returning per Tk\u00a010,000', 'প্রতি ১০ হাজার টাকায় ফিরবেন'),
      enableSorting: false,
      cell: ({ row }) => formatFixed(row.original.perTk * 10_000, lang, 1),
      meta: { align: 'right' },
    },
    {
      id: 'plan',
      header: t('With this cut', 'এই কাটছাঁটে'),
      enableSorting: false,
      cell: ({ row }) => {
        const { cut } = row.original
        const part = (share: number) => formatPercent(share, lang, { maximumFractionDigits: 0 })
        const status =
          cut === 0
            ? { tone: 'success' as const, label: t('Keep', 'চলবে') }
            : cut > 0.999
              ? { tone: 'danger' as const, label: t('Cut', 'বাদ') }
              : { tone: 'review' as const, label: t(`Cut ${part(cut)}`, `${part(cut)} বাদ`) }
        return <StatusBadge status={status} className="whitespace-nowrap" />
      },
    },
  ]

  return (
    <>
      <PageHeader
        title={t('Cut the ads whose customers do not come back', 'যেসব বিজ্ঞাপনের ক্রেতা আর ফেরেন না, সেগুলো কমান')}
        description={t(
          `${whole(campaigns.length)} made-up campaigns, best first. The worst are cut first.`,
          `${whole(campaigns.length)}টি কাল্পনিক ক্যাম্পেইন, সেরাটি আগে। সবচেয়ে দুর্বলগুলো আগে বাদ যায়।`,
        )}
      />

      <div className="mb-3 max-w-xl">
        <SliderField
          label={t('Share of spend to cut (%)', 'খরচের যত অংশ কমাবেন (%)')}
          tag={<SourceTag kind="assumption" changed={percent !== assumed} />}
          value={percent}
          max={100}
          step={1}
          onChange={setPercent}
        />
      </div>

      <KpiStrip label={t('What the cut does', 'কাটছাঁটের ফল')}>
        <Kpi
          label={t('Spend cut', 'কমানো খরচ')}
          value={formatTaka(plan.spendCut, lang, { maximumFractionDigits: 0 })}
          sub={t(`${share(plan.spendCut, plan.spend)} of campaign spend`, `ক্যাম্পেইন খরচের ${share(plan.spendCut, plan.spend)}`)}
        />
        <Kpi
          label={t('Returning customers lost, predicted', 'ফিরে আসা ক্রেতা যত হারাবে (পূর্বাভাস)')}
          value={whole(plan.returningLost)}
          sub={t(`${share(plan.returningLost, plan.returning)} of returning customers`, `ফিরে আসা ক্রেতার ${share(plan.returningLost, plan.returning)}`)}
        />
        <Kpi
          label={t('First orders lost, at most', 'প্রথম অর্ডার সর্বোচ্চ যত হারাবে')}
          value={whole(plan.ordersLost)}
          sub={t(`${share(plan.ordersLost, plan.orders)} of these campaigns’ first orders`, `এই ক্যাম্পেইনগুলোর প্রথম অর্ডারের ${share(plan.ordersLost, plan.orders)}`)}
        />
      </KpiStrip>

      <p className="mt-2 max-w-3xl text-sm text-fg-muted">
        {t(
          `“At most” counts every first order the cut campaigns brought, as if none of those people would come without the ad. The financial model assumes ${assumedLost} of all first orders are lost. Only a test with ads held back can tell.`,
          `“সর্বোচ্চ” সংখ্যায় বাদ পড়া ক্যাম্পেইনের সব প্রথম অর্ডার ধরা হয়েছে, যেন বিজ্ঞাপন ছাড়া এই ক্রেতাদের কেউই আসতেন না। আর্থিক মডেলে ধরা হয়েছে, সব প্রথম অর্ডারের ${assumedLost} হারাবে। আসল হার জানার একমাত্র উপায় বিজ্ঞাপন বন্ধ রেখে পরীক্ষা করা।`,
        )}
      </p>

      <Panel title={t('Campaigns, best first', 'ক্যাম্পেইন, সেরা আগে')} className="mt-4">
        <DataTable label={t('Campaigns, best first', 'ক্যাম্পেইন, সেরা আগে')} data={plan.rows} columns={columns} getRowId={(row) => row.campaign_id} pageSize={plan.rows.length} />
      </Panel>
    </>
  )
}
