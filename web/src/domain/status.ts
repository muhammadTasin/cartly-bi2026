// One tone per meaning, always shown with words.
export type Tone = 'success' | 'review' | 'danger' | 'stale' | 'info' | 'unknown'
export type T = (en: string, bn: string) => string

export interface StatusView {
  tone: Tone
  label: string
}

export const TONE_CLASSES: Record<Tone, string> = {
  success: 'bg-success-tint text-success border-success-edge',
  review: 'bg-review-tint text-review border-review-edge',
  danger: 'bg-danger-tint text-danger border-danger-edge',
  stale: 'bg-stale-tint text-stale border-stale-edge',
  info: 'bg-info-tint text-info border-info-edge',
  unknown: 'bg-unknown-tint text-unknown border-unknown-edge',
}

export const TONE_DOT: Record<Tone, string> = {
  success: 'bg-success',
  review: 'bg-review-edge',
  danger: 'bg-danger',
  stale: 'bg-stale',
  info: 'bg-info',
  unknown: 'bg-unknown/60',
}
