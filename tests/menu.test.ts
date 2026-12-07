import { describe, expect, it } from 'vitest'
import { createInitialState, currentAge, normalizeState } from '../src/game/engine'
import {
  ageBracketFor,
  applyProfile,
  clampAge,
  defaultProfile,
  normalizeProfile,
} from '../src/game/player'
import type { Artist, GameState } from '../src/game/types'

function artist(overrides: Partial<Artist> = {}): Artist {
  return {
    id: 'a1',
    name: 'Base',
    genre: 'rock',
    homeRegion: 'ru',
    stats: {
      songwriting: 30,
      charisma: 30,
      uniqueSound: 30,
      collaborative: 30,
      energy: 80,
      stress: 10,
    },
    fame: 10,
    persona: { scandal: 50, artistry: 50, commerce: 50, loyalty: 50 },
    mode: 'work',
    ...overrides,
  }
}

describe('age brackets', () => {
  it('maps every supported age to a bracket with min <= age <= max', () => {
    for (let age = 16; age <= 60; age++) {
      const bracket = ageBracketFor(age)
      expect(age).toBeGreaterThanOrEqual(bracket.min)
      expect(age).toBeLessThanOrEqual(bracket.max)
    }
  })

  it('clamps out-of-range ages instead of producing invalid profiles', () => {
    expect(clampAge(3)).toBe(16)
    expect(clampAge(99)).toBe(60)
    expect(clampAge(Number.NaN)).toBe(24)
  })

  it('keeps older brackets more famous at the start', () => {
    const teen = createInitialState(7, 1950, 'normal', { age: 18, backgroundId: 'street' })
    const legend = createInitialState(7, 1950, 'normal', { age: 45, backgroundId: 'street' })
    expect(legend.artist.fame).toBeGreaterThan(teen.artist.fame)
  })
})

describe('player profile', () => {
  it('fills defaults from the generated artist when profile is empty', () => {
    const state = createInitialState(123, 1970)
    expect(state.player.age).toBe(24)
    expect(state.player.backgroundId).toBe('street')
    expect(state.player.stageName).toBe(state.artist.name)
  })

  it('applies stage name, age and background to the starting artist', () => {
    const base = createInitialState(42, 1950, 'normal')
    const custom = createInitialState(42, 1950, 'normal', {
      name: 'Алекс Мор',
      stageName: 'AMOR',
      age: 45,
      backgroundId: 'pop',
    })
    expect(custom.player.name).toBe('Алекс Мор')
    expect(custom.player.age).toBe(45)
    expect(custom.artist.name).toBe('AMOR')
    expect(custom.artist.stats.charisma).toBe(Math.min(100, base.artist.stats.charisma + 3))
    expect(custom.artist.fame).toBeGreaterThan(base.artist.fame)
  })

  it('falls back to the generated name when name and stage name are blank', () => {
    const base = createInitialState(77, 1983)
    const custom = createInitialState(77, 1983, 'normal', { name: '  ', stageName: '', age: 22 })
    expect(custom.player.name).toBe(base.artist.name)
    expect(custom.player.stageName).toBe(base.artist.name)
  })

  it('never exceeds stat and fame caps', () => {
    const maxed = artist({
      stats: {
        songwriting: 100,
        charisma: 100,
        uniqueSound: 100,
        collaborative: 100,
        energy: 100,
        stress: 0,
      },
      fame: 100,
    })
    const next = applyProfile(maxed, {
      name: 'A',
      stageName: 'A',
      age: 45,
      backgroundId: 'pop',
    })
    expect(next.stats.charisma).toBe(100)
    expect(next.fame).toBe(100)
  })

  it('normalizes old saves that have no player profile', () => {
    const legacy = { ...createInitialState(5, 1990) } as Record<string, unknown>
    delete legacy.player
    const normalized = normalizeState(legacy as unknown as GameState)
    expect(normalized.player.age).toBe(24)
    expect(normalized.player.stageName).toBe(normalized.artist.name)
  })

  it('reports artist age from the start year', () => {
    const state = createInitialState(9, 1950, 'normal', { age: 21 })
    state.week = 1 + 52 * 4
    expect(currentAge(state)).toBe(25)
  })

  it('builds a valid default profile from an artist name', () => {
    const profile = defaultProfile({ name: 'Neon Harbour' })
    expect(profile.stageName).toBe('Neon Harbour')
    expect(normalizeProfile(profile, { name: 'x' })).toEqual(profile)
  })
})
