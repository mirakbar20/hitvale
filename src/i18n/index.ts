import { ru } from './ru'
import { en } from './en'

export type Locale = 'ru' | 'en'
export type Params = Record<string, string | number>

const CATALOGS: Record<Locale, Record<string, string>> = { ru, en }
const LOCALE_KEY = 'hitvale-locale'
const listeners = new Set<() => void>()

function detect(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_KEY)
    if (saved === 'ru' || saved === 'en') return saved
    const nav = typeof navigator !== 'undefined' ? navigator.language : 'ru'
    return nav.toLowerCase().startsWith('ru') ? 'ru' : 'en'
  } catch {
    return 'ru'
  }
}

let current: Locale = detect()

export function getLocale(): Locale {
  return current
}

export function setLocale(locale: Locale): void {
  if (locale === current) return
  current = locale
  try {
    localStorage.setItem(LOCALE_KEY, locale)
  } catch {
    /* ignore */
  }
  for (const fn of listeners) fn()
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

const RE_PARAM = /\{(\w+)\}/g

export function interpolate(template: string, params?: Params): string {
  if (!params) return template
  return template.replace(RE_PARAM, (_, key: string) => {
    if (!(key in params)) return `{${key}}`
    const value = params[key]
    if (typeof value === 'string' && value.startsWith('@')) {
      return t(value.slice(1))
    }
    return String(value)
  })
}

export function t(key: string, params?: Params): string {
  const table = CATALOGS[current]
  const raw = table[key] ?? CATALOGS.ru[key] ?? key
  return interpolate(raw, params)
}

export function hasKey(key: string, locale: Locale = current): boolean {
  return key in CATALOGS[locale]
}

export function localeTag(): string {
  return current === 'ru' ? 'ru-RU' : 'en-US'
}

export function numberLocale(): string {
  return localeTag()
}
