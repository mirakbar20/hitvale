import { describe, expect, it } from 'vitest'
import { createInitialState, eventCandidates, normalizeState, shiftPersona } from '../src/game/engine'
import { NEUTRAL_PERSONA } from '../src/game/player'
import type { GameState } from '../src/game/types'

describe('persona', () => {
  it('starts from the background', () => {
    const pop = createInitialState(1, 1950, 'normal', { age: 24, backgroundId: 'pop' })
    expect(pop.artist.persona.commerce).toBe(75)
    expect(pop.artist.persona.scandal).toBe(40)

    const punk = createInitialState(1, 1950, 'normal', { age: 24, backgroundId: 'punk' })
    expect(punk.artist.persona.scandal).toBe(65)
    expect(punk.artist.persona.commerce).toBe(30)
  })

  it('charges for a shift and moves the opposite axis', () => {
    const state = createInitialState(2, 1950, 'normal', { age: 27, backgroundId: 'punk' })
    state.cash = 50000
    state.week = 1
    const shifted = shiftPersona(state, 'commerce')
    expect(shifted.cash).toBe(47500)
    expect(shifted.artist.persona.commerce).toBe(35)
    expect(shifted.artist.persona.artistry).toBe(57)
    expect(shifted.artist.lastShiftWeek).toBe(1)
    expect(shifted.log[0]?.key).toBe('log.imageShift')
  })

  it('blocks a second shift inside the cooldown but allows it after eight weeks', () => {
    const state = createInitialState(3, 1950, 'normal', { age: 27, backgroundId: 'street' })
    state.cash = 50000
    state.week = 1
    const first = shiftPersona(state, 'commerce')
    expect(shiftPersona(first, 'commerce')).toBe(first)

    first.week = 8
    expect(shiftPersona(first, 'commerce')).toBe(first)

    first.week = 9
    const second = shiftPersona(first, 'commerce')
    expect(second).not.toBe(first)
    expect(second.artist.lastShiftWeek).toBe(9)
  })

  it('requires cash', () => {
    const state = createInitialState(4, 1950, 'normal', { age: 27 })
    state.cash = 100
    expect(shiftPersona(state, 'scandal')).toBe(state)
  })

  it('adds persona-driven events even at zero fame', () => {
    const state = createInitialState(5, 1950, 'normal', { age: 27 })
    state.artist.fame = 0
    state.artist.stats.stress = 0

    state.artist.persona = { ...NEUTRAL_PERSONA, scandal: 75 }
    expect(eventCandidates(state)).toContain('feud')

    state.artist.persona = { ...NEUTRAL_PERSONA, commerce: 75 }
    expect(eventCandidates(state)).toContain('playlist')
  })

  it('normalizes legacy artists without persona data', () => {
    const legacy = { ...createInitialState(6, 1950) } as Record<string, unknown>
    const artist = legacy.artist as Record<string, unknown>
    delete artist.persona
    delete artist.lastShiftWeek
    const normalized = normalizeState(legacy as unknown as GameState)
    expect(normalized.artist.persona).toEqual(NEUTRAL_PERSONA)
    expect(normalized.artist.lastShiftWeek).toBe(0)
  })
})
