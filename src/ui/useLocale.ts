import { useSyncExternalStore } from 'react'
import {
  getLocale,
  setLocale,
  subscribe,
  t,
  type Locale,
  type Params,
} from '../i18n'

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, getLocale)
}

export function useT(): (key: string, params?: Params) => string {
  useLocale()
  return t
}

export function useSetLocale(): (locale: Locale) => void {
  return setLocale
}
