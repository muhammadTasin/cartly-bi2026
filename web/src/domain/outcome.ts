// A case against the two targets. Met or missed comes from the finance model,
// which tests unrounded figures: a rounded figure must never decide it.
import type { T } from './status'
import type { CaseResult, Model } from './types'
import type { Lang } from '@/i18n/lang'
import { formatCrore, formatNumber } from '@/lib/format'

/** "Tk 0.46 crore", or "less than Tk 0.01 crore" when it rounds to nothing. */
function crore(gap: number, t: T, lang: Lang): string {
  const size = Math.abs(gap)
  return size < 0.005 ? t(`less than ${formatCrore(0.01, lang)}`, `${formatCrore(0.01, lang)}-এর কম`) : formatCrore(size, lang)
}

export function outcome(chosen: CaseResult, model: Model, t: T, lang: Lang) {
  const { targets } = model
  const lossGap = crore(targets.loss - chosen.loss, t, lang)
  const count = formatNumber(Math.abs(chosen.delivered - targets.delivered), lang)
  const { meets_loss: loss, meets_volume: volume } = chosen

  return {
    loss: loss ? t(`${lossGap} to spare`, `লক্ষ্যের চেয়ে ${lossGap} কম`) : t(`Over by ${lossGap}`, `${lossGap} বেশি`),
    delivered: volume ? t(`${count} to spare`, `${count}টি বাড়তি`) : t(`${count} short`, `${count}টি কম`),
    sentence:
      loss && volume
        ? t(`Met with ${lossGap} and ${count} deliveries to spare.`, `লক্ষ্য পূরণ হয়েছে: লোকসান লক্ষ্যের চেয়ে ${lossGap} কম, ডেলিভারি ${count}টি বেশি।`)
        : !loss && !volume
          ? t(
              `Missed: the loss is ${lossGap} over the target and deliveries are ${count} short.`,
              `লক্ষ্য পূরণ হয়নি: লোকসান লক্ষ্যের চেয়ে ${lossGap} বেশি, ডেলিভারি ${count}টি কম।`,
            )
          : loss
            ? t(
                `Missed: deliveries are ${count} short. The loss target still has ${lossGap} to spare.`,
                `ডেলিভারির লক্ষ্য পূরণ হয়নি: ${count}টি কম। লোকসান লক্ষ্যের চেয়ে ${lossGap} কম।`,
              )
            : t(
                `Missed: the loss is ${lossGap} over the target. Deliveries still have ${count} to spare.`,
                `লোকসানের লক্ষ্য পূরণ হয়নি: লক্ষ্যের চেয়ে ${lossGap} বেশি। ডেলিভারিতে ${count}টি বাড়তি আছে।`,
              ),
  }
}

/** The case's name. Bangla takes its number from the model's English label. */
export function caseName(chosen: CaseResult, t: T, lang: Lang): string {
  const n = formatNumber(Number(chosen.label.match(/\d+/)?.[0] ?? 0), lang)
  const bangla: Record<string, string> = {
    base: 'মূল পরিস্থিতি',
    effects_75: `ব্যর্থতা কমানোর ফল ${n}% কম হলে`,
    effects_50: 'ব্যর্থতা কমানোর ফল অর্ধেক হলে',
    reorder_average: 'হারানো ক্রেতারাও গড় হারে আবার অর্ডার করতেন ধরলে',
    fee_loses_4: `ফি-এর কারণে ${n}% ক্যাশ অন ডেলিভারি অর্ডার হারালে`,
    cut_loses_10: `বিজ্ঞাপন কমানোয় ${n}% প্রথম অর্ডার হারালে`,
    no_seller_charge: 'বিক্রেতার কাছ থেকে চার্জ না নিলে',
    no_fee: 'ক্যাশ অন ডেলিভারি ফি না থাকলে',
    no_ad_cut: 'বিজ্ঞাপন না কমালে',
  }
  return t(chosen.label, bangla[chosen.id] ?? chosen.label)
}
