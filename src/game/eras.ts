import type { FormatId, GenreId, RegionId } from './types'

export type EraId = 'vinyl' | 'cassette' | 'cd' | 'digital' | 'streaming'

export interface Era {
  id: EraId
  name: string
  short: string
  fromYear: number
  toYear: number
  description: string
  formatWeight: Record<FormatId, number>
  formatPrice: Record<FormatId, number>
  formatCost: Record<FormatId, number>
  piracy: number
  radio: number
  tv: number
  internet: number
  decay: number
  recognitionDecay: number
  genreDemand: Record<GenreId, number>
  regionWeight: Record<RegionId, number>
}

export const ERAS: Era[] = [
  {
    id: 'vinyl',
    name: 'Эпоха винила',
    short: 'Винил',
    fromYear: 1950,
    toYear: 1969,
    description:
      'Пластинки, радио и музыкальные магазины. Региональная дистрибуция, всё держится на живых выступлениях и эфирах.',
    formatWeight: { vinyl: 1, cassette: 0, cd: 0, digital: 0 },
    formatPrice: { vinyl: 14, cassette: 8, cd: 10, digital: 6 },
    formatCost: { vinyl: 3.2, cassette: 1.4, cd: 1.1, digital: 0.05 },
    piracy: 0.02,
    radio: 1,
    tv: 0.2,
    internet: 0,
    decay: 0.92,
    recognitionDecay: 0.004,
    genreDemand: { rock: 1.2, pop: 1.1, folk: 1, electronic: 0.5, hiphop: 0.3 },
    regionWeight: { ru: 0.5, eu: 1, us: 1.3, asia: 0.4, latam: 0.5 },
  },
  {
    id: 'cassette',
    name: 'Эпоха кассет',
    short: 'Кассеты',
    fromYear: 1970,
    toYear: 1982,
    description:
      'Кассеты делают музыку переносной. Растёт телевидение, появляются первые большие туры и стадионы.',
    formatWeight: { vinyl: 0.7, cassette: 0.9, cd: 0, digital: 0 },
    formatPrice: { vinyl: 14, cassette: 9, cd: 10, digital: 6 },
    formatCost: { vinyl: 3.2, cassette: 1.5, cd: 1.1, digital: 0.05 },
    piracy: 0.08,
    radio: 1,
    tv: 0.5,
    internet: 0,
    decay: 0.91,
    recognitionDecay: 0.0045,
    genreDemand: { rock: 1.2, pop: 1.15, folk: 0.9, electronic: 0.8, hiphop: 0.5 },
    regionWeight: { ru: 0.6, eu: 1.1, us: 1.3, asia: 0.6, latam: 0.6 },
  },
  {
    id: 'cd',
    name: 'Эпоха CD',
    short: 'CD',
    fromYear: 1983,
    toYear: 1999,
    description:
      'Цифровой звук, дорогие клипы и глобальные чарты. К концу эпохи продажи начинают подтачивать пиратство.',
    formatWeight: { vinyl: 0.3, cassette: 0.5, cd: 1.3, digital: 0 },
    formatPrice: { vinyl: 15, cassette: 9, cd: 12, digital: 6 },
    formatCost: { vinyl: 3.4, cassette: 1.5, cd: 1.2, digital: 0.05 },
    piracy: 0.15,
    radio: 0.9,
    tv: 0.9,
    internet: 0.2,
    decay: 0.9,
    recognitionDecay: 0.005,
    genreDemand: { rock: 1.1, pop: 1.2, folk: 0.7, electronic: 1, hiphop: 1 },
    regionWeight: { ru: 0.7, eu: 1.2, us: 1.3, asia: 0.9, latam: 0.8 },
  },
  {
    id: 'digital',
    name: 'Эпоха цифры',
    short: 'Цифра',
    fromYear: 2000,
    toYear: 2009,
    description:
      'Пиратские сети и легальные загрузки. Альбомы теряют смысл, синглы и коллаборации выходят на первый план.',
    formatWeight: { vinyl: 0.1, cassette: 0.05, cd: 0.7, digital: 0.8 },
    formatPrice: { vinyl: 16, cassette: 9, cd: 12, digital: 7 },
    formatCost: { vinyl: 3.6, cassette: 1.5, cd: 1.2, digital: 0.03 },
    piracy: 0.45,
    radio: 0.6,
    tv: 0.5,
    internet: 1,
    decay: 0.85,
    recognitionDecay: 0.0065,
    genreDemand: { rock: 1, pop: 1.1, folk: 0.6, electronic: 1.1, hiphop: 1.2 },
    regionWeight: { ru: 0.8, eu: 1.2, us: 1.2, asia: 1.1, latam: 0.9 },
  },
  {
    id: 'streaming',
    name: 'Эпоха стриминга',
    short: 'Стриминг',
    fromYear: 2010,
    toYear: 2100,
    description:
      'Плейлисты, вирусные хиты и вечный каталог. Винил возвращается как премиум-формат для фанатов.',
    formatWeight: { vinyl: 0.15, cassette: 0.03, cd: 0.15, digital: 1.5 },
    formatPrice: { vinyl: 24, cassette: 12, cd: 14, digital: 8 },
    formatCost: { vinyl: 4.5, cassette: 1.8, cd: 1.4, digital: 0.01 },
    piracy: 0.3,
    radio: 0.4,
    tv: 0.3,
    internet: 1.3,
    decay: 0.8,
    recognitionDecay: 0.008,
    genreDemand: { rock: 0.9, pop: 1.2, folk: 0.7, electronic: 1.1, hiphop: 1.3 },
    regionWeight: { ru: 0.9, eu: 1.2, us: 1.3, asia: 1.3, latam: 1.1 },
  },
]

export function eraForYear(year: number): Era {
  const found = ERAS.find((e) => year >= e.fromYear && year <= e.toYear)
  return found ?? (year < ERAS[0].fromYear ? ERAS[0] : ERAS[ERAS.length - 1])
}

export function eraById(id: EraId): Era {
  return ERAS.find((e) => e.id === id) ?? ERAS[0]
}

export const START_YEARS = [1950, 1970, 1983, 2000, 2010]

export function formatAvailable(era: Era, format: FormatId): boolean {
  return era.formatWeight[format] > 0
}
