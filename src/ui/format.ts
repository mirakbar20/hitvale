import { getLocale, numberLocale, t } from '../i18n'
import { FLAVOR_EVENTS_EN, FLAVOR_EVENTS_RU } from '../i18n/flavor'
import type { LogEntry } from '../game/types'

export function money(v: number): string {
  const sign = v < 0 ? '−' : ''
  return `${sign}$${Math.abs(Math.round(v)).toLocaleString(numberLocale())}`
}

export function num(v: number): string {
  return Math.round(v).toLocaleString(numberLocale())
}

export function genreName(id: string): string {
  return t(`genre.${id}`)
}

export function regionName(id: string): string {
  return t(`region.${id}`)
}

export function certLabel(id: string): string {
  return t(`cert.${id}`)
}

export function modeLabel(id: string): string {
  return t(`mode.${id}`)
}

export function modeHint(id: string): string {
  return t(`mode.${id}.hint`)
}

export function flavorText(index: number): string {
  const list = getLocale() === 'en' ? FLAVOR_EVENTS_EN : FLAVOR_EVENTS_RU
  return list[index] ?? ''
}

export function logText(entry: LogEntry): string {
  if (entry.flavor !== undefined) return flavorText(entry.flavor)
  if (entry.key) return t(entry.key, entry.params)
  return entry.text ?? ''
}
