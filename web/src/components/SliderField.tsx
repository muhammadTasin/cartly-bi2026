import { useEffect, useId, useState, type ReactNode } from 'react'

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
  const id = useId()
  // The field keeps what is being typed ("0.", "") until it reads as a number.
  const [text, setText] = useState(String(value))
  useEffect(() => {
    setText((typed) => (typed !== '' && Number(typed) === value ? typed : String(value)))
  }, [value])

  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-x-2 text-sm">
        <span id={id} className="font-semibold">
          {label}
        </span>
        {tag}
      </p>
      <div className="flex items-center gap-3">
        <input
          type="range"
          aria-labelledby={id}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-primary"
        />
        <input
          type="number"
          inputMode="decimal"
          aria-labelledby={id}
          min={min}
          max={max}
          step={step}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            const typed = Number(event.target.value)
            if (event.target.value !== '' && typed >= min && typed <= max) onChange(typed)
          }}
          onBlur={() => setText(String(value))}
          className="num min-h-11 w-20 shrink-0 rounded-control border border-line-strong bg-surface px-2 text-right md:min-h-9"
        />
      </div>
    </div>
  )
}
