import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  createInitialState,
  enterCulturalEvent,
  normalizeState,
  resolveCulturalEvents,
} from '../src/game/engine'
import type { FeedEntry, GameState } from '../src/game/types'

function richState(): GameState {
  const state = createInitialState(11, 2000, 'normal', { age: 27 })
  state.artist.fame = 100
  state.artist.stats.charisma = 100
  state.artist.stats.uniqueSound = 100
  for (const region of ['ru', 'eu', 'us', 'asia', 'latam'] as const) {
    state.recognition[region] = 100
  }
  state.cash = 100000
  state.week = 10
  return state
}

describe('scene feed', () => {
  it('starts empty', () => {
    expect(createInitialState(1, 1950).feed).toEqual([])
  })

  it('adds at least one entry through the weekly loop', () => {
    const next = advanceWeek(createInitialState(2, 1950))
    expect(next.feed.length).toBeGreaterThan(0)
    expect(next.feed[0].key.startsWith('feed.')).toBe(true)
    expect(next.feed[0].week).toBeLessThanOrEqual(2)
  })

  it('is deterministic for the same seed', () => {
    const a = advanceWeek(createInitialState(3, 1950))
    const b = advanceWeek(createInitialState(3, 1950))
    expect(a.feed.map((e) => e.key)).toEqual(b.feed.map((e) => e.key))
  })

  it('announces a calendar triumph', () => {
    const state = richState()
    const entered = enterCulturalEvent(state, 'platinumAwards')
    entered.week = 28
    const won = resolveCulturalEvents(entered)
    expect(won.feed[0].key).toBe('feed.calendarWin')
    expect(won.feed[0].tone).toBe('press')
  })

  it('keeps the feed capped at 30 entries', () => {
    const state = richState()
    const filler: FeedEntry = {
      id: 'old',
      week: 1,
      key: 'feed.fanPost',
      params: { artist: 'Old' },
      tone: 'fan',
    }
    state.feed = Array.from({ length: 30 }, (_, i) => ({ ...filler, id: `old_${i}` }))
    const entered = enterCulturalEvent(state, 'platinumAwards')
    entered.week = 28
    const won = resolveCulturalEvents(entered)
    expect(won.feed).toHaveLength(30)
    expect(won.feed[0].key).toBe('feed.calendarWin')
  })

  it('normalizes legacy saves without a feed', () => {
    const legacy = { ...createInitialState(4, 1950) } as Record<string, unknown>
    delete legacy.feed
    const normalized = normalizeState(legacy as unknown as GameState)
    expect(normalized.feed).toEqual([])
  })
})
