import { eraForYear } from '../game/eras'
import type { GameState } from '../game/types'

export type SlotId = 1 | 2 | 3
export const SLOT_IDS: SlotId[] = [1, 2, 3]

export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export interface SlotSummary {
  id: SlotId
  empty: boolean
  artist?: string
  year?: number
  week?: number
  cash?: number
  eraId?: string
}

export function slotKey(id: SlotId): string {
  return `hitvale-slot-${id}`
}

export function parseSave(raw: string | null): GameState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as GameState
    if (parsed && typeof parsed.week === 'number' && parsed.artist) return parsed
  } catch {
    /* corrupt save */
  }
  return null
}

export function readSlot(storage: StorageLike, id: SlotId): GameState | null {
  try {
    return parseSave(storage.getItem(slotKey(id)))
  } catch {
    return null
  }
}

export function writeSlot(storage: StorageLike, id: SlotId, game: GameState): void {
  try {
    storage.setItem(slotKey(id), JSON.stringify(game))
  } catch {
    /* storage full or disabled */
  }
}

export function deleteSlot(storage: StorageLike, id: SlotId): void {
  try {
    storage.removeItem(slotKey(id))
  } catch {
    /* ignore */
  }
}

export function summarize(game: GameState): Omit<SlotSummary, 'id'> {
  const year = game.startYear + Math.floor((Math.max(1, game.week) - 1) / 52)
  return {
    empty: false,
    artist: game.artist.name,
    year,
    week: game.week,
    cash: game.cash,
    eraId: eraForYear(year).id,
  }
}

export function readSlotSummaries(storage: StorageLike): SlotSummary[] {
  return SLOT_IDS.map((id) => {
    const game = readSlot(storage, id)
    return game ? { id, ...summarize(game) } : { id, empty: true }
  })
}

export function firstEmptySlot(storage: StorageLike): SlotId {
  const free = SLOT_IDS.find((id) => !readSlot(storage, id))
  return free ?? 1
}

export function activeSlot(storage: StorageLike): SlotId | null {
  try {
    const raw = storage.getItem('hitvale-active-slot')
    if (raw === '1' || raw === '2' || raw === '3') return Number(raw) as SlotId
  } catch {
    /* ignore */
  }
  return null
}

export function setActiveSlot(storage: StorageLike, id: SlotId | null): void {
  try {
    if (id === null) storage.removeItem('hitvale-active-slot')
    else storage.setItem('hitvale-active-slot', String(id))
  } catch {
    /* ignore */
  }
}
