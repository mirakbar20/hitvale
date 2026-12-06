import { describe, expect, it } from 'vitest'
import {
  CALENDAR_EVENTS,
  calendarEventById,
  calendarYear,
  culturalStatus,
  emptyCalendar,
} from '../src/game/calendar'
import {
  createInitialState,
  advanceWeek,
  enterCulturalEvent,
  normalizeState,
  resolveCulturalEvents,
} from '../src/game/engine'
import type { GameState } from '../src/game/types'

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

describe('calendar definitions', () => {
  it('ships six events sorted by week', () => {
    expect(CALENDAR_EVENTS).toHaveLength(6)
    const weeks = CALENDAR_EVENTS.map((e) => e.week)
    expect([...weeks].sort((a, b) => a - b)).toEqual(weeks)
    for (const e of CALENDAR_EVENTS) {
      expect(e.week).toBeGreaterThan(0)
      expect(e.week).toBeLessThan(53)
      expect(calendarEventById(e.id)).toBe(e)
    }
    expect(calendarEventById('nope')).toBeUndefined()
  })

  it('starts games with an empty calendar', () => {
    const state = createInitialState(1, 1950)
    expect(state.calendar).toEqual(emptyCalendar())
    expect(calendarYear(state)).toBe(1950)
  })

  it('normalizes legacy saves without calendar data', () => {
    const legacy = { ...createInitialState(2, 1950) } as Record<string, unknown>
    delete legacy.calendar
    const normalized = normalizeState(legacy as unknown as GameState)
    expect(normalized.calendar).toEqual(emptyCalendar())
  })
})

describe('entering cultural events', () => {
  it('charges the fee and records the entry', () => {
    const state = richState()
    const before = state.cash
    const entered = enterCulturalEvent(state, 'platinumAwards')
    expect(entered.cash).toBe(before - 8000)
    expect(entered.calendar.entries.platinumAwards).toBe(2000)
    expect(culturalStatus(entered, calendarEventById('platinumAwards')!)).toBe('entered')
  })

  it('rejects a second entry in the same year', () => {
    const state = richState()
    const once = enterCulturalEvent(state, 'platinumAwards')
    const twice = enterCulturalEvent(once, 'platinumAwards')
    expect(twice).toBe(once)
  })

  it('locks events behind fame and cash', () => {
    const poor = createInitialState(3, 1950)
    poor.artist.fame = 0
    poor.week = 10
    expect(culturalStatus(poor, calendarEventById('platinumAwards')!)).toBe('locked')
    expect(enterCulturalEvent(poor, 'platinumAwards')).toBe(poor)
  })

  it('marks missed events after their week', () => {
    const state = createInitialState(4, 1950)
    state.week = 12
    expect(culturalStatus(state, calendarEventById('winterStage')!)).toBe('missed')
  })
})

describe('resolving cultural events', () => {
  it('awards a trophy and prize on a win', () => {
    const state = richState()
    state.week = 10
    const entered = enterCulturalEvent(state, 'platinumAwards')
    entered.week = 28
    const won = resolveCulturalEvents(entered)
    const result = won.calendar.results.platinumAwards
    expect(result.won).toBe(true)
    expect(won.calendar.trophies).toContain('platinumAwards:2000')
    expect(won.awards).toBe(1)
    expect(won.cash).toBeGreaterThan(entered.cash)
    expect(won.log[0]?.key).toBe('log.calendarWin')
  })

  it('records a loss without a trophy', () => {
    const state = createInitialState(5, 2000, 'normal', { age: 27 })
    state.artist.fame = 0
    state.artist.stats.charisma = 0
    state.artist.stats.uniqueSound = 0
    state.cash = 20000
    state.week = 4
    const entered = enterCulturalEvent(state, 'winterStage')
    entered.week = 5
    const lost = resolveCulturalEvents(entered)
    expect(lost.calendar.results.winterStage.won).toBe(false)
    expect(lost.calendar.trophies).toHaveLength(0)
    expect(lost.log[0]?.key).toBe('log.calendarLoss')
  })

  it('does nothing on weeks without an entered event', () => {
    const state = richState()
    state.week = 28
    const next = resolveCulturalEvents(state)
    expect(next.calendar.results.platinumAwards).toBeUndefined()
    expect(next.calendar.trophies).toHaveLength(0)
  })

  it('does not award the same trophy twice', () => {
    const state = richState()
    state.week = 10
    const entered = enterCulturalEvent(state, 'platinumAwards')
    entered.week = 28
    const first = resolveCulturalEvents(entered)
    first.week = 29
    const again = resolveCulturalEvents(first)
    expect(again.calendar.trophies.filter((t) => t === 'platinumAwards:2000')).toHaveLength(1)
  })

  it('resolves through the normal weekly loop', () => {
    const state = createInitialState(6, 2000, 'normal', { age: 27 })
    state.cash = 20000
    state.week = 4
    const entered = enterCulturalEvent(state, 'winterStage')
    const next = advanceWeek(entered)
    expect(next.week).toBe(5)
    expect(next.calendar.results.winterStage).toBeDefined()
  })

  it('opens the same event again in the next year', () => {
    const state = richState()
    state.week = 10
    const entered = enterCulturalEvent(state, 'platinumAwards')
    entered.week = 54
    expect(calendarYear(entered)).toBe(2001)
    expect(culturalStatus(entered, calendarEventById('platinumAwards')!)).toBe('open')
  })
})
