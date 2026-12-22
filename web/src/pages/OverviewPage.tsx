import { Check, X } from 'lucide-react'
import { useId, useState } from 'react'

import { Kpi, KpiStrip } from '@/components/Kpi'
import { PageHeader, Panel } from '@/components/layout/Page'
import { Stamp } from '@/components/Stamp'
import { SourceTag } from '@/components/Tag'
import { Checkbox } from '@/components/ui/checkbox'
import { LeverTag, useStepNames, Waterfall } from '@/components/Waterfall'
import { useAppData } from '@/data/useData'
import { caseName, outcome } from '@/domain/outcome'
import type { BridgeStep } from '@/domain/types'
import { useLang } from '@/i18n/lang'
import { formatCrore, formatFixed, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

function BridgeTable({ steps, labelledBy }: { steps: BridgeStep[]; labelledBy: string }) {
  const { t, lang } = useLang()
  const names = useStepNames()
  let total = 0
  const rows = steps.map((step) => {
    total = step.kind === 'level' ? step.value : total + step.value
    return { step, total }
  })
  const cell = 'num border-b border-line px-2 py-2 text-right'
  const head = 'px-2 py-2 text-right align-bottom font-semibold'
  return (
    <div className="px-4 pb-3">
      <table className="w-full text-sm" aria-labelledby={labelledBy}>
        <thead className="bg-surface-sunk text-fg-muted">
          <tr>
            <th scope="col" className={cn(head, 'text-left')}>
              {t('Step', 'ধাপ')}
            </th>
            <th scope="col" className={head}>
              {t('Change', 'পরিবর্তন')}
            </th>
            <th scope="col" className={cn(head, 'hidden sm:table-cell')}>
              {t('Running total', 'ধাপের পরে লোকসান')}
            </th>
            <th scope="col" className={head}>
              {t('Loss without it', 'এটি ছাড়া লোকসান')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ step, total }) => {
            const lever = names.lever(step)
            return (
              <tr key={step.id}>
                <th scope="row" className="border-b border-line px-2 py-2 text-left font-normal">
                  {names.name(step)} {lever ? <LeverTag lever={step.lever!} label={lever} /> : null}
                </th>
                <td className={cell}>{step.kind === 'level' ? t('total', 'মোট') : names.signed(step)}</td>
                <td className={cn(cell, 'hidden sm:table-cell')}>{formatFixed(total, lang)}</td>
                <td className={cell}>
                  {typeof step.loss_without === 'number'
                    ? formatFixed(step.loss_without, lang)
                    : step.kind === 'step'
                      ? t('not worked out', 'হিসাব করা হয়নি')
                      : t('not a step', 'ধাপ নয়')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-fg-muted">
        {t('"Loss without it" is the loss in month 12 if that one step is left out.', '"এটি ছাড়া লোকসান" মানে শুধু ওই ধাপটি বাদ দিলে ১২তম মাসের লোকসান।')}
      </p>
    </div>
  )
}

export function OverviewPage() {
  const { model } = useAppData()
  const { t, lang } = useLang()
  const [caseId, setCaseId] = useState('base')
  const [picked, setPicked] = useState(false) // stamps only move after a choice
  const [asTable, setAsTable] = useState(false)
  const chartName = useId()

  const chosen = model.cases.find((c) => c.id === caseId) ?? model.cases[0]!
  const result = outcome(chosen, model, t, lang)
  const choose = (id: string) => {
    setCaseId(id)
    setPicked(true)
  }
  const stamp = (met: boolean) => (
    <Stamp key={`${chosen.id}-${met}`} met={met} animate={picked} label={met ? t('Met', 'পূরণ') : t('Missed', 'পূরণ হয়নি')} />
  )

  return (
    <>
      <PageHeader
        title={t('The plan against the three targets', 'তিন লক্ষ্যের সঙ্গে পরিকল্পনার তুলনা')}
        actions={
          <label className="flex w-full flex-col gap-1 text-sm font-semibold text-fg-muted sm:w-80">
            {t('Case shown', 'যে পরিস্থিতি দেখছেন')}
            <select
              value={caseId}
              onChange={(event) => choose(event.target.value)}
              className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-2 font-normal text-fg md:min-h-10"
            >
              {model.cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {caseName(c, t, lang)}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <p aria-live="polite" className={cn('mb-3 font-display text-xl font-bold', chosen.meets_loss && chosen.meets_volume ? 'text-success' : 'text-danger')}>
        {result.sentence}
      </p>

      <KpiStrip label={t('The three targets', 'তিনটি লক্ষ্য')}>
        <Kpi
          label={t('Loss in a year', 'বছরে লোকসান')}
          value={formatCrore(chosen.loss, lang, 2)}
          sub={
            <>
              <p>{t(`Target: at most ${formatCrore(model.targets.loss, lang)}`, `লক্ষ্য: সর্বোচ্চ ${formatCrore(model.targets.loss, lang)}`)}</p>
              <p>{result.loss}</p>
            </>
          }
          aside={stamp(chosen.meets_loss)}
        />
        <Kpi
          label={t('Orders delivered in a year', 'বছরে ডেলিভারি হওয়া অর্ডার')}
          value={formatNumber(chosen.delivered, lang)}
          sub={
            <>
              <p>{t(`Target: at least ${formatNumber(model.targets.delivered, lang)}`, `লক্ষ্য: কমপক্ষে ${formatNumber(model.targets.delivered, lang)}`)}</p>
              <p>{result.delivered}</p>
            </>
          }
          aside={stamp(chosen.meets_volume)}
        />
        <Kpi
          label={t('Budget asked for', 'যে বাজেট চাওয়া হচ্ছে')}
          value={formatCrore(model.budget.ask, lang)}
          sub={
            <>
              <p>{t(`Limit: ${formatCrore(model.targets.budget, lang)}`, `সীমা: ${formatCrore(model.targets.budget, lang)}`)}</p>
              <p>{t('The same in every case', 'সব পরিস্থিতিতে একই')}</p>
            </>
          }
          aside={<Stamp met={model.budget.ask <= model.targets.budget} label={t('Within limit', 'সীমার মধ্যে')} />}
        />
      </KpiStrip>

      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
        {t(
          'These figures come from our finance model, not from the sample orders. The effects, the fee and the ad cut are assumed.',
          'এই সংখ্যাগুলো আমাদের আর্থিক মডেলের, নমুনা অর্ডারের নয়। পদক্ষেপের ফল, ফি ও বিজ্ঞাপন কমানোর হার আমাদের ধরে নেওয়া।',
        )}
        <SourceTag kind="assumption" />
      </p>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <Panel
          title={<span id={chartName}>{t('How the yearly loss falls (Tk crore)', 'বছরের লোকসান কীভাবে কমে (৳ কোটি)')}</span>}
          description={
            chosen.id === 'base'
              ? t('Base case', 'মূল পরিস্থিতি')
              : t('Base case only. The steps are not worked out for the case chosen above.', 'শুধু মূল পরিস্থিতি। ওপরে বেছে নেওয়া পরিস্থিতির ধাপগুলো আলাদা করে হিসাব করা হয়নি।')
          }
          actions={
            <Checkbox checked={asTable} onCheckedChange={setAsTable}>
              {t('Show as table', 'টেবিল হিসেবে দেখুন')}
            </Checkbox>
          }
        >
          {asTable ? (
            <BridgeTable steps={model.bridge} labelledBy={chartName} />
          ) : (
            <Waterfall steps={model.bridge} target={model.targets.loss} labelledBy={chartName} />
          )}
        </Panel>

        <Panel
          title={t('The nine cases', 'নয়টি পরিস্থিতি')}
          description={t('Loss in Tk crore. Choose one to see it above.', 'লোকসান কোটি টাকায়। ওপরে দেখতে একটি বেছে নিন।')}
        >
          <ul>
            {model.cases.map((c) => {
              const met = c.meets_loss && c.meets_volume
              const Icon = met ? Check : X
              return (
                <li key={c.id} className="border-b border-line last:border-b-0">
                  <button
                    type="button"
                    aria-pressed={c.id === chosen.id}
                    onClick={() => choose(c.id)}
                    className="grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-l-4 border-transparent py-1.5 pl-3 pr-3 text-left hover:bg-surface-sunk aria-pressed:border-primary aria-pressed:bg-primary-tint"
                  >
                    <span>
                      <span className="block text-sm font-semibold leading-snug">{caseName(c, t, lang)}</span>
                      <span className="num block text-xs text-fg-muted">
                        {t(
                          `Loss ${formatFixed(c.loss, lang)}, delivered ${formatNumber(c.delivered, lang)}`,
                          `লোকসান ${formatFixed(c.loss, lang)}, ডেলিভারি ${formatNumber(c.delivered, lang)}`,
                        )}
                      </span>
                    </span>
                    <span className={cn('flex max-w-32 items-center gap-1 text-xs font-semibold leading-tight', met ? 'text-success' : 'text-danger')}>
                      <Icon className="size-3.5 shrink-0" strokeWidth={3} aria-hidden />
                      {met
                        ? t('Both met', 'দুটিই পূরণ')
                        : c.meets_loss
                          ? t('Deliveries missed', 'ডেলিভারির লক্ষ্য পূরণ হয়নি')
                          : c.meets_volume
                            ? t('Loss missed', 'লোকসানের লক্ষ্য পূরণ হয়নি')
                            : t('Both missed', 'কোনোটিই পূরণ হয়নি')}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </>
  )
}
