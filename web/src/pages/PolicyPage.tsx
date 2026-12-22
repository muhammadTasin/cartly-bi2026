import { PageHeader, Panel } from '@/components/layout/Page'
import { SliderField } from '@/components/SliderField'
import { SourceTag } from '@/components/Tag'
import { Button } from '@/components/ui/button'
import { useAppData } from '@/data/useData'
import { actionName, modeName } from '@/domain/labels'
import { choose } from '@/domain/policy'
import type { T } from '@/domain/status'
import { ACTION_IDS, MODES, type Action, type ActionId } from '@/domain/types'
import { useLang } from '@/i18n/lang'
import { formatNumber, formatTaka } from '@/lib/format'
import { usePolicy, type Param } from '@/state/PolicyState'

function about(id: ActionId, t: T): string {
  return {
    message: t('A Bangla WhatsApp or SMS asks the customer to confirm.', 'বাংলা WhatsApp বা SMS পাঠিয়ে ক্রেতাকে অর্ডার নিশ্চিত করতে বলা হয়।'),
    address: t(
      'Ask for a landmark or map pin. It helps only when the customer cannot be reached.',
      'কাছের চেনা জায়গা বা ম্যাপে অবস্থান চাওয়া হয়। ক্রেতাকে খুঁজে না পাওয়ার ঝুঁকিতেই এটি কাজে লাগে।',
    ),
    call: t('An agent confirms the order by phone.', 'একজন কর্মী ফোনে অর্ডার নিশ্চিত করেন।'),
    prepay: t('Ask for up to Tk 100, never above 10% of the price, ahead by bKash or Nagad, on very risky orders only.', 'শুধু খুব ঝুঁকির অর্ডারে bKash বা Nagad-এ সর্বোচ্চ ৳১০০ অগ্রিম চাওয়া হয়, যা কখনো দামের ১০%-এর বেশি নয়।'),
  }[id]
}

const COST_MAX: Record<ActionId, number> = { message: 5, address: 20, call: 40, prepay: 20 }
const tenth = (value: number) => Math.round(value * 10) / 10

export function PolicyPage() {
  const { orders, config: file } = useAppData()
  const { config, setMode, setParam, reset } = usePolicy()
  const { t, lang } = useLang()

  const decisions = orders.map((order) => choose(order, config))
  const suggested = (id: Action) => decisions.filter((d) => d.recommended === id).length
  const done = (id: Action) => decisions.filter((d) => d.executed === id).length
  const perThousand = (total: number) => formatTaka(orders.length ? (total / orders.length) * 1000 : 0, lang, { maximumFractionDigits: 0 })
  const count = (n: number) => formatNumber(n, lang)
  const tag = (id: ActionId, field: Param) => {
    const start = file.actions.find((a) => a.id === id)![field]
    // Shares are shown to a tenth of a percent, so a smaller difference is not a change anyone made.
    const tolerance = field === 'cost_tk' ? 1e-9 : 0.0005
    return <SourceTag kind={start.kind} changed={Math.abs(config.actions[id][field] - start.value) > tolerance} />
  }
  const sampleName = t(
    `On the ${count(orders.length)} sample orders, before staff changes`,
    `${count(orders.length)}টি নমুনা অর্ডারে, কর্মী পদক্ষেপ বদলানোর আগে`,
  )
  const cell = 'num border-b border-line px-3 py-2 text-right'

  return (
    <>
      <PageHeader
        title={t('What the engine may do on its own', 'ইঞ্জিন নিজে থেকে কী করতে পারবে')}
        description={t(
          'Watch only suggests. Auto does it. Off ignores it. Change one and the counts move.',
          '“শুধু পরামর্শ” থাকলে ইঞ্জিন কেবল জানায়, “নিজে করবে” থাকলে কাজটি করে, “বন্ধ” থাকলে বাদ যায়। বদলালেই সংখ্যা বদলাবে।',
        )}
        actions={
          <Button onClick={reset}>{t('Reset to starting values', 'শুরুর সেটিংসে ফিরে যান')}</Button>
        }
      />
      <p className="mb-4 rounded-panel border-l-4 border-primary bg-surface px-3 py-2 text-sm font-semibold">
        {t('This sample does not reproduce the financial model.', 'এই নমুনা থেকে আর্থিক মডেলের হিসাব পাওয়া যায় না।')}
      </p>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title={t('Actions', 'পদক্ষেপ')}>
          {ACTION_IDS.map((id) => {
            const rule = config.actions[id]
            return (
              <fieldset key={id} className="border-b border-line px-4 py-3 last:border-b-0">
                <legend className="sr-only">{actionName(id, t)}</legend>
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1 basis-64">
                    <h3 className="text-lg" aria-hidden>
                      {actionName(id, t)}
                    </h3>
                    <p className="text-sm text-fg-muted">{about(id, t)}</p>
                  </div>
                  <div role="radiogroup" aria-label={t(`Mode for ${actionName(id, t)}`, `${actionName(id, t)}: মোড`)} className="inline-flex rounded-control bg-surface-sunk p-0.5">
                    {MODES.map((mode) => (
                      <label
                        key={mode}
                        className="flex min-h-11 cursor-pointer items-center rounded-chip border-2 border-transparent px-3 text-sm font-semibold text-fg-muted has-[:checked]:border-primary has-[:checked]:bg-surface has-[:checked]:text-fg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary md:min-h-9"
                      >
                        <input type="radio" name={`mode-${id}`} className="sr-only" checked={config.modes[id] === mode} onChange={() => setMode(id, mode)} />
                        {modeName(mode, t)}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-x-6 gap-y-2">
                  <SliderField
                    label={t('Cost per order (Tk)', 'প্রতি অর্ডারে খরচ (৳)')}
                    tag={tag(id, 'cost_tk')}
                    value={rule.cost_tk}
                    max={COST_MAX[id]}
                    step={0.5}
                    onChange={(v) => setParam(id, 'cost_tk', v)}
                  />
                  <SliderField
                    label={
                      id === 'address'
                        ? t('Unreachable failures it prevents (%)', 'ক্রেতাকে না পেয়ে ব্যর্থ ডেলিভারির যত ভাগ ঠেকায় (%)')
                        : t('Failures it prevents (%)', 'ব্যর্থ ডেলিভারির যত ভাগ ঠেকায় (%)')
                    }
                    tag={tag(id, 'effect')}
                    value={tenth(rule.effect * 100)}
                    max={100}
                    step={0.1}
                    onChange={(v) => setParam(id, 'effect', tenth(v) / 100)}
                  />
                  {id === 'prepay' ? (
                    <SliderField
                      label={t('Only when risk is at least (%)', 'ঝুঁকি অন্তত কত হলে (%)')}
                      tag={tag(id, 'min_risk')}
                      value={tenth(rule.min_risk * 100)}
                      max={100}
                      step={1}
                      onChange={(v) => setParam(id, 'min_risk', tenth(v) / 100)}
                    />
                  ) : null}
                </div>
                <p className="num mt-1 text-sm text-fg-muted">
                  {t(
                    `Suggested for ${count(suggested(id))} orders. Done automatically for ${count(done(id))}.`,
                    `${count(suggested(id))}টি অর্ডারে পরামর্শ। নিজে থেকে করা হবে ${count(done(id))}টিতে।`,
                  )}
                </p>
              </fieldset>
            )
          })}
        </Panel>

        <div className="order-first space-y-4 lg:sticky lg:top-20 lg:order-none">
          <Panel title={sampleName}>
            <table className="w-full text-sm" aria-label={sampleName}>
              <thead className="bg-surface-sunk text-fg-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">
                    {t('Action', 'পদক্ষেপ')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    {t('Suggested', 'পরামর্শ')}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    {t('Automatic', 'নিজে থেকে')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {(['ship', ...ACTION_IDS] as Action[]).map((id) => (
                  <tr key={id}>
                    <th scope="row" className="border-b border-line px-3 py-2 text-left font-semibold">
                      {actionName(id, t)}
                    </th>
                    <td className={cell}>{count(suggested(id))}</td>
                    <td className={cell}>{count(done(id))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-3 py-3">
              <h3 className="text-sm text-fg-muted">{t('Expected gain per 1,000 orders', `প্রতি ${count(1000)} অর্ডারে প্রত্যাশিত লাভ`)}</h3>
              <dl className="mt-1">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-sm">{t('If every suggestion is followed', 'সব পরামর্শ মানলে')}</dt>
                  <dd className="num whitespace-nowrap font-display text-xl font-bold">{perThousand(decisions.reduce((sum, d) => sum + d.value_tk, 0))}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-sm">{t('From actions on Auto', '“নিজে করবে” পদক্ষেপ থেকে')}</dt>
                  <dd className="num whitespace-nowrap font-display text-xl font-bold">
                    {perThousand(decisions.reduce((sum, d) => sum + (d.executed === 'ship' ? 0 : d.value_tk), 0))}
                  </dd>
                </div>
              </dl>
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}
