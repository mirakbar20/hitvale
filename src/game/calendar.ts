import type { CalendarState, CulturalResultState, GameState } from './types'

export type CulturalEventId =
  | 'winterStage'
  | 'fashionGala'
  | 'springFestival'
  | 'platinumAwards'
  | 'videoAwards'
  | 'yearEnd'

export type CulturalKind = 'festival' | 'gala' | 'awards'

export interface CulturalEventDef {
  id: CulturalEventId
  week: number
  kind: CulturalKind
  minFame: number
  fee: number
  threshold: number
  rewardCash: number
  rewardFame: number
  rewardRecognition: number
}

export const CALENDAR_EVENTS: CulturalEventDef[] = [
  {
    id: 'winterStage',
    week: 5,
    kind: 'festival',
    minFame: 0,
    fee: 800,
    threshold: 30,
    rewardCash: 4000,
    rewardFame: 3,
    rewardRecognition: 2,
  },
  {
    id: 'fashionGala',
    week: 12,
    kind: 'gala',
    minFame: 20,
    fee: 4000,
    threshold: 50,
    rewardCash: 0,
    rewardFame: 4,
    rewardRecognition: 4,
  },
  {
    id: 'springFestival',
    week: 18,
    kind: 'festival',
    minFame: 12,
    fee: 2500,
    threshold: 40,
    rewardCash: 6000,
    rewardFame: 3,
    rewardRecognition: 3,
  },
  {
    id: 'platinumAwards',
    week: 28,
    kind: 'awards',
    minFame: 35,
    fee: 8000,
    threshold: 60,
    rewardCash: 20000,
    rewardFame: 6,
    rewardRecognition: 5,
  },
  {
    id: 'videoAwards',
    week: 36,
    kind: 'awards',
    minFame: 25,
    fee: 3000,
    threshold: 45,
    rewardCash: 8000,
    rewardFame: 4,
    rewardRecognition: 5,
  },
  {
    id: 'yearEnd',
    week: 48,
    kind: 'gala',
    minFame: 15,
    fee: 2000,
    threshold: 40,
    rewardCash: 5000,
    rewardFame: 2,
    rewardRecognition: 3,
  },
]

export function calendarEventById(id: string | undefined | null): CulturalEventDef | undefined {
  if (!id) return undefined
  return CALENDAR_EVENTS.find((e) => e.id === id)
}

export function calendarYear(state: GameState): number {
  return state.startYear + Math.floor((Math.max(1, state.week) - 1) / 52)
}

export function calendarWeekOfYear(state: GameState): number {
  return ((Math.max(1, state.week) - 1) % 52) + 1
}

export type CulturalStatus =
  | 'open'
  | 'locked'
  | 'entered'
  | 'won'
  | 'lost'
  | 'missed'

export function culturalStatus(state: GameState, def: CulturalEventDef): CulturalStatus {
  const year = calendarYear(state)
  const result = state.calendar?.results?.[def.id]
  if (result && result.year === year) return result.won ? 'won' : 'lost'
  if (state.calendar?.entries?.[def.id] === year) return 'entered'
  if (calendarWeekOfYear(state) >= def.week) return 'missed'
  if (state.artist.fame < def.minFame || state.cash < def.fee) return 'locked'
  return 'open'
}

export function emptyCalendar(): CalendarState {
  return { entries: {}, results: {}, trophies: [] }
}

export type { CalendarState, CulturalResultState }
