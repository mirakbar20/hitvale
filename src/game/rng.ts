export function nextRandom(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0
  let r = Math.imul(t ^ (t >>> 15), 1 | t)
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
  return [((r ^ (r >>> 14)) >>> 0) / 4294967296, t]
}

export function randRange(state: number, min: number, max: number): [number, number] {
  const [r, s] = nextRandom(state)
  return [min + r * (max - min), s]
}

export function randInt(state: number, min: number, max: number): [number, number] {
  const [r, s] = randRange(state, 0, 1)
  return [Math.floor(min + r * (max - min + 1)), s]
}

export function pick<T>(state: number, arr: readonly T[]): [T, number] {
  const [i, s] = randInt(state, 0, arr.length - 1)
  return [arr[i], s]
}
