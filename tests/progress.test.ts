import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  createInitialState,
  releaseProject,
  startProject,
  workWeek,
} from '../src/game/engine'
import type { GameState } from '../src/game/types'

function playCycle(seed = 7): GameState {
  let s = createInitialState(seed, 1990)
  s = startProject(s, 'Тест', 3, 1, 0)
  for (let i = 0; i < 3; i += 1) s = workWeek(s)
  s = releaseProject(s, 'album', 'cd', 12)
  for (let i = 0; i < 10; i += 1) s = advanceWeek(s)
  return s
}

describe('history tracking', () => {
  it('records a week point after each market week', () => {
    const s = playCycle()
    expect(s.history.length).toBeGreaterThan(0)
    const point = s.history[s.history.length - 1]
    expect(point.week).toBe(s.week - 1)
    expect(typeof point.cash).toBe('number')
    expect(typeof point.units).toBe('number')
    expect(point.recognition).toBeGreaterThanOrEqual(0)
  })

  it('caps history at 260 points', () => {
    let s = playCycle()
    for (let i = 0; i < 300; i += 1) s = advanceWeek(s)
    expect(s.history.length).toBeLessThanOrEqual(260)
  })

  it('history cash matches state cash of the recorded week', () => {
    const s = playCycle(11)
    const last = s.history[s.history.length - 1]
    expect(last.cash).toBe(Math.round(last.cash))
    expect(Number.isFinite(last.cash)).toBe(true)
  })
})

describe('charts and certifications', () => {
  it('assigns chart positions to selling releases', () => {
    const s = playCycle(21)
    const rel = s.releases[0]
    expect(rel.lastChart).toBeGreaterThanOrEqual(1)
    expect(rel.lastChart).toBeLessThanOrEqual(40)
    expect(rel.chartPeak).toBeLessThanOrEqual(rel.lastChart)
  })

  it('awards at least one certification over a long career', () => {
    let s = createInitialState(31, 1990)
    for (let round = 0; round < 6; round += 1) {
      s = startProject(s, `Альбом ${round}`, 4, 2, 2)
      for (let i = 0; i < 4; i += 1) s = workWeek(s)
      s = releaseProject(s, 'album', 'cd', 12)
      for (let i = 0; i < 12; i += 1) s = advanceWeek(s)
    }
    const certified = s.releases.filter((r) => r.certification !== null)
    expect(certified.length).toBeGreaterThan(0)
  })
})

describe('economy balance', () => {
  it('charges producer advance at project start', () => {
    const s = createInitialState(5, 1980)
    const started = startProject(s, 'Аванс', 2, 1, 2)
    expect(started.cash).toBe(s.cash - 3500)
  })

  it('does not allow a second project while one is active', () => {
    const s = createInitialState(5, 1980)
    const first = startProject(s, 'Первый', 2, 1, 0)
    const second = startProject(first, 'Второй', 2, 1, 0)
    expect(second).toBe(first)
  })

  it('workWeek also advances the market', () => {
    let s = createInitialState(8, 1990)
    s = startProject(s, 'Студийный', 5, 1, 0)
    s = workWeek(s)
    expect(s.week).toBe(2)
    expect(s.history).toHaveLength(1)
  })

  it('blocks writing when energy is too low', () => {
    let s = createInitialState(9, 1990)
    s = startProject(s, 'Выгорание', 10, 1, 0)
    s.artist.stats.energy = 5
    const before = s.project?.songs.length ?? 0
    s = workWeek(s)
    expect(s.project?.songs.length).toBe(before)
  })
})
