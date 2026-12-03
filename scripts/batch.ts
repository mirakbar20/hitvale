import {
  advanceWeek,
  createInitialState,
  currentEra,
  currentYear,
  releaseProject,
  runFestival,
  startCampaign,
  startProject,
  workWeek,
} from '../src/game/engine'
import type { DifficultyId, FormatId, GameState } from '../src/game/types'

function bestFormat(state: GameState): FormatId {
  const era = currentEra(state)
  const ids: FormatId[] = ['vinyl', 'cassette', 'cd', 'digital']
  return ids.reduce((best, f) => (era.formatWeight[f] > era.formatWeight[best] ? f : best), 'vinyl')
}

function playOne(seed: number, startYear: number, difficulty: DifficultyId, weeks: number) {
  let s = createInitialState(seed, startYear, difficulty)
  for (let w = 0; w < weeks; w += 1) {
    if (s.gameOver) break
    if (s.pendingEvent) {
      s = { ...s, pendingEvent: null }
    }
    if (!s.project && s.cash > 6000) {
      const rich = s.cash > 60000
      s = startProject(s, `Проект ${w}`, 6, rich ? 2 : 1, s.cash > 20000 ? 1 : 0)
    }
    if (s.project && !s.project.done) {
      s = workWeek(s)
    } else if (s.project?.done) {
      const era = currentEra(s)
      const f = bestFormat(s)
      s = releaseProject(s, 'album', f, era.formatPrice[f])
    } else {
      s = advanceWeek(s)
    }
    if (s.campaigns.length === 0 && s.cash > 12000) {
      s = startCampaign(s, s.artist.homeRegion, 0)
    }
    if (s.cash > 80000) {
      s = runFestival(s)
    }
  }
  const sold = s.releases.reduce((a, r) => a + r.totalSold, 0)
  const rec = Object.values(s.recognition).reduce((a, b) => a + b, 0) / 5
  return {
    bankrupt: s.gameOver,
    cash: Math.round(s.cash),
    releases: s.releases.length,
    sold,
    recognition: Number(rec.toFixed(1)),
    years: currentYear(s) - startYear,
    awards: s.awards,
  }
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

const RUNS = 20
const WEEKS = 520

for (const difficulty of ['easy', 'normal', 'hard', 'sandbox'] as DifficultyId[]) {
  const results = []
  for (let i = 0; i < RUNS; i += 1) {
    results.push(playOne(1000 + i * 7919, 1950, difficulty, WEEKS))
  }
  const bankrupt = results.filter((r) => r.bankrupt).length
  const cash = results.map((r) => r.cash)
  const sold = results.map((r) => r.sold)
  const rec = results.map((r) => r.recognition)
  console.log(
    `${difficulty.padEnd(8)} | bankrupt ${String(bankrupt).padStart(2)}/${RUNS} | ` +
      `cash med $${Math.round(median(cash) / 1000)}k [${Math.round(Math.min(...cash) / 1000)}k..${Math.round(Math.max(...cash) / 1000)}k] | ` +
      `sold med ${Math.round(median(sold))} | rec med ${median(rec)}% | ` +
      `releases med ${median(results.map((r) => r.releases))}`,
  )
}
