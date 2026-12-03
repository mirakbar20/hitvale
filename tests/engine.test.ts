import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  availableFormats,
  createInitialState,
  currentEra,
  currentYear,
  releaseProject,
  startProject,
  workWeek,
} from '../src/game/engine'
import { ERAS, eraForYear, formatAvailable, START_YEARS } from '../src/game/eras'

describe('engine', () => {
  it('creates deterministic initial state from seed', () => {
    const a = createInitialState(42)
    const b = createInitialState(42)
    expect(a.artist.name).toBe(b.artist.name)
    expect(a.artist.stats).toEqual(b.artist.stats)
  })

  it('produces different artists for different seeds', () => {
    const a = createInitialState(1)
    const b = createInitialState(2)
    expect(JSON.stringify(a.artist)).not.toBe(JSON.stringify(b.artist))
  })

  it('runs a full project -> release -> sales cycle', () => {
    let s = createInitialState(7, 1990)
    s = startProject(s, 'Дебют', 3, 1, 0)
    for (let i = 0; i < 3; i += 1) s = workWeek(s)
    expect(s.project?.done).toBe(true)
    expect(s.project?.songs).toHaveLength(3)

    s = releaseProject(s, 'album', 'cd', 12)
    expect(s.releases).toHaveLength(1)

    for (let i = 0; i < 20; i += 1) s = advanceWeek(s)
    expect(s.releases[0].totalSold).toBeGreaterThan(0)
  })

  it('keeps recognition and stats in bounds', () => {
    let s = createInitialState(99, 1985)
    s = startProject(s, 'Тест', 10, 2, 2)
    for (let i = 0; i < 40; i += 1) {
      s = workWeek(s)
      s = advanceWeek(s)
    }
    for (const v of Object.values(s.recognition)) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(100)
    }
    expect(s.artist.stats.energy).toBeGreaterThanOrEqual(0)
    expect(s.artist.stats.energy).toBeLessThanOrEqual(100)
    expect(s.artist.stats.stress).toBeGreaterThanOrEqual(0)
    expect(s.artist.stats.stress).toBeLessThanOrEqual(100)
  })

  it('is deterministic for the same seed and actions', () => {
    const run = (s: ReturnType<typeof createInitialState>) => {
      let cur = startProject(s, 'Детерминизм', 4, 1, 1)
      for (let i = 0; i < 4; i += 1) cur = workWeek(cur)
      cur = releaseProject(cur, 'album', 'vinyl', 14)
      for (let i = 0; i < 12; i += 1) cur = advanceWeek(cur)
      return cur
    }
    expect(run(createInitialState(123, 1960))).toEqual(run(createInitialState(123, 1960)))
  })
})

describe('eras', () => {
  it('covers all five eras across 1950-2020', () => {
    expect(ERAS).toHaveLength(5)
    const ids = ERAS.map((e) => e.id)
    expect(ids).toEqual(['vinyl', 'cassette', 'cd', 'digital', 'streaming'])
    for (const year of START_YEARS) {
      expect(eraForYear(year)).toBeDefined()
    }
  })

  it('maps years to correct eras', () => {
    expect(eraForYear(1955).id).toBe('vinyl')
    expect(eraForYear(1975).id).toBe('cassette')
    expect(eraForYear(1990).id).toBe('cd')
    expect(eraForYear(2005).id).toBe('digital')
    expect(eraForYear(2015).id).toBe('streaming')
    expect(eraForYear(2035).id).toBe('streaming')
  })

  it('does not offer future formats in early eras', () => {
    const vinylEra = eraForYear(1955)
    expect(formatAvailable(vinylEra, 'vinyl')).toBe(true)
    expect(formatAvailable(vinylEra, 'cassette')).toBe(false)
    expect(formatAvailable(vinylEra, 'cd')).toBe(false)
    expect(formatAvailable(vinylEra, 'digital')).toBe(false)

    const streamingEra = eraForYear(2020)
    expect(formatAvailable(streamingEra, 'digital')).toBe(true)
    expect(formatAvailable(streamingEra, 'vinyl')).toBe(true)
  })

  it('derives current year from week', () => {
    const s = createInitialState(1, 1950)
    expect(currentYear(s)).toBe(1950)
    const later = { ...s, week: 53 }
    expect(currentYear(later)).toBe(1951)
    const muchLater = { ...s, week: 1 + 52 * 35 }
    expect(currentYear(muchLater)).toBe(1985)
  })

  it('crosses era boundary during long playthrough', () => {
    let s = createInitialState(5, 1965)
    s = startProject(s, 'Долгий проект', 8, 0, 0)
    for (let i = 0; i < 8; i += 1) s = workWeek(s)
    s = releaseProject(s, 'album', 'vinyl', 14)
    s = { ...s, cash: 1_000_000 }
    for (let i = 0; i < 52 * 10; i += 1) s = advanceWeek(s)
    expect(currentEra(s).id).toBe('cassette')
  })

  it('limits available formats by era', () => {
    const vinyl = createInitialState(3, 1950)
    expect(availableFormats(vinyl)).toEqual(['vinyl'])
    const cd = createInitialState(3, 1990)
    expect(availableFormats(cd)).toEqual(['vinyl', 'cassette', 'cd'])
    const streaming = createInitialState(3, 2015)
    expect(availableFormats(streaming)).toEqual(['vinyl', 'cassette', 'cd', 'digital'])
  })

  it('rejects releases in formats unavailable for the era', () => {
    let s = createInitialState(11, 1955)
    s = startProject(s, 'Винил', 2, 1, 0)
    s = workWeek(s)
    s = workWeek(s)
    const before = s
    const after = releaseProject(s, 'single', 'digital', 8)
    expect(after).toBe(before)
  })
})
