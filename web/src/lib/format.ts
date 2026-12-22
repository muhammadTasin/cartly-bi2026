// One set of formatters, so a number never appears in two styles.
//  - English groups digits as the deck does (1,904,143); Bangla uses lakh
//    grouping and Bangla digits (১৯,০৪,১৪৩).
//  - English money is "Tk", Bangla money is "৳".
//  - A missing value is said to be missing, never shown as 0.
import type { Lang } from '@/i18n/lang'

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function missing(lang: Lang): string {
  return lang === 'bn' ? 'তথ্য নেই' : 'Unavailable'
}

export function isNum(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function toBnDigits(text: string): string {
  return text.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] ?? d)
}

export function localiseDigits(text: string, lang: Lang): string {
  return lang === 'bn' ? toBnDigits(text) : text
}

export function formatNumber(value: number | null | undefined, lang: Lang, opts: Intl.NumberFormatOptions = {}): string {
  if (!isNum(value)) return missing(lang)
  const grouping = new Intl.NumberFormat(lang === 'bn' ? 'en-IN' : 'en-US', { maximumFractionDigits: 2, ...opts })
  return localiseDigits(grouping.format(value), lang)
}

/** A number with exactly this many decimals: 25.69, -3.00. */
export function formatFixed(value: number, lang: Lang, decimals = 2): string {
  return formatNumber(value, lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

/** Tk 1,980 or ৳১,৯৮০. */
export function formatTaka(value: number | null | undefined, lang: Lang, opts: Intl.NumberFormatOptions = {}): string {
  if (!isNum(value)) return missing(lang)
  const number = formatNumber(value, lang, opts)
  return lang === 'bn' ? `৳${number}` : `Tk ${number}`
}

/** Tk 25.69 crore or ৳২৫.৬৯ কোটি. `decimals` pads results: Tk 25.80 crore. */
export function formatCrore(value: number | null | undefined, lang: Lang, decimals = 0): string {
  if (!isNum(value)) return missing(lang)
  const taka = formatTaka(value, lang, { minimumFractionDigits: decimals })
  return `${taka} ${lang === 'bn' ? 'কোটি' : 'crore'}`
}

/** 68% or 68.5%, from a fraction (0.74 gives 74%). */
export function formatPercent(fraction: number | null | undefined, lang: Lang, opts: Intl.NumberFormatOptions = {}): string {
  if (!isNum(fraction)) return missing(lang)
  return `${formatNumber(fraction * 100, lang, { maximumFractionDigits: 1, ...opts })}%`
}
