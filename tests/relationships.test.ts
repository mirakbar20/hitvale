import { describe, expect, it } from 'vitest'
import {
  campaignCost,
  createInitialState,
  eventCandidates,
  normalizeState,
  resolveEvent,
  talkToNpc,
} from '../src/game/engine'
import { initialRelationships, NPC_COST, npcMultiplier } from '../src/game/relationships'
import type { ArtistEventId, GameState } from '../src/game/types'

function withScene(id: ArtistEventId) {
  const state = createInitialState(10, 2000, 'normal', { age: 27 })
  state.cash = 60000
  state.relationships = {
    producer: 20,
    manager: 20,
    songwriter: 20,
    journalist: 20,
    rival: 20,
    fanRep: 20,
  }
  state.pendingEvent = { id, week: 1 }
  return state
}

describe('relationships', () => {
  it('starts from the background', () => {
    expect(initialRelationships('heir').manager).toBe(10)
    expect(initialRelationships('punk').fanRep).toBe(10)
    expect(initialRelationships('pop').journalist).toBe(8)
    expect(initialRelationships('street').manager).toBe(5)
  })

  it('charges for a meeting and adds affinity', () => {
    const state = createInitialState(1, 1950, 'normal', { age: 27 })
    state.cash = 20000
    state.week = 1
    const next = talkToNpc(state, 'producer')
    expect(next.cash).toBe(20000 - NPC_COST)
    expect(next.relationships.producer).toBe(8)
    expect(next.lastSocialWeek).toBe(1)
    expect(next.log[0]?.key).toBe('log.npcTalk')
  })

  it('allows one meeting per four weeks', () => {
    const state = createInitialState(2, 1950, 'normal', { age: 27 })
    state.cash = 20000
    state.week = 1
    const first = talkToNpc(state, 'manager')
    expect(talkToNpc(first, 'manager')).toBe(first)

    first.week = 4
    expect(talkToNpc(first, 'manager')).toBe(first)

    first.week = 5
    expect(talkToNpc(first, 'manager')).not.toBe(first)
  })

  it('requires cash', () => {
    const state = createInitialState(3, 1950, 'normal', { age: 27 })
    state.cash = 100
    expect(talkToNpc(state, 'rival')).toBe(state)
  })

  it('clamps affinity at 100', () => {
    const state = createInitialState(4, 1950, 'normal', { age: 27 })
    state.cash = 20000
    state.relationships.producer = 98
    const next = talkToNpc(state, 'producer')
    expect(next.relationships.producer).toBe(100)
  })

  it('turns affinity into a multiplier', () => {
    expect(npcMultiplier(-100)).toBeCloseTo(0.8)
    expect(npcMultiplier(0)).toBeCloseTo(1)
    expect(npcMultiplier(100)).toBeCloseTo(1.2)
  })

  it('gives a campaign discount only with a real manager relationship', () => {
    const cold = createInitialState(5, 1950, 'normal', { age: 27 })
    const warm = createInitialState(5, 1950, 'normal', { age: 27 })
    warm.relationships.manager = 50
    expect(campaignCost(warm, 0)).toBeLessThan(campaignCost(cold, 0))
  })

  it('normalizes legacy saves without relationship data', () => {
    const legacy = { ...createInitialState(6, 1950) } as Record<string, unknown>
    delete legacy.relationships
    delete legacy.lastSocialWeek
    const normalized = normalizeState(legacy as unknown as GameState)
    expect(normalized.relationships).toEqual(initialRelationships(normalized.player.backgroundId))
    expect(normalized.lastSocialWeek).toBe(0)
  })

  it('unlocks NPC scenes only after real trust', () => {
    const cold = createInitialState(11, 2000, 'normal', { age: 27 })
    cold.artist.fame = 0
    cold.artist.stats.stress = 0
    expect(eventCandidates(cold)).not.toContain('producer_session')

    const warm = { ...cold, relationships: { ...cold.relationships, producer: 15 } }
    expect(eventCandidates(warm)).toContain('producer_session')
  })

  it('producer session spends cash and builds trust', () => {
    const state = withScene('producer_session')
    const before = state.artist.stats.songwriting
    const next = resolveEvent(state, 0)
    expect(next.cash).toBe(state.cash - 3000)
    expect(next.relationships.producer).toBe(28)
    expect(next.artist.stats.songwriting).toBe(before + 1)
  })

  it('fan delegation grows every segment', () => {
    const state = withScene('fan_delegation')
    const next = resolveEvent(state, 0)
    for (const id of ['teens', 'adults', 'critics', 'underground', 'casual'] as const) {
      expect(next.fans[id]).toBeGreaterThan(state.fans[id])
    }
    expect(next.relationships.fanRep).toBe(28)
  })

  it('refusing a journalist costs trust and adds scandal', () => {
    const state = withScene('journalist_profile')
    const next = resolveEvent(state, 2)
    expect(next.relationships.journalist).toBe(12)
    expect(next.artist.persona.scandal).toBe(state.artist.persona.scandal + 3)
  })
})
