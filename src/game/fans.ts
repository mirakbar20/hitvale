import { NEUTRAL_PERSONA } from './player'
import type { FanSegmentId, GameState, Persona } from './types'

export type Fans = Record<FanSegmentId, number>

export const FAN_SEGMENTS: FanSegmentId[] = [
  'teens',
  'adults',
  'critics',
  'underground',
  'casual',
]

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value))
}

export function initialFans(persona: Persona | undefined): Fans {
  const p = persona ?? NEUTRAL_PERSONA
  return {
    teens: clamp(Math.round(25 + p.commerce * 0.3 + p.scandal * 0.15), 5, 85),
    adults: clamp(Math.round(25 + p.loyalty * 0.3 + p.artistry * 0.15), 5, 85),
    critics: clamp(Math.round(15 + p.artistry * 0.5), 5, 85),
    underground: clamp(Math.round(15 + p.scandal * 0.15 + p.artistry * 0.3), 5, 85),
    casual: clamp(Math.round(25 + p.commerce * 0.4), 5, 85),
  }
}

export function fanSum(fans: Fans): number {
  return FAN_SEGMENTS.reduce((a, id) => a + (fans[id] ?? 0), 0)
}

export function fanMultiplier(fans: Fans): number {
  return 0.9 + fanSum(fans) / 2500
}

export function fanTick(state: GameState): Fans {
  const persona = state.artist.persona ?? NEUTRAL_PERSONA
  const current = state.fans ?? initialFans(persona)
  const recent = (state.releases ?? []).filter((r) => r.weeksOnMarket <= 4 && r.hype > 0)
  const count = recent.length
  const avgHype = count ? recent.reduce((a, r) => a + r.hype, 0) / count / 100 : 0
  const avgQuality = count ? recent.reduce((a, r) => a + r.quality, 0) / count : 0
  const year = state.startYear + Math.floor((Math.max(1, state.week) - 1) / 52)
  const touring = state.tour ? 0.2 : 0
  const festival = state.lastFestivalYear === year ? 0.15 : 0
  const rep = (state.relationships?.fanRep ?? 0) / 1000

  const gains: Fans = {
    teens:
      avgHype * (0.3 + persona.commerce / 200) + avgQuality * 0.015 + touring + festival + rep,
    adults: avgHype * (0.2 + persona.loyalty / 250) + avgQuality * 0.025 + festival + rep,
    critics: avgQuality * 0.03 + persona.artistry * 0.008 + rep,
    underground:
      avgQuality * 0.02 +
      persona.artistry * 0.006 +
      persona.scandal * 0.006 +
      touring +
      rep,
    casual:
      avgHype * (0.25 + persona.commerce / 300) + persona.commerce * 0.006 + festival + rep,
  }

  const next = { ...current }
  for (const id of FAN_SEGMENTS) {
    const drift = (next[id] - 20) * 0.01
    next[id] = Number(clamp(next[id] + gains[id] - drift).toFixed(1))
  }
  return next
}
