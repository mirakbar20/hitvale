import { GENRES, REGIONS } from '../game/data'

export function money(v: number): string {
  const sign = v < 0 ? '−' : ''
  return `${sign}$${Math.abs(Math.round(v)).toLocaleString('ru-RU')}`
}

export function num(v: number): string {
  return Math.round(v).toLocaleString('ru-RU')
}

export function genreName(id: string): string {
  return GENRES.find((g) => g.id === id)?.name ?? id
}

export function regionName(id: string): string {
  return REGIONS.find((r) => r.id === id)?.name ?? id
}

export const CERT_LABEL: Record<string, string> = {
  gold: 'Золото',
  platinum: 'Платина',
  diamond: 'Бриллиант',
}

export const MODE_LABEL: Record<string, string> = {
  work: 'Работа',
  focus: 'Фокус',
  chill: 'Отдых',
}

export const MODE_HINT: Record<string, string> = {
  work: 'Обычный темп: пишет песни и постепенно восстанавливается.',
  focus: 'Больше сил на запись, но растёт стресс.',
  chill: 'Полный отдых: быстро снимает стресс и восстанавливает энергию.',
}
