import { useId, useState, type ReactNode } from 'react'

import { useLang } from '@/i18n/lang'
import { formatNumber } from '@/lib/format'

export function SliderField({
  label,
  tag,
  value,
  min = 0,
  max,
  step,
  onChange,
}: {
  label: string
  tag?: ReactNode
  value: number
  min?: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  const { t, lang } = useLang()
  const id = useId()
  const rangeId = useId()
  // What is being typed. It goes to the engine on Enter or on leaving the field;
  // otherwise the field shows the number in use.
  const [draft, setDraft] = useState<string | null>(null)
  const use = (text: string) => {
    if (text !== '') onChange(Math.min(max, Math.max(min, Number(text))))
    setDraft(null)
  }
  const [lowest, highest] = [formatNumber(min, lang), formatNumber(max, lang)]

  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-x-2 text-sm">
        <span id={id} className="font-semibold">
          {label}
        </span>
        {tag}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-x-3">
        <input
          type="range"
          aria-labelledby={id}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-11 w-full min-w-0 cursor-pointer accent-primary"
        />
        <input
          type="number"
          inputMode="decimal"
          aria-labelledby={id}
          aria-describedby={rangeId}
          min={min}
          max={max}
          step={step}
          value={draft ?? String(value)}
          onChange={(event) => {
            // An arrow key or the spinner steps the number and reports no inputType:
            // that is a choice already made, not typing.
            if ((event.nativeEvent as InputEvent).inputType) setDraft(event.target.value)
            else use(event.target.value)
          }}
          onBlur={() => draft !== null && use(draft)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && draft !== null) use(draft)
          }}
          className="num min-h-11 w-full rounded-control border border-line-strong bg-surface px-2 text-right md:min-h-9"
        />
        <span id={rangeId} className="num col-start-2 text-right text-xs text-fg-muted">
          {t(`${lowest} to ${highest}`, `${lowest} থেকে ${highest}`)}
        </span>
      </div>
    </div>
  )
}
