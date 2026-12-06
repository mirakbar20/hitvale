import type { AgeBracketId, Artist, ArtistStats, BackgroundId, PlayerProfile } from './types'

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
}

export const BACKGROUNDS: Background[] = [
  { id: 'punk', stat: 'uniqueSound', bonus: 3, startFame: 1 },
  { id: 'pop', stat: 'charisma', bonus: 3, startFame: 2 },
  { id: 'folk', stat: 'songwriting', bonus: 3, startFame: 0 },
  { id: 'dj', stat: 'uniqueSound', bonus: 3, startFame: 1 },
  { id: 'heir', stat: 'charisma', bonus: 2, startFame: 3 },
  { id: 'choir', stat: 'songwriting', bonus: 2, startFame: 0 },
  { id: 'street', stat: 'collaborative', bonus: 2, startFame: 0 },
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
