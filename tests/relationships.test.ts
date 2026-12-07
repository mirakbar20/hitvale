import { describe, expect, it } from 'vitest'
import { campaignCost, createInitialState, normalizeState, talkToNpc } from '../src/game/engine'
import { initialRelationships, NPC_COST, npcMultiplier } from '../src/game/relationships'
import type { GameState } from '../src/game/types'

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
})
