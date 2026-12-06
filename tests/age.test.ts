import { describe, expect, it } from 'vitest'
import { artistWeek, createInitialState, eventCandidates, resolveEvent } from '../src/game/engine'

describe('age effects', () => {
  it('gives younger artists a higher energy ceiling', () => {
    const teen = createInitialState(1, 1950, 'normal', { age: 18 })
    const legend = createInitialState(1, 1950, 'normal', { age: 45 })
    expect(teen.artist.stats.energy).toBe(100)
    expect(legend.artist.stats.energy).toBe(75)
  })

  it('recovers energy slower for older artists', () => {
    const teen = createInitialState(2, 1950, 'normal', { age: 18 })
    const legend = createInitialState(2, 1950, 'normal', { age: 45 })
    teen.artist.stats.energy = 0
    legend.artist.stats.energy = 0
    teen.artist.mode = 'chill'
    legend.artist.mode = 'chill'
    expect(artistWeek(teen).artist.stats.energy).toBe(40)
    expect(artistWeek(legend).artist.stats.energy).toBe(28)
  })

  it('never recovers above the age ceiling', () => {
    const legend = createInitialState(3, 1950, 'normal', { age: 50 })
    legend.artist.stats.energy = 70
    legend.artist.mode = 'work'
    expect(artistWeek(legend).artist.stats.energy).toBe(75)
  })

  it('limits young artists to age-appropriate events', () => {
    const teen = createInitialState(4, 1950, 'normal', { age: 18 })
    teen.artist.fame = 35
    teen.artist.stats.stress = 60
    const pool = eventCandidates(teen)
    expect(pool).toContain('poach')
    expect(pool).toContain('viral_clip')
    expect(pool).not.toContain('lawsuit')
    expect(pool).not.toContain('label_offer')
    expect(pool).not.toContain('charity')
  })

  it('unlocks legacy and industry events for veterans', () => {
    const veteran = createInitialState(5, 1950, 'normal', { age: 45 })
    veteran.artist.fame = 35
    veteran.artist.stats.stress = 60
    const pool = eventCandidates(veteran)
    expect(pool).toContain('lawsuit')
    expect(pool).toContain('award')
    expect(pool).toContain('label_offer')
    expect(pool).toContain('charity')
    expect(pool).not.toContain('poach')
    expect(pool).not.toContain('viral_clip')
  })

  it('always returns a non-empty pool even if every rule excludes a candidate', () => {
    const state = createInitialState(6, 1950, 'normal', { age: 18 })
    state.artist.stats.stress = 0
    state.artist.fame = 0
    expect(eventCandidates(state).length).toBeGreaterThan(0)
  })

  it('keeps a legend under the ceiling for a full year of work', () => {
    let state = createInitialState(7, 1950, 'normal', { age: 45 })
    state.artist.mode = 'work'
    for (let week = 0; week < 52; week += 1) {
      state = artistWeek(state)
      expect(state.artist.stats.energy).toBeLessThanOrEqual(75)
    }
  })

  it('respects the ceiling in every rest mode', () => {
    for (const mode of ['work', 'focus', 'chill'] as const) {
      const legend = createInitialState(8, 1950, 'normal', { age: 45 })
      legend.artist.mode = mode
      legend.artist.stats.energy = 70
      expect(artistWeek(legend).artist.stats.energy).toBeLessThanOrEqual(75)
    }
  })

  it('switches industry events on at the exact age boundary', () => {
    const at25 = createInitialState(9, 1950, 'normal', { age: 25 })
    at25.artist.fame = 35
    at25.artist.stats.stress = 60
    const pool25 = eventCandidates(at25)
    expect(pool25).toContain('lawsuit')
    expect(pool25).not.toContain('label_offer')
    expect(pool25).toContain('poach')

    const at26 = createInitialState(9, 1950, 'normal', { age: 26 })
    at26.artist.fame = 35
    at26.artist.stats.stress = 60
    expect(eventCandidates(at26)).toContain('label_offer')

    const at39 = createInitialState(9, 1950, 'normal', { age: 39 })
    at39.artist.fame = 35
    expect(eventCandidates(at39)).toContain('poach')

    const at40 = createInitialState(9, 1950, 'normal', { age: 40 })
    at40.artist.fame = 35
    expect(eventCandidates(at40)).not.toContain('poach')
  })

  it('clamps event rewards to the age ceiling', () => {
    const legend = createInitialState(10, 1950, 'normal', { age: 45 })
    legend.artist.stats.energy = 70
    legend.cash = 50000
    legend.pendingEvent = { id: 'exhaustion', week: 1 }
    const next = resolveEvent(legend, 0)
    expect(next.artist.stats.energy).toBeLessThanOrEqual(75)
    expect(next.pendingEvent).toBeNull()
  })
})
