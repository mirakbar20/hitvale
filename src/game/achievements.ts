import type { GameState } from './types'

export interface AchievementDef {
  id: string
  check: (state: GameState) => boolean
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstRelease', check: (s) => s.releases.length >= 1 },
  { id: 'gold', check: (s) => s.releases.some((r) => r.certification !== null) },
  {
    id: 'platinum',
    check: (s) =>
      s.releases.some((r) => r.certification === 'platinum' || r.certification === 'diamond'),
  },
  { id: 'diamond', check: (s) => s.releases.some((r) => r.certification === 'diamond') },
  { id: 'chartTop', check: (s) => s.releases.some((r) => r.chartPeak === 1) },
  { id: 'tour', check: (s) => (s.toursCompleted ?? 0) >= 1 },
  { id: 'festival', check: (s) => s.lastFestivalYear !== null },
  { id: 'award', check: (s) => s.awards >= 1 },
  { id: 'millionaire', check: (s) => s.cash >= 1_000_000 },
  { id: 'catalog', check: (s) => s.releases.length >= 10 },
  { id: 'survivor', check: (s) => s.week >= 260 },
  { id: 'staff', check: (s) => s.staff.length >= 4 },
  { id: 'reach', check: (s) => Object.values(s.recognition).some((v) => v >= 90) },
]

export function unlockedAchievements(state: GameState): string[] {
  return ACHIEVEMENTS.filter((a) => a.check(state)).map((a) => a.id)
}

export function newAchievements(state: GameState): string[] {
  const known = new Set(state.achievements ?? [])
  return unlockedAchievements(state).filter((id) => !known.has(id))
}
