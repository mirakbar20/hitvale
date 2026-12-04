import { describe, expect, it } from 'vitest'
import { advanceWeek, awardAchievements, createInitialState, normalizeState, updateArtist } from '../src/game/engine'
import { ACHIEVEMENTS, newAchievements, unlockedAchievements } from '../src/game/achievements'
import { ARTIST_EVENTS } from '../src/game/events'
import { en } from '../src/i18n/en'
import { ru } from '../src/i18n/ru'
import { FLAVOR_EVENTS_EN, FLAVOR_EVENTS_RU } from '../src/i18n/flavor'
import { hasKey, interpolate, t } from '../src/i18n'
import { logText } from '../src/ui/format'
import type { ArtistEventId, GameState } from '../src/game/types'

describe('i18n catalogs', () => {
  it('has identical key sets in ru and en', () => {
    const ruKeys = Object.keys(ru).sort()
    const enKeys = Object.keys(en).sort()
    expect(enKeys).toEqual(ruKeys)
  })

  it('has no empty translations', () => {
    for (const [key, value] of Object.entries(ru)) expect(value, `ru:${key}`).not.toBe('')
    for (const [key, value] of Object.entries(en)) expect(value, `en:${key}`).not.toBe('')
  })

  it('resolves every event title, text, option and hint in both locales', () => {
    for (const locale of ['ru', 'en'] as const) {
      for (const id of Object.keys(ARTIST_EVENTS) as ArtistEventId[]) {
        for (const suffix of ['title', 'text']) {
          expect(hasKey(`event.${id}.${suffix}`, locale), `${locale}:${id}.${suffix}`).toBe(true)
        }
        ARTIST_EVENTS[id].options.forEach((_, i) => {
          expect(hasKey(`event.${id}.opt${i}`, locale), `${locale}:${id}.opt${i}`).toBe(true)
          expect(hasKey(`event.${id}.hint${i}`, locale), `${locale}:${id}.hint${i}`).toBe(true)
        })
      }
    }
  })

  it('keeps flavor event line counts in parity', () => {
    expect(FLAVOR_EVENTS_EN).toHaveLength(FLAVOR_EVENTS_RU.length)
    expect(FLAVOR_EVENTS_RU.every((line) => line.length > 0)).toBe(true)
  })

  it('interpolates params and nested @keys', () => {
    expect(interpolate('a {x} b', { x: 3 })).toBe('a 3 b')
    expect(interpolate('{region}', { region: '@region.eu' })).toBe(ru['region.eu'])
    expect(t('office.songsCount', { done: 2, total: 6 })).toBe('2/6 песен')
  })

  it('falls back to the key for unknown entries', () => {
    expect(t('missing.key')).toBe('missing.key')
  })
})

describe('log rendering', () => {
  it('renders key-based entries through the catalog in both locales', () => {
    const entry = {
      week: 4,
      key: 'log.promoStarted',
      params: { tier: '@campaign.1.name', region: '@region.eu', price: 5000 },
      kind: 'money' as const,
    }
    expect(logText(entry)).toContain(ru['region.eu'])
    expect(logText(entry)).toContain(ru['campaign.1.name'])
  })

  it('renders legacy text entries', () => {
    expect(logText({ week: 1, text: 'старый лог', kind: 'info' })).toBe('старый лог')
  })

  it('renders flavor entries from the active locale list', () => {
    const text = logText({ week: 1, flavor: 0, kind: 'event' })
    expect([FLAVOR_EVENTS_RU[0], FLAVOR_EVENTS_EN[0]]).toContain(text)
  })

  it('writes key-based entries during a simulated year', () => {
    let state = { ...createInitialState(99, 1990), cash: 100000 }
    for (let i = 0; i < 60; i += 1) state = advanceWeek(state)
    expect(state.log.length).toBeGreaterThan(0)
    for (const entry of state.log) {
      if (entry.key) {
        expect(hasKey(entry.key)).toBe(true)
        expect(logText(entry)).not.toBe(entry.key)
      }
      if (entry.flavor !== undefined) {
        expect(entry.flavor).toBeGreaterThanOrEqual(0)
        expect(entry.flavor).toBeLessThan(FLAVOR_EVENTS_RU.length)
      }
    }
  })
})

describe('achievements', () => {
  it('defines unique achievement ids with matching catalog strings', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(hasKey(`ach.${id}.name`)).toBe(true)
      expect(hasKey(`ach.${id}.desc`)).toBe(true)
    }
  })

  it('unlocks first release and does not duplicate it', () => {
    const base = createInitialState(5, 1990)
    expect(unlockedAchievements(base)).not.toContain('firstRelease')

    const withRelease: GameState = {
      ...base,
      releases: [
        {
          id: 'rel-1',
          title: 'Test',
          type: 'single',
          quality: 4,
          format: 'vinyl',
          price: 10,
          hype: 50,
          weeksOnMarket: 1,
          totalSold: 100,
          lastWeekSold: 100,
          unitsByRegion: { ru: 100, eu: 0, us: 0, asia: 0, latam: 0 },
          chartPeak: 999,
          lastChart: 999,
          certification: null,
          distribution: 'own',
          reissues: 0,
        },
      ],
    }
    const awarded = awardAchievements(structuredClone(withRelease))
    expect(awarded.achievements).toContain('firstRelease')
    const again = awardAchievements(structuredClone(awarded))
    expect(again.achievements.filter((id) => id === 'firstRelease')).toHaveLength(1)
    expect(newAchievements(awarded)).toHaveLength(0)
  })

  it('keeps achievements across save normalization', () => {
    const legacy = { ...createInitialState(1, 1990) } as Record<string, unknown>
    delete legacy.achievements
    expect(normalizeState(legacy as never).achievements).toEqual([])
    const awarded = awardAchievements({
      ...createInitialState(2, 1990),
      cash: 2_000_000,
    })
    expect(awarded.achievements).toContain('millionaire')
    expect(normalizeState(structuredClone(awarded)).achievements).toContain('millionaire')
  })
})

describe('artist editor', () => {
  it('changes name, genre and region and logs the edit', () => {
    const base = createInitialState(11, 1990)
    const next = updateArtist(base, '  Nova Vee  ', 'electronic', 'asia')
    expect(next.artist.name).toBe('Nova Vee')
    expect(next.artist.genre).toBe('electronic')
    expect(next.artist.homeRegion).toBe('asia')
    expect(next.log[0].key).toBe('log.artistEdited')
    expect(next.log[0].params?.name).toBe('Nova Vee')
  })

  it('rejects a blank name', () => {
    const base = createInitialState(11, 1990)
    expect(updateArtist(base, '   ', 'pop', 'eu')).toBe(base)
  })
})
