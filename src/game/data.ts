import type { DifficultyId, FormatId, GenreId, RegionId, StaffRole } from './types'

export const DIFFICULTIES: Array<{
  id: DifficultyId
  name: string
  description: string
  startCash: number
  salaryMult: number
  eventChanceMult: number
  demandMult: number
  bankruptcy: boolean
}> = [
  {
    id: 'easy',
    name: 'Лёгкая',
    description: 'Больше стартовых денег, ниже зарплаты, реже события и выше спрос.',
    startCash: 45000,
    salaryMult: 0.8,
    eventChanceMult: 0.8,
    demandMult: 1.15,
    bankruptcy: true,
  },
  {
    id: 'normal',
    name: 'Обычная',
    description: 'Стандартный баланс HITVALE.',
    startCash: 20000,
    salaryMult: 1,
    eventChanceMult: 1,
    demandMult: 1,
    bankruptcy: true,
  },
  {
    id: 'hard',
    name: 'Сложная',
    description: 'Меньше денег, дороже штат, события чаще, спрос ниже.',
    startCash: 14000,
    salaryMult: 1.25,
    eventChanceMult: 1.2,
    demandMult: 0.9,
    bankruptcy: true,
  },
  {
    id: 'sandbox',
    name: 'Песочница',
    description: 'Большой капитал и никакого банкротства — для экспериментов.',
    startCash: 100000,
    salaryMult: 0,
    eventChanceMult: 0.5,
    demandMult: 1,
    bankruptcy: false,
  },
]

export function difficultyById(id: DifficultyId) {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1]
}

export const REGIONS: Array<{ id: RegionId; name: string; market: number }> = [
  { id: 'ru', name: 'Россия и СНГ', market: 1500 },
  { id: 'eu', name: 'Европа', market: 3600 },
  { id: 'us', name: 'Северная Америка', market: 5000 },
  { id: 'asia', name: 'Азия', market: 3000 },
  { id: 'latam', name: 'Латинская Америка', market: 1300 },
]

export const GENRES: Array<{ id: GenreId; name: string }> = [
  { id: 'rock', name: 'Рок' },
  { id: 'pop', name: 'Поп' },
  { id: 'electronic', name: 'Электроника' },
  { id: 'hiphop', name: 'Хип-хоп' },
  { id: 'folk', name: 'Фолк' },
]

export const FORMATS: Array<{ id: FormatId; name: string }> = [
  { id: 'vinyl', name: 'Винил' },
  { id: 'cassette', name: 'Кассета' },
  { id: 'cd', name: 'CD' },
  { id: 'digital', name: 'Цифра' },
]

export const STUDIO_TIERS = [
  { name: 'Гараж', mult: 0.8, weeklyCost: 120 },
  { name: 'Средняя студия', mult: 1.0, weeklyCost: 400 },
  { name: 'Топ-студия', mult: 1.25, weeklyCost: 1200 },
]

export const PRODUCER_TIERS = [
  { name: 'Новичок', mult: 0.9, cost: 300 },
  { name: 'Опытный', mult: 1.05, cost: 1000 },
  { name: 'Звезда', mult: 1.25, cost: 3500 },
]

export const WEEKLY_SALARY = 350
export const START_CASH = 20000
export const BANKRUPTCY_LIMIT = -50000

export const CERT_THRESHOLDS: Array<{ type: 'gold' | 'platinum' | 'diamond'; units: number }> = [
  { type: 'gold', units: 5000 },
  { type: 'platinum', units: 25000 },
  { type: 'diamond', units: 100000 },
]

export const PUBLISHER_CUT = 0.3
export const PUBLISHER_REACH = 1.35
export const PUBLISHER_ADVANCE = 2500

export const REISSUE_COOLDOWN_WEEKS = 26
export const REISSUE_BASE_COST = 2500

export const CAMPAIGN_TIERS = [
  { name: 'Местная', budget: 2000, weeks: 4, boost: 0.8 },
  { name: 'Региональная', budget: 6000, weeks: 6, boost: 1.6 },
  { name: 'Глобальная', budget: 15000, weeks: 8, boost: 3 },
]

export const CHART_SIZE = 40

export const TOUR_TICKET_PRICES = [20, 45, 90] as const
export const TOUR_WEEKLY_FIXED = 1200
export const TOUR_TRAVEL_COST = 400
export const TOUR_MAX_STOPS = 5

export const MERCH_TIERS = [
  { name: 'Футболки', unitCost: 6, price: 25 },
  { name: 'Постеры', unitCost: 2, price: 12 },
  { name: 'Спецтираж винила', unitCost: 9, price: 40 },
]

export const MERCH_RUNS = [250, 500, 1000, 2500] as const

export const FESTIVAL_COST = 25000

export const INCOME_TAX = 0.15

export const STAFF_ROLES: Array<{
  id: StaffRole
  name: string
  salary: number
  description: string
}> = [
  {
    id: 'promo',
    name: 'Промо-менеджер',
    salary: 400,
    description: 'Рекламные кампании дешевле на 20%.',
  },
  {
    id: 'accountant',
    name: 'Бухгалтер',
    salary: 300,
    description: 'Налог на прибыль ниже на 5 п.п. (15% → 10%).',
  },
  {
    id: 'lawyer',
    name: 'Юрист',
    salary: 350,
    description: 'Переиздания дешевле на 30%.',
  },
  {
    id: 'producer',
    name: 'Штатный продюсер',
    salary: 600,
    description: 'Аванс продюсера при старте проекта не списывается.',
  },
]

export const AUTO_PROMO_BUDGET = 2000
export const AUTO_MERCH_MIN_STOCK = 100
export const AUTO_MERCH_BATCH = 250
