import type { BackgroundId, NpcId } from './types'

export type Relationships = Record<NpcId, number>

export const NPCS: NpcId[] = [
  'producer',
  'manager',
  'songwriter',
  'journalist',
  'rival',
  'fanRep',
]

export const NPC_COST = 1200
export const NPC_COOLDOWN = 4
export const NPC_GAIN = 8

export function initialRelationships(backgroundId: BackgroundId): Relationships {
  const rel: Relationships = {
    producer: 0,
    manager: 0,
    songwriter: 0,
    journalist: 0,
    rival: 0,
    fanRep: 0,
  }
  switch (backgroundId) {
    case 'punk':
      rel.fanRep += 10
      rel.rival += 5
      break
    case 'pop':
      rel.journalist += 8
      break
    case 'folk':
      rel.songwriter += 8
      break
    case 'dj':
      rel.producer += 8
      break
    case 'heir':
      rel.manager += 10
      rel.rival += 5
      break
    case 'choir':
      rel.fanRep += 8
      break
    case 'street':
      rel.manager += 5
      break
  }
  return rel
}

export function npcMultiplier(value: number): number {
  return 1 + Math.max(-100, Math.min(100, value)) / 500
}
