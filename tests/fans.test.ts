import { describe, expect, it } from 'vitest'
import { createInitialState, normalizeState } from '../src/game/engine'
import { fanMultiplier, fanTick, initialFans } from '../src/game/fans'
import type { GameState, Release } from '../src/game/types'

function release(overrides: Partial<Release> = {}): Release {
  return {
    id: 'r1',
    title: 'Test',
    type: 'single',
    quality: 5,
    format: 'digital',
    price: 10,
    hype: 100,
    weeksOnMarket: 1,
    totalSold: 0,
    lastWeekSold: 0,
    unitsByRegion: { ru: 0, eu: 0, us: 0, asia: 0, latam: 0 },
    chartPeak: 999,
    lastChart: 999,
    certification: null,
    distribution: 'own',
    reissues: 0,
    ...overrides,
  }
}

describe('fan segments', () => {
  it('starts higher where the persona fits', () => {
    const pop = initialFans({
      scandal: 40,
      artistry: 35,
      commerce: 75,
      loyalty: 55,
    })
    const folk = initialFans({
      scandal: 25,
      artistry: 75,
      commerce: 30,
      loyalty: 50,
    })
    expect(pop.teens).toBeGreaterThan(folk.teens)
    expect(pop.casual).toBeGreaterThan(folk.casual)
    expect(folk.critics).toBeGreaterThan(pop.critics)
  })

  it('grows from a fresh release', () => {
    const state = createInitialState(1, 1950)
    state.releases = [release()]
    state.fans = { teens: 20, adults: 20, critics: 20, underground: 20, casual: 20 }
    const next = fanTick(state)
    expect(next.teens).toBeGreaterThan(20)
    expect(next.adults).toBeGreaterThan(20)
    expect(next.critics).toBeGreaterThan(20)
  })

  it('drifts down without releases', () => {
    const state = createInitialState(2, 1950)
    state.fans = { teens: 80, adults: 80, critics: 80, underground: 80, casual: 80 }
    const next = fanTick(state)
    for (const id of ['teens', 'adults', 'critics', 'underground', 'casual'] as const) {
      expect(next[id]).toBeLessThan(80)
    }
  })

  it('stays inside 0..100', () => {
    const state = createInitialState(3, 1950)
    state.releases = [release({ hype: 100 })]
    state.fans = { teens: 100, adults: 100, critics: 100, underground: 100, casual: 100 }
    const next = fanTick(state)
    for (const value of Object.values(next)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(100)
    }
  })

  it('turns fan mass into a sales multiplier', () => {
    expect(fanMultiplier({ teens: 0, adults: 0, critics: 0, underground: 0, casual: 0 })).toBe(0.9)
    expect(
      fanMultiplier({ teens: 50, adults: 50, critics: 50, underground: 50, casual: 50 }),
    ).toBeCloseTo(1)
    expect(
      fanMultiplier({ teens: 100, adults: 100, critics: 100, underground: 100, casual: 100 }),
    ).toBeCloseTo(1.1)
  })

  it('normalizes legacy saves without fan data', () => {
    const legacy = { ...createInitialState(4, 1950) } as Record<string, unknown>
    delete legacy.fans
    const normalized = normalizeState(legacy as unknown as GameState)
    expect(normalized.fans).toEqual(initialFans(normalized.artist.persona))
  })
})
