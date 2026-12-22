// The words for actions, modes and areas, used on more than one page.
import type { Action, Mode, Region } from './types'
import type { T } from './status'

export function actionName(action: Action, t: T): string {
  return {
    ship: t('Ship', 'পাঠিয়ে দিন'),
    message: t('Message', 'মেসেজে নিশ্চিত করুন'),
    address: t('Address check', 'ঠিকানা যাচাই'),
    call: t('Call', 'ফোন করুন'),
    prepay: t('Prepayment', 'অগ্রিম পেমেন্ট'),
  }[action]
}

export function modeName(mode: Mode, t: T): string {
  return { off: t('Off', 'বন্ধ'), watch: t('Watch', 'শুধু পরামর্শ'), auto: t('Auto', 'নিজে করবে') }[mode]
}

export function regionName(region: Region, t: T): string {
  return { dhaka: t('Dhaka', 'ঢাকা'), chattogram: t('Chattogram', 'চট্টগ্রাম'), other: t('Other districts', 'অন্যান্য জেলা') }[region]
}
