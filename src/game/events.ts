import type { ArtistEventId, RivalLabel, GameState } from './types'

export interface EventOption {
  label: string
  hint: string
}

export interface ArtistEventDef {
  id: ArtistEventId
  title: string
  text: string
  options: EventOption[]
}

export const ARTIST_EVENTS: Record<ArtistEventId, ArtistEventDef> = {
  interview: {
    id: 'interview',
    title: 'Скандальное интервью',
    text: 'Журналист спрашивает артиста о его бывшем продюсере. Ответ может поднять шум в прессе — или разрушить отношения.',
    options: [
      { label: 'Ответить резко', hint: 'Слава +4, стресс +15, узнаваемость +2 везде' },
      { label: 'Уйти от ответа', hint: 'Без изменений' },
      { label: 'Пошутить', hint: 'Узнаваемость +3 в домашнем регионе, харизма-эффект' },
    ],
  },
  exhaustion: {
    id: 'exhaustion',
    title: 'Выгорание',
    text: 'Артист едва держится: три концерта за неделю и ни одного выходного. Нужно решение.',
    options: [
      { label: 'Отправить в отпуск', hint: '−$1 000, стресс −40, энергия +50' },
      { label: 'Договориться дотерпеть', hint: 'Стресс +20, но $2 000 компенсации от концертов' },
    ],
  },
  addiction: {
    id: 'addiction',
    title: 'Вечеринки заходят слишком далеко',
    text: 'Вокруг артиста всё чаще мелькают слухи о веществах. Команда просит вмешаться.',
    options: [
      { label: 'Оплатить реабилитацию', hint: '−$8 000, стресс −50, энергия +30' },
      { label: 'Игнорировать', hint: 'Энергия −20, стресс +25' },
    ],
  },
  conflict: {
    id: 'conflict',
    title: 'Конфликт с продюсером',
    text: 'Продюсер и артист спорят о звучании альбома. Оба ждут вашего решения.',
    options: [
      { label: 'Встать на сторону артиста', hint: '−$1 500, стресс −15, +слава' },
      { label: 'Встать на сторону продюсера', hint: 'Стресс +12, энергия +10' },
    ],
  },
  poach: {
    id: 'poach',
    title: 'Переманивание',
    text: 'Конкурирующий лейбл предлагает артисту контракт мечты. Он колеблется.',
    options: [
      { label: 'Поднять гонорар', hint: '−$10 000, артист остаётся' },
      { label: 'Отпустить', hint: 'Артист уходит, придёт новый' },
    ],
  },
  lawsuit: {
    id: 'lawsuit',
    title: 'Иск о плагиате',
    text: 'Юристы утверждают, что хит повторяет чужую мелодию. Требуют компенсацию.',
    options: [
      { label: 'Урегулировать', hint: '−$15 000' },
      { label: 'Идти в суд', hint: '50/50: −$30 000 или победа и +слава' },
    ],
  },
  award: {
    id: 'award',
    title: 'Премия года',
    text: 'Артиста номинировали на главную премию. Церемония уже на этой неделе.',
    options: [
      { label: 'Пойти на церемонию', hint: 'Слава +5, узнаваемость +2 везде' },
      { label: 'Пропустить', hint: 'Без изменений' },
    ],
  },
}

export const RIVAL_NAMES = [
  'Northline Records',
  'Velvet Arc',
  'Golden Mile',
  'Red Harbor Music',
  'Silver Press',
  'Октава',
] as const

export function rivalHitPower(rival: RivalLabel): number {
  return rival.power + rival.lastHit / 4
}

export function rivalPressure(state: GameState): number {
  const avg = state.rivals.reduce((a, r) => a + r.power, 0) / Math.max(1, state.rivals.length)
  return Math.min(0.35, avg / 400)
}
