import { useState, type FormEvent } from 'react'

import { Fact } from '@/components/layout/Page'
import { Button } from '@/components/ui/button'
import { Drawer } from '@/components/ui/drawer'
import { useAppData } from '@/data/useData'
import { actionName, modeName, regionName } from '@/domain/labels'
import type { OrderRow } from '@/domain/orders'
import { actionValue } from '@/domain/policy'
import type { T } from '@/domain/status'
import { ACTION_IDS, modelInput, type Action, type ActionId } from '@/domain/types'
import { useLang } from '@/i18n/lang'
import { formatFixed, formatNumber, formatPercent, formatTaka } from '@/lib/format'
import { usePolicy } from '@/state/PolicyState'

function categoryName(category: string, t: T): string {
  const names: Record<string, string> = {
    fashion: t('Fashion', 'ফ্যাশন'),
    home: t('Home goods', 'ঘরের জিনিস'),
    electronics: t('Electronics', 'ইলেকট্রনিক্স'),
    beauty: t('Beauty', 'রূপচর্চার পণ্য'),
  }
  return names[category] ?? category
}

/** What this means for the parcel, in one line. */
function effectLine(row: OrderRow, mode: string | undefined, t: T): string {
  if (row.override) return t('Set by staff for this order.', 'এই অর্ডারের পদক্ষেপ কর্মী ঠিক করেছেন।')
  if (row.action === 'ship') return t('It ships as normal.', 'স্বাভাবিকভাবে পাঠানো হবে।')
  if (mode === 'auto') return t('The engine does this on its own.', 'ইঞ্জিন নিজেই এটি করবে।')
  return t('Suggested only: the order ships unless staff act.', 'কর্মী কিছু না করলে অর্ডারটি স্বাভাবিকভাবেই যাবে।')
}

export function OrderDrawer({ row, onClose }: { row: OrderRow | undefined; onClose: () => void }) {
  const { t, lang } = useLang()
  return (
    <Drawer
      open={row !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={t(`Order ${row?.order.order_id}`, `অর্ডার ${row?.order.order_id}`)}
      subtitle={
        row?.order.is_cod
          ? t('Synthetic data. Cash on delivery.', 'কৃত্রিম ডেটা। ক্যাশ অন ডেলিভারি।')
          : t('Synthetic data. Paid in advance.', 'কৃত্রিম ডেটা। টাকা আগেই দেওয়া।')
      }
    >
      {row ? <Details key={row.order.order_id} row={row} lang={lang} /> : null}
    </Drawer>
  )
}

function Details({ row, lang }: { row: OrderRow; lang: 'en' | 'bn' }) {
  const { t } = useLang()
  const { model } = useAppData()
  const { config } = usePolicy()
  const { order, decision, override, action, value } = row
  const mode = action === 'ship' ? undefined : config.modes[action]
  const fee = modelInput(model, 'cod_fee_tk')
  const allOff = ACTION_IDS.every((id) => config.modes[id] === 'off')

  const gain = (worth: number) => formatTaka(worth, lang, { minimumFractionDigits: 2 })

  /** Why the order ships. An action that is off or not yet allowed was not judged, so say so. */
  const nothingWorthIt = () => {
    const off = ACTION_IDS.some((id) => config.modes[id] === 'off')
    const held = ACTION_IDS.some(
      (id) => config.modes[id] !== 'off' && order.p_fail < config.actions[id].min_risk && actionValue(id, order, config) > 0,
    )
    if (off && held)
      return t(
        'No action that is turned on and allowed at this risk is worth its cost.',
        'চালু থাকা যেসব পদক্ষেপ এই ঝুঁকিতে নেওয়া যায়, সেগুলোর কোনোটিতেই খরচ পোষায় না।',
      )
    if (off) return t('No action that is turned on is worth its cost at this risk.', 'চালু থাকা কোনো পদক্ষেপেই এই ঝুঁকিতে খরচ পোষায় না।')
    if (held) return t('No action allowed at this risk is worth its cost.', 'এই ঝুঁকিতে যেসব পদক্ষেপ নেওয়া যায়, সেগুলোর কোনোটিতেই খরচ পোষায় না।')
    return t('No action is worth its cost at this risk.', 'এই ঝুঁকিতে কোনো পদক্ষেপেই খরচ পোষায় না।')
  }

  const why = override
    ? t(`Reason given: ${override.reason}`, `কারণ: ${override.reason}`)
    : !order.is_cod
      ? t('The order is already paid, so it ships without checks.', 'টাকা আগেই দেওয়া, তাই কোনো যাচাই ছাড়াই পাঠানো হবে।')
      : allOff
        ? t('Every action is turned off, so the order ships.', 'সব পদক্ষেপ বন্ধ, তাই অর্ডারটি পাঠানো হবে।')
        : action === 'ship'
          ? nothingWorthIt()
          : t(`Highest expected gain after its cost: ${gain(value)}.`, `খরচ বাদ দিয়ে প্রত্যাশিত লাভ সবচেয়ে বেশি: ${gain(value)}।`)

  /** The value of one action, or why it was not weighed. */
  const weighed = (id: Action): string => {
    const worth = decision.values[id]
    if (worth !== undefined) return gain(worth)
    if (!order.is_cod) return t('Not checked: already paid', 'যাচাই হয় না: টাকা দেওয়া')
    const rule = config.actions[id as ActionId]
    if (config.modes[id as ActionId] === 'off') return t('Turned off', 'বন্ধ আছে')
    return t(`Only from ${formatPercent(rule.min_risk, lang)} risk`, `ঝুঁকি ${formatPercent(rule.min_risk, lang)} বা বেশি হলে তবেই`)
  }

  return (
    <div className="space-y-5 pb-2">
      <dl className="grid grid-cols-2 border-l border-t border-line sm:grid-cols-3">
        <Fact label={t('Area', 'এলাকা')}>{regionName(order.region, t)}</Fact>
        <Fact label={t('Amount', 'টাকার পরিমাণ')}>{formatTaka(order.amount_tk, lang)}</Fact>
        <Fact label={t('Chance it fails', 'ব্যর্থ হওয়ার ঝুঁকি')}>{formatPercent(order.p_fail, lang, { minimumFractionDigits: 1 })}</Fact>
        <Fact label={t('Earlier orders', 'আগের অর্ডার')}>{formatNumber(order.past_orders, lang)}</Fact>
        <Fact label={t('Sent back before', 'আগে ফেরত গেছে')}>{formatNumber(order.past_refusals, lang)}</Fact>
        <Fact label={t('Category', 'পণ্যের ধরন')}>{categoryName(order.category, t)}</Fact>
      </dl>

      <section data-testid="decision" className="border-l-4 border-primary bg-primary-tint px-3 py-2">
        <h3 className="text-sm text-fg-muted">{t('What happens', 'কী করা হবে')}</h3>
        <p className="font-display text-3xl font-bold">{actionName(action, t)}</p>
        <p className="text-sm">
          {mode && !override ? <strong>{t(`${modeName(mode, t)}.`, `${modeName(mode, t)}।`)} </strong> : null}
          {effectLine(row, mode, t)}
        </p>
      </section>

      <section>
        <h3 className="text-lg">{t('Why this action', 'কেন এই পদক্ষেপ')}</h3>
        <p className="text-sm">{why}</p>
        {action === 'prepay' ? (
          <p className="mt-1 text-sm">
            {t(
              'The order is held, not blocked. The customer can confirm, pay ahead up to Tk 100, never above 10% of the price (taken off the bill), or talk to a person.',
              'অর্ডারটি হোল্ডে রাখা হয়, ব্লক করা হয় না। ক্রেতা অর্ডার নিশ্চিত করতে পারেন, সর্বোচ্চ ৳১০০ অগ্রিম দিতে পারেন, যা কখনো দামের ১০%-এর বেশি হবে না (বিল থেকে বাদ যাবে), বা একজন কর্মীর সঙ্গে কথা বলতে পারেন।',
            )}
          </p>
        ) : null}
      </section>

      <section>
        <h3 className="text-lg">{t('What stands out about this order', 'অর্ডারটিতে যা চোখে পড়ে')}</h3>
        <ul className="list-disc pl-5 text-sm">
          {order.reasons.map((reason) => (
            <li key={reason.code}>{reason[lang]}</li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-lg">{t('Expected gain of each action', 'প্রতিটি পদক্ষেপের প্রত্যাশিত লাভ')}</h3>
        <dl className="text-sm">
          {(['ship', ...ACTION_IDS] as Action[]).map((id) => (
            <div key={id} className="flex justify-between gap-4 border-b border-line py-1">
              <dt className={id === decision.recommended ? 'font-semibold' : ''}>
                {actionName(id, t)}
                {id === decision.recommended ? <span className="ml-2 text-xs text-primary">{t('engine’s choice', 'ইঞ্জিনের বাছাই')}</span> : null}
              </dt>
              <dd className="num text-right">{weighed(id)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-fg-muted">
          {t(
            `Two standard messages go to every order. The Tk ${formatFixed(fee, lang, 0)} cash fee is the same for every cash customer and plays no part in this decision.`,
            `প্রতিটি অর্ডারে দুটি সাধারণ মেসেজ যায়। ক্যাশ অন ডেলিভারির ${formatTaka(fee, lang)} ফি সব ক্রেতার জন্য একই, এই সিদ্ধান্তে এর কোনো ভূমিকা নেই।`,
          )}
        </p>
      </section>

      <OverrideForm row={row} />
    </div>
  )
}

function OverrideForm({ row }: { row: OrderRow }) {
  const { t } = useLang()
  const { addOverride } = usePolicy()
  // A prepaid order has nothing left to ask for in advance.
  const options = (['ship', ...ACTION_IDS] as Action[]).filter((id) => id !== row.action && (row.order.is_cod || id !== 'prepay'))
  const [picked, setPicked] = useState<Action>()
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)
  const [saved, setSaved] = useState(false)
  const to = picked && options.includes(picked) ? picked : options[0]!

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!reason.trim()) {
      setMissing(true)
      setSaved(false)
      event.currentTarget.querySelector('textarea')?.focus()
      return
    }
    addOverride({ orderId: row.order.order_id, from: row.action, to, reason: reason.trim(), at: new Date().toISOString() })
    setReason('')
    setPicked(undefined)
    setMissing(false)
    setSaved(true)
  }

  const field = 'mt-1 w-full rounded-control border border-line-strong bg-surface px-2 font-normal'
  return (
    <form onSubmit={save} noValidate className="space-y-3 rounded-panel border border-line-strong p-3">
      <h3 className="text-lg">{t('Change the action', 'পদক্ষেপ বদলান')}</h3>
      <label className="block text-sm font-semibold">
        {t('New action', 'নতুন পদক্ষেপ')}
        <select value={to} onChange={(event) => setPicked(event.target.value as Action)} className={`${field} min-h-11 md:min-h-10`}>
          {options.map((id) => (
            <option key={id} value={id}>
              {actionName(id, t)}
            </option>
          ))}
        </select>
      </label>
      <div>
        <label htmlFor="override-reason" className="block text-sm font-semibold">
          {t('Reason (needed)', 'কারণ (লিখতেই হবে)')}
        </label>
        <textarea
          id="override-reason"
          rows={2}
          value={reason}
          required
          aria-invalid={missing}
          aria-describedby={missing ? 'override-error' : undefined}
          onChange={(event) => {
            setReason(event.target.value)
            setSaved(false)
          }}
          className={`${field} py-2 text-base`}
        />
        {missing && !reason.trim() ? (
          <p id="override-error" role="alert" className="text-sm font-semibold text-danger">
            {t('Write a reason before saving.', 'সেভ করার আগে কারণ লিখুন।')}
          </p>
        ) : null}
      </div>
      <Button type="submit" variant="primary">
        {t('Save override', 'পরিবর্তন সেভ করুন')}
      </Button>
      <p role="status" className="text-sm text-success">
        {saved ? t('Saved to the override log.', 'পরিবর্তনের লগে সেভ হয়েছে।') : ''}
      </p>
    </form>
  )
}
