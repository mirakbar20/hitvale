import { describe, expect, it } from 'vitest'
import { createInitialState } from '../src/game/engine'
import {
  activeSlot,
  deleteSlot,
  firstEmptySlot,
  readSlot,
  readSlotSummaries,
  setActiveSlot,
  slotKey,
  writeSlot,
  type StorageLike,
} from '../src/ui/saves'

function memory(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

describe('save slots', () => {
  it('starts with three empty slots', () => {
    const storage = memory()
    const slots = readSlotSummaries(storage)
    expect(slots).toHaveLength(3)
    expect(slots.every((s) => s.empty)).toBe(true)
    expect(slots.map((s) => s.id)).toEqual([1, 2, 3])
  })

  it('writes a save and summarizes it', () => {
    const storage = memory()
    const game = createInitialState(777, 1970, 'normal', {
      name: 'Алекс Мор',
      stageName: 'AMOR',
      age: 27,
      backgroundId: 'pop',
    })
    game.week = 1 + 52 * 2 + 5
    game.cash = 123456
    writeSlot(storage, 2, game)

    const restored = readSlot(storage, 2)
    expect(restored?.artist.name).toBe('AMOR')
    expect(restored?.cash).toBe(123456)

    const summary = readSlotSummaries(storage)[1]
    expect(summary.empty).toBe(false)
    expect(summary.artist).toBe('AMOR')
    expect(summary.year).toBe(1972)
    expect(summary.week).toBe(game.week)
    expect(summary.eraId).toBe('cassette')
  })

  it('keeps slots independent', () => {
    const storage = memory()
    writeSlot(storage, 1, createInitialState(1, 1950, 'normal', { name: 'One' }))
    writeSlot(storage, 3, createInitialState(2, 2000, 'normal', { name: 'Three' }))
    const slots = readSlotSummaries(storage)
    expect(slots[0].empty).toBe(false)
    expect(slots[1].empty).toBe(true)
    expect(slots[2].empty).toBe(false)
    expect(slots[2].artist).toBe('Three')
  })

  it('ignores corrupt or foreign data', () => {
    const storage = memory()
    storage.setItem(slotKey(1), '{not json')
    storage.setItem(slotKey(2), JSON.stringify({ hello: 'world' }))
    expect(readSlot(storage, 1)).toBeNull()
    expect(readSlot(storage, 2)).toBeNull()
    expect(readSlotSummaries(storage).every((s) => s.empty)).toBe(true)
  })

  it('deletes a slot without touching the others', () => {
    const storage = memory()
    writeSlot(storage, 1, createInitialState(1, 1950, 'normal'))
    writeSlot(storage, 2, createInitialState(2, 1950, 'normal'))
    deleteSlot(storage, 1)
    expect(readSlot(storage, 1)).toBeNull()
    expect(readSlot(storage, 2)).not.toBeNull()
  })

  it('picks the first free slot and falls back to slot 1', () => {
    const storage = memory()
    expect(firstEmptySlot(storage)).toBe(1)
    writeSlot(storage, 1, createInitialState(1, 1950, 'normal'))
    expect(firstEmptySlot(storage)).toBe(2)
    writeSlot(storage, 2, createInitialState(2, 1950, 'normal'))
    writeSlot(storage, 3, createInitialState(3, 1950, 'normal'))
    expect(firstEmptySlot(storage)).toBe(1)
  })

  it('stores and clears the active slot marker', () => {
    const storage = memory()
    expect(activeSlot(storage)).toBeNull()
    setActiveSlot(storage, 3)
    expect(activeSlot(storage)).toBe(3)
    setActiveSlot(storage, null)
    expect(activeSlot(storage)).toBeNull()
  })
})
