import { describe, expect, it } from 'vitest'
import {
  CHALLENGES,
  challengeComplete,
  challengeProgress,
  challengeById,
} from '../src/game/challenges'
import { createInitialState, evaluateChallenge, normalizeState } from '../src/game/engine'
import type { GameState, Release } from '../src/game/types'

function release(overrides: Partial<Release> = {}): Release {
  return {
    id: 'r1',
    title: 'Test',
    type: 'album',
    quality: 60,
    format: 'cd',
    price: 10,
    hype: 0,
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

describe('challenge definitions', () => {
  it('ships four scenarios with valid data', () => {
    expect(CHALLENGES).toHaveLength(4)
    for (const c of CHALLENGES) {
      expect(c.years).toBeGreaterThan(0)
      expect(c.year).toBeGreaterThanOrEqual(1950)
      expect(challengeById(c.id)).toBe(c)
      expect(challengeById('nope')).toBeUndefined()
    }
  })

  it('creates a challenge state with fixed year, difficulty and cash', () => {
    const state = createInitialState(1, 1950, 'normal', { age: 24 }, 'punk77')
    expect(state.startYear).toBe(1977)
    expect(state.difficulty).toBe('hard')
    expect(state.cash).toBe(8000)
    expect(state.challenge).toEqual({ id: 'punk77', won: false, failed: false })
  })

  it('keeps regular games free of challenge state', () => {
    const state = createInitialState(2, 1950)
    expect(state.challenge).toBeNull()
  })
})

describe('challenge progress', () => {
  it('tracks cash and wins when the target is reached', () => {
    const state = createInitialState(3, 1950, 'normal', { age: 24 }, 'streaming')
    state.cash = 300000
    expect(challengeComplete(state, challengeById('streaming')!)).toBe(true)
    const won = evaluateChallenge(state)
    expect(won.challenge?.won).toBe(true)
    expect(won.challenge?.wonWeek).toBe(1)
    expect(won.log[0]?.key).toBe('log.challengeWon')
  })

  it('tracks regional recognition', () => {
    const state = createInitialState(4, 1950, 'normal', { age: 24 }, 'punk77')
    state.recognition.eu = 44
    expect(challengeComplete(state, challengeById('punk77')!)).toBe(false)
    state.recognition.eu = 45
    expect(challengeComplete(state, challengeById('punk77')!)).toBe(true)
  })

  it('counts only CD albums for the CD scenario', () => {
    const state = createInitialState(5, 1950, 'normal', { age: 24 }, 'firstCd')
    state.releases = [release(), release({ id: 'r2' }), release({ id: 'r3' })]
    expect(challengeProgress(state, challengeById('firstCd')!)).toBe(3)
    state.releases.push(release({ id: 'r4', format: 'vinyl' }))
    expect(challengeProgress(state, challengeById('firstCd')!)).toBe(3)
    expect(challengeComplete(state, challengeById('firstCd')!)).toBe(true)
  })

  it('requires a top-10 chart peak for the one-hit scenario', () => {
    const state = createInitialState(6, 1950, 'normal', { age: 24 }, 'oneHit')
    state.releases = [release({ chartPeak: 12 })]
    expect(challengeComplete(state, challengeById('oneHit')!)).toBe(false)
    state.releases[0].chartPeak = 10
    expect(challengeComplete(state, challengeById('oneHit')!)).toBe(true)
  })

  it('fails the challenge after the deadline', () => {
    const state = createInitialState(7, 1950, 'normal', { age: 24 }, 'streaming')
    state.week = 261
    state.cash = 299999
    const failed = evaluateChallenge(state)
    expect(failed.challenge?.failed).toBe(true)
    expect(failed.challenge?.won).toBe(false)
    expect(failed.log[0]?.key).toBe('log.challengeFailed')
  })

  it('does not touch a game without a challenge', () => {
    const state = createInitialState(8, 1950)
    const before = state.week
    expect(evaluateChallenge(state)).toBe(state)
    expect(state.week).toBe(before)
  })
})

describe('challenge saves', () => {
  it('normalizes legacy saves without a challenge field', () => {
    const legacy = { ...createInitialState(9, 1950) } as Record<string, unknown>
    delete legacy.challenge
    const normalized = normalizeState(legacy as unknown as GameState)
    expect(normalized.challenge).toBeNull()
  })
})
