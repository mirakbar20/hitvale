import type { DifficultyId, FormatId, GameState, RegionId } from './types'

export type ChallengeId = 'punk77' | 'firstCd' | 'streaming' | 'oneHit'

export type ChallengeGoal =
  | { kind: 'recognition'; region: RegionId; target: number }
  | { kind: 'formatAlbums'; format: FormatId; target: number }
  | { kind: 'cash'; target: number }
  | { kind: 'chart'; target: number }

export interface ChallengeDef {
  id: ChallengeId
  year: number
  difficulty: DifficultyId
  startCash?: number
  years: number
  goal: ChallengeGoal
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'punk77',
    year: 1977,
    difficulty: 'hard',
    startCash: 8000,
    years: 3,
    goal: { kind: 'recognition', region: 'eu', target: 45 },
  },
  {
    id: 'firstCd',
    year: 1983,
    difficulty: 'normal',
    years: 3,
    goal: { kind: 'formatAlbums', format: 'cd', target: 3 },
  },
  {
    id: 'streaming',
    year: 2010,
    difficulty: 'normal',
    years: 5,
    goal: { kind: 'cash', target: 300000 },
  },
  {
    id: 'oneHit',
    year: 2000,
    difficulty: 'normal',
    years: 2,
    goal: { kind: 'chart', target: 10 },
  },
]

export function challengeById(id: string | undefined | null): ChallengeDef | undefined {
  if (!id) return undefined
  return CHALLENGES.find((c) => c.id === id)
}

export function challengeDeadlineWeek(def: ChallengeDef): number {
  return def.years * 52
}

export function challengeBestChart(state: GameState): number {
  let best = 999
  for (const rel of state.releases ?? []) {
    const peak = typeof rel.chartPeak === 'number' ? rel.chartPeak : (rel.lastChart ?? 999)
    if (peak < best) best = peak
  }
  return best
}

export function challengeProgress(state: GameState, def: ChallengeDef): number {
  switch (def.goal.kind) {
    case 'recognition':
      return Math.round(state.recognition[def.goal.region] ?? 0)
    case 'formatAlbums': {
      const format = def.goal.format
      return (state.releases ?? []).filter(
        (r) => r.format === format && r.type === 'album',
      ).length
    }
    case 'cash':
      return Math.round(state.cash)
    case 'chart':
      return challengeBestChart(state)
  }
}

export function challengeComplete(state: GameState, def: ChallengeDef): boolean {
  const current = challengeProgress(state, def)
  if (def.goal.kind === 'chart') return current <= def.goal.target
  return current >= def.goal.target
}
