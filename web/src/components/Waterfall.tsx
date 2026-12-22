// How the yearly loss falls, one ruled line per step. The words are HTML, so
// they wrap in Bangla and on phones; only the bars are SVG.
import { StatusBadge } from '@/components/StatusBadge'
import { useAppData } from '@/data/useData'
import { modelInput, type BridgeStep, type Lever } from '@/domain/types'
import { useLang } from '@/i18n/lang'
import { formatCrore, formatFixed, formatTaka } from '@/lib/format'
import { cn } from '@/lib/utils'

export function useStepNames() {
  const { t, lang } = useLang()
  const { model } = useAppData()
  const fee = modelInput(model, 'cod_fee_tk')
  const charge = modelInput(model, 'seller_charge_tk')
  const names: Record<string, string> = {
    today: t('Last year', 'গত বছর'),
    dispatch: t('Actions before dispatch', 'পাঠানোর আগের পদক্ষেপ'),
    ads: t('Ad cut chosen by the engine', 'ইঞ্জিনের বাছাই করা বিজ্ঞাপন কমানো'),
    fee: t(`Tk ${fee} cash fee: pricing, not AI`, `ক্যাশ অন ডেলিভারিতে ${formatTaka(fee, 'bn')} ফি: এটি মূল্যনীতি, এআই নয়`),
    sellers: t(`Seller checks and Tk ${charge} charge`, `বিক্রেতা যাচাই ও ${formatTaka(charge, 'bn')} চার্জ`),
    running: t('Running costs', 'পরিচালনা খরচ'),
    month12: t('Month 12', '১২তম মাসে'),
  }
  const levers: Record<Lever, string> = {
    engine: t('engine', 'ইঞ্জিন'),
    pricing: t('pricing', 'মূল্যনীতি'),
    seller: t('sellers', 'বিক্রেতা'),
    cost: t('cost', 'খরচ'),
  }
  return {
    name: (step: BridgeStep) => names[step.id] ?? step.label,
    lever: (step: BridgeStep) => (step.lever ? levers[step.lever as Lever] : undefined),
    signed: (step: BridgeStep) => `${step.kind === 'step' && step.value > 0 ? '+' : ''}${formatFixed(step.value, lang)}`,
  }
}

export function LeverTag({ lever, label }: { lever: string; label: string }) {
  return <StatusBadge status={{ tone: lever === 'engine' ? 'info' : 'unknown', label }} />
}

export function Waterfall({ steps, target, labelledBy }: { steps: BridgeStep[]; target: number; labelledBy: string }) {
  const { t, lang } = useLang()
  const names = useStepNames()

  let total = 0
  const bars = steps.map((step) => {
    if (step.kind === 'level') {
      total = step.value
      return { step, from: 0, to: step.value }
    }
    const before = total
    total += step.value
    return { step, from: Math.min(before, total), to: Math.max(before, total) }
  })
  const max = Math.max(...bars.map((bar) => bar.to), target) * 1.02
  const at = (value: number) => `${(value / max) * 100}%`

  return (
    <div className="px-4 pb-3">
      <ol aria-labelledby={labelledBy}>
        {bars.map(({ step, from, to }) => {
          const level = step.kind === 'level'
          const lever = names.lever(step)
          return (
            <li
              key={step.id}
              data-lever={step.lever}
              className="grid grid-cols-[minmax(0,1fr)_4rem] items-center gap-x-3 gap-y-1.5 border-b border-line py-2 last:border-b-0 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_4rem] lg:gap-y-0"
            >
              <p className={cn('col-span-2 text-sm lg:col-span-1', level && 'font-semibold')}>
                {names.name(step)} {lever ? <LeverTag lever={step.lever!} label={lever} /> : null}
              </p>
              <svg className="h-5 w-full overflow-visible" aria-hidden>
                <rect
                  x={at(from)}
                  y="2"
                  width={at(to - from)}
                  height="16"
                  className={cn(
                    level || step.lever === 'engine' ? 'fill-mark' : 'fill-mark-other',
                    // A cost adds to the loss: an outline, not only another colour.
                    step.lever === 'cost' && 'fill-surface stroke-mark-other stroke-2',
                  )}
                />
                <line x1={at(target)} x2={at(target)} y1="-6" y2="26" className="stroke-fg" strokeWidth="1.5" strokeDasharray="3 3" />
              </svg>
              <p className={cn('num text-right', level ? 'font-display text-xl font-bold' : 'text-sm font-semibold')}>{names.signed(step)}</p>
            </li>
          )
        })}
      </ol>
      <p className="mt-2 text-xs text-fg-muted">
        {t(
          `Dashed line: the target of ${formatCrore(target, lang)}. A minus makes the loss smaller. The outlined bar is a cost that adds to it.`,
          `ড্যাশ দেওয়া দাগ: লক্ষ্য ${formatCrore(target, lang)}। বিয়োগ চিহ্ন মানে লোকসান কমে। ফাঁকা বারটি খরচ, যা লোকসানে যোগ হয়।`,
        )}
      </p>
    </div>
  )
}
