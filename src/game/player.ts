import type { AgeBracketId, Artist, ArtistStats, BackgroundId, Persona, PlayerProfile } from './types'

export const NEUTRAL_PERSONA: Persona = {
  scandal: 50,
  artistry: 50,
  commerce: 50,
  loyalty: 50,
}

export interface AgeBracket {
  id: AgeBracketId
  min: number
  max: number
  startFame: number
  energyCap: number
  regen: number
}

export const AGE_BRACKETS: AgeBracket[] = [
  { id: 'teen', min: 16, max: 19, startFame: 0, energyCap: 100, regen: 1.15 },
  { id: 'rising', min: 20, max: 24, startFame: 2, energyCap: 100, regen: 1.05 },
  { id: 'star', min: 25, max: 29, startFame: 5, energyCap: 95, regen: 1 },
  { id: 'veteran', min: 30, max: 39, startFame: 8, energyCap: 85, regen: 0.9 },
  { id: 'legend', min: 40, max: 60, startFame: 10, energyCap: 75, regen: 0.8 },
]

export interface Background {
  id: BackgroundId
  stat: keyof ArtistStats
  bonus: number
  startFame: number
  persona: Persona
}

export const BACKGROUNDS: Background[] = [
  {
    id: 'punk',
    stat: 'uniqueSound',
    bonus: 3,
    startFame: 1,
    persona: { scandal: 65, artistry: 60, commerce: 30, loyalty: 45 },
  },
  {
    id: 'pop',
    stat: 'charisma',
    bonus: 3,
    startFame: 2,
    persona: { scandal: 40, artistry: 35, commerce: 75, loyalty: 55 },
  },
  {
    id: 'folk',
    stat: 'songwriting',
    bonus: 3,
    startFame: 0,
    persona: { scandal: 25, artistry: 75, commerce: 30, loyalty: 50 },
  },
  {
    id: 'dj',
    stat: 'uniqueSound',
    bonus: 3,
    startFame: 1,
    persona: { scandal: 55, artistry: 65, commerce: 45, loyalty: 35 },
  },
  {
    id: 'heir',
    stat: 'charisma',
    bonus: 2,
    startFame: 3,
    persona: { scandal: 35, artistry: 30, commerce: 80, loyalty: 25 },
  },
  {
    id: 'choir',
    stat: 'songwriting',
    bonus: 2,
    startFame: 0,
    persona: { scandal: 15, artistry: 50, commerce: 35, loyalty: 70 },
  },
  {
    id: 'street',
    stat: 'collaborative',
    bonus: 2,
    startFame: 0,
    persona: { scandal: 40, artistry: 45, commerce: 40, loyalty: 65 },
  },
]

export const DEFAULT_AGE = 24
export const MIN_AGE = 16
export const MAX_AGE = 60

export function ageBracketFor(age: number): AgeBracket {
  return (
    AGE_BRACKETS.find((b) => age >= b.min && age <= b.max) ??
    AGE_BRACKETS[AGE_BRACKETS.length - 1]
  )
}

export function backgroundById(id: string | undefined): Background {
  return BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[BACKGROUNDS.length - 1]
}

export function clampAge(age: number): number {
  if (!Number.isFinite(age)) return DEFAULT_AGE
  return Math.min(MAX_AGE, Math.max(MIN_AGE, Math.round(age)))
}

export function defaultProfile(artist: Pick<Artist, 'name'>): PlayerProfile {
  return {
    name: artist.name,
    stageName: artist.name,
    age: DEFAULT_AGE,
    backgroundId: 'street',
  }
}

export function normalizeProfile(
  profile: Partial<PlayerProfile> | undefined,
  artist: Pick<Artist, 'name'>,
): PlayerProfile {
  const fallback = defaultProfile(artist)
  const name = (profile?.name ?? '').trim() || fallback.name
  const stageName = (profile?.stageName ?? '').trim() || name
  return {
    name,
    stageName,
    age: clampAge(profile?.age ?? fallback.age),
    backgroundId: backgroundById(profile?.backgroundId).id,
  }
}

export function applyProfile(artist: Artist, profile: PlayerProfile): Artist {
  const bracket = ageBracketFor(profile.age)
  const background = backgroundById(profile.backgroundId)
  const next: Artist = {
    ...artist,
    name: profile.stageName || artist.name,
    stats: { ...artist.stats },
    persona: { ...background.persona },
  }
  const stat = next.stats[background.stat]
  next.stats[background.stat] = Math.min(100, stat + background.bonus)
  next.fame = Math.min(100, next.fame + bracket.startFame + background.startFame)
  next.stats.energy = Math.min(next.stats.energy, bracket.energyCap)
  return next
}

export function artistAge(startAge: number, startYear: number, year: number): number {
  return clampAge(startAge + Math.max(0, year - startYear))
}
