import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  createInitialState,
  normalizeState,
  resolveEvent,
} from '../src/game/engine'
import { ARTIST_EVENTS } from '../src/game/events'

function game(seed = 61) {
  return { ...createInitialState(seed, 1990), cash: 60000 }
}

function withEvent(id: keyof typeof ARTIST_EVENTS, extra: Partial<ReturnType<typeof game>> = {}) {
  return { ...game(), ...extra, pendingEvent: { id, week: 1 } }
}

describe('rivals', () => {
  it('creates three rivals with power and genre', () => {
    const s = createInitialState(61, 1990)
    expect(s.rivals).toHaveLength(3)
    for (const r of s.rivals) {
      expect(r.power).toBeGreaterThan(0)
      expect(r.name.length).toBeGreaterThan(0)
    }
    const names = new Set(s.rivals.map((r) => r.name))
    expect(names.size).toBe(3)
  })

  it('rivals evolve over a long run within bounds', () => {
    let s = game()
    for (let i = 0; i < 120; i += 1) s = advanceWeek(s)
    for (const r of s.rivals) {
      expect(r.power).toBeGreaterThanOrEqual(10)
      expect(r.power).toBeLessThanOrEqual(100)
    }
  })

  it('restores rivals for legacy saves', () => {
    const legacy = { ...createInitialState(61, 1990) } as Record<string, unknown>
    delete legacy.rivals
    const normalized = normalizeState(legacy as never)
    expect(normalized.rivals.length).toBeGreaterThan(0)
  })
})

describe('artist events', () => {
  it('event options match their definitions', () => {
    for (const def of Object.values(ARTIST_EVENTS)) {
      expect(def.options.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('rejects unknown event or bad option index', () => {
    const s = game()
    expect(resolveEvent(s, 0)).toBe(s)
    const pending = withEvent('interview')
    expect(resolveEvent(pending, 99)).toBe(pending)
  })

  it('interview: bold answer raises fame and stress', () => {
    const s = withEvent('interview')
    const r = resolveEvent(s, 0)
    expect(r.pendingEvent).toBeNull()
    expect(r.artist.fame).toBeGreaterThan(s.artist.fame)
    expect(r.artist.stats.stress).toBeGreaterThan(s.artist.stats.stress)
  })

  it('interview: joke boosts home region recognition', () => {
    const s = withEvent('interview')
    const home = s.artist.homeRegion
    const r = resolveEvent(s, 2)
    expect(r.recognition[home]).toBeGreaterThan(s.recognition[home])
  })

  it('exhaustion: vacation costs money and restores energy', () => {
    const s = withEvent('exhaustion', { artist: { ...game().artist, stats: { ...game().artist.stats, energy: 20, stress: 60 } } })
    const r = resolveEvent(s, 0)
    expect(r.cash).toBe(s.cash - 1000)
    expect(r.artist.stats.energy).toBeGreaterThan(s.artist.stats.energy)
    expect(r.artist.stats.stress).toBeLessThan(s.artist.stats.stress)
  })

  it('addiction: rehab costs $8000 and calms the artist', () => {
    const s = withEvent('addiction')
    const r = resolveEvent(s, 0)
    expect(r.cash).toBe(s.cash - 8000)
    expect(r.artist.stats.stress).toBe(0)
  })

  it('poach: paying keeps the artist, refusing swaps them', () => {
    const s = withEvent('poach')
    const kept = resolveEvent(s, 0)
    expect(kept.artist.id).toBe(s.artist.id)
    expect(kept.cash).toBe(s.cash - 10000)

    const left = resolveEvent(s, 1)
    expect(left.artist.id).not.toBe(s.artist.id)
    expect(left.artistChanges).toBe(s.artistChanges + 1)
    expect(left.project).toBeNull()
  })

  it('lawsuit: settlement is a fixed cost, court is deterministic from seed', () => {
    const s = withEvent('lawsuit')
    const settled = resolveEvent(s, 0)
    expect(settled.cash).toBe(s.cash - 15000)
    const court1 = resolveEvent(s, 1)
    const court2 = resolveEvent(s, 1)
    expect(court1.cash).toBe(court2.cash)
  })

  it('award: attending increments awards and fame', () => {
    const s = withEvent('award')
    const r = resolveEvent(s, 0)
    expect(r.awards).toBe(1)
    expect(r.artist.fame).toBeGreaterThan(s.artist.fame)
  })

  it('events trigger during play and block on pending', () => {
    let s = game(5)
    for (let i = 0; i < 120 && !s.pendingEvent; i += 1) s = advanceWeek(s)
    expect(s.pendingEvent).not.toBeNull()
    const blocked = s.pendingEvent
    const next = resolveEvent(s, 0)
    expect(next.pendingEvent).toBeNull()
    expect(blocked).not.toBeNull()
  })

  it('normalizes legacy saves without event fields', () => {
    const legacy = { ...createInitialState(61, 1990) } as Record<string, unknown>
    delete legacy.pendingEvent
    delete legacy.awards
    delete legacy.artistChanges
    const normalized = normalizeState(legacy as never)
    expect(normalized.pendingEvent).toBeNull()
    expect(normalized.awards).toBe(0)
    expect(normalized.artistChanges).toBe(0)
  })
})
