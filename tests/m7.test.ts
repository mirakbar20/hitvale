import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  createInitialState,
  FLAVOR_EVENT_COUNT,
  normalizeState,
  releaseProject,
  resolveEvent,
  staffSalary,
} from '../src/game/engine'
import { ARTIST_EVENTS } from '../src/game/events'
import { DIFFICULTIES, difficultyById } from '../src/game/data'
import type { ArtistEventId, GameState } from '../src/game/types'

function game(seed = 71, difficulty: 'easy' | 'normal' | 'hard' | 'sandbox' = 'normal') {
  return { ...createInitialState(seed, 1990, difficulty), cash: 60000 }
}

function withEvent(id: ArtistEventId, extra: Partial<GameState> = {}) {
  return { ...game(), ...extra, pendingEvent: { id, week: 1 } }
}

describe('difficulties', () => {
  it('defines four difficulties with unique ids', () => {
    expect(DIFFICULTIES).toHaveLength(4)
    const ids = new Set(DIFFICULTIES.map((d) => d.id))
    expect(ids).toEqual(new Set(['easy', 'normal', 'hard', 'sandbox']))
  })

  it('applies starting cash per difficulty', () => {
    expect(createInitialState(1, 1990, 'easy').cash).toBe(45000)
    expect(createInitialState(1, 1990, 'normal').cash).toBe(20000)
    expect(createInitialState(1, 1990, 'hard').cash).toBe(14000)
    expect(createInitialState(1, 1990, 'sandbox').cash).toBe(100000)
  })

  it('stores difficulty and defaults legacy saves to normal', () => {
    expect(createInitialState(1, 1990, 'hard').difficulty).toBe('hard')
    const legacy = { ...createInitialState(1, 1990) } as Record<string, unknown>
    delete legacy.difficulty
    expect(normalizeState(legacy as never).difficulty).toBe('normal')
  })

  it('scales staff salary by difficulty', () => {
    const base = { ...createInitialState(1, 1990), staff: [{ role: 'promo' as const, hiredWeek: 1 }] }
    const easy = staffSalary({ ...base, difficulty: 'easy' })
    const normal = staffSalary({ ...base, difficulty: 'normal' })
    const hard = staffSalary({ ...base, difficulty: 'hard' })
    expect(easy).toBeLessThan(normal)
    expect(hard).toBeGreaterThan(normal)
  })

  it('sandbox ignores bankruptcy, hard does not', () => {
    let sandbox = game(3, 'sandbox')
    sandbox = { ...sandbox, cash: -999999 }
    sandbox = advanceWeek(sandbox)
    expect(sandbox.gameOver).toBe(false)

    let hard = game(3, 'hard')
    hard = { ...hard, cash: -999999 }
    hard = advanceWeek(hard)
    expect(hard.gameOver).toBe(true)
  })

  it('difficultyById falls back to normal', () => {
    expect(difficultyById('nope' as never).id).toBe('normal')
  })

  it('scales market demand by difficulty over the same seed', () => {
    const run = (difficulty: 'easy' | 'hard') => {
      let s = createInitialState(12, 1990, difficulty)
      s = {
        ...s,
        project: {
          id: 'p',
          title: 'Т',
          targetSongs: 1,
          songs: [{ id: 's', title: 'A', quality: 3 }],
          studioTier: 1,
          producerTier: 1,
          done: true,
        },
      }
      s = releaseProject(s, 'single', 'cd', 12)
      s = advanceWeek(s)
      return s.releases[0].lastWeekSold
    }
    expect(run('easy')).toBeGreaterThan(run('hard'))
  })
})

describe('event content', () => {
  it('has 22 choice events and 60+ flavor events', () => {
    const defs = Object.values(ARTIST_EVENTS)
    expect(defs.length).toBe(22)
    for (const def of defs) {
      expect(def.options.length).toBeGreaterThanOrEqual(2)
      expect(def.title.length).toBeGreaterThan(0)
      expect(def.text.length).toBeGreaterThan(0)
    }
    expect(FLAVOR_EVENT_COUNT).toBeGreaterThanOrEqual(60)
  })

  it('resolves every new event without errors and clears pending', () => {
    const ids: ArtistEventId[] = [
      'tv_show',
      'critic',
      'fan_letter',
      'muse',
      'feud',
      'label_offer',
      'charity',
      'playlist',
      'radio_hit',
      'viral_clip',
      'producer_session',
      'manager_ultimatum',
      'journalist_profile',
      'fan_delegation',
      'rival_truce',
    ]
    for (const id of ids) {
      for (let i = 0; i < ARTIST_EVENTS[id].options.length; i += 1) {
        const s = withEvent(id)
        const r = resolveEvent(s, i)
        expect(r.pendingEvent).toBeNull()
        expect(r.week).toBe(s.week)
      }
    }
  })

  it('tv_show raises recognition everywhere and stress', () => {
    const s = withEvent('tv_show')
    const r = resolveEvent(s, 0)
    for (const id of ['ru', 'eu', 'us', 'asia', 'latam'] as const) {
      expect(r.recognition[id]).toBeGreaterThanOrEqual(s.recognition[id])
    }
    expect(r.artist.stats.stress).toBeGreaterThan(s.artist.stats.stress)
  })

  it('label_offer pays 25k and swaps artist on sale', () => {
    const s = withEvent('label_offer')
    const sold = resolveEvent(s, 0)
    expect(sold.cash).toBe(s.cash + 25000)
    expect(sold.artist.id).not.toBe(s.artist.id)
    expect(sold.artistChanges).toBe(s.artistChanges + 1)

    const kept = resolveEvent(s, 1)
    expect(kept.artist.id).toBe(s.artist.id)
    expect(kept.cash).toBe(s.cash)
  })

  it('muse writes a song into an active project', () => {
    const base = game()
    const s = withEvent('muse', {
      project: {
        id: 'p1',
        title: 'Тест',
        targetSongs: 3,
        songs: [],
        studioTier: 0,
        producerTier: 0,
        done: false,
      },
    })
    const r = resolveEvent(s, 0)
    expect(r.project?.songs).toHaveLength(1)
    expect(base.project).toBeNull()
  })

  it('playlist boosts release hype for a fee', () => {
    const base = game()
    const release = {
      id: 'r1',
      title: 'Сингл',
      type: 'single' as const,
      quality: 3,
      format: 'vinyl' as const,
      price: 10,
      hype: 40,
      weeksOnMarket: 0,
      totalSold: 0,
      lastWeekSold: 0,
      unitsByRegion: { ru: 0, eu: 0, us: 0, asia: 0, latam: 0 },
      chartPeak: 999,
      lastChart: 999,
      certification: null,
      distribution: 'own' as const,
      reissues: 0,
    }
    const s = withEvent('playlist', { ...base, releases: [release] })
    const r = resolveEvent(s, 0)
    expect(r.cash).toBe(s.cash - 3000)
    expect(r.releases[0].hype).toBeGreaterThan(40)
  })

  it('event chance is lower on sandbox than hard over many weeks', () => {
    let hardEvents = 0
    let sandboxEvents = 0
    for (const difficulty of ['hard', 'sandbox'] as const) {
      let count = 0
      for (let seed = 1; seed <= 10; seed += 1) {
        let s = createInitialState(seed, 1990, difficulty)
        for (let w = 0; w < 104; w += 1) {
          s = advanceWeek(s)
          if (s.pendingEvent) {
            count += 1
            s = { ...s, pendingEvent: null }
          }
        }
      }
      if (difficulty === 'hard') hardEvents = count
      else sandboxEvents = count
    }
    expect(hardEvents).toBeGreaterThan(sandboxEvents)
  })
})

describe('name generator', () => {
  it('generates varied artist names across seeds', () => {
    const names = new Set<string>()
    for (let seed = 1; seed <= 40; seed += 1) {
      names.add(createInitialState(seed, 1990).artist.name)
    }
    expect(names.size).toBeGreaterThan(30)
  })

  it('is deterministic for the same seed', () => {
    expect(createInitialState(42, 1990).artist.name).toBe(createInitialState(42, 1990).artist.name)
  })
})
