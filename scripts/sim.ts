import { advanceWeek, createInitialState, currentEra, currentYear, releaseProject, startCampaign, startProject, workWeek } from '../src/game/engine'
import type { FormatId } from '../src/game/types'

function bestFormat(year: number): FormatId {
  const era = currentEra({ startYear: year, week: 1 } as never)
  const ids: FormatId[] = ['vinyl', 'cassette', 'cd', 'digital']
  return ids.reduce((best, f) => (era.formatWeight[f] > era.formatWeight[best] ? f : best), 'vinyl')
}

function sim(startYear: number, seed: number, weeks: number) {
  let s = createInitialState(seed, startYear)
  const rows: string[] = []
  let lastYear = -1

  for (let w = 0; w < weeks; w += 1) {
    if (!s.project && s.cash > 6000) {
      const rich = s.cash > 60000
      s = startProject(s, `Проект ${w}`, 6, rich ? 2 : 1, s.cash > 20000 ? 1 : 0)
    }
    if (s.project && !s.project.done) {
      s = workWeek(s)
    } else if (s.project?.done) {
      const era = currentEra(s)
      const f = bestFormat(currentYear(s))
      s = releaseProject(s, 'album', f, era.formatPrice[f])
    } else {
      s = advanceWeek(s)
    }
    if (s.campaigns.length === 0 && s.cash > 12000) {
      s = startCampaign(s, s.artist.homeRegion, 0)
    }
    if (s.gameOver) {
      rows.push(`BANKRUPT at week ${s.week}, year ${currentYear(s)}`)
      break
    }
    if (currentYear(s) !== lastYear) {
      lastYear = currentYear(s)
      const sold = s.releases.reduce((a, r) => a + r.totalSold, 0)
      const rec = Math.round(Object.values(s.recognition).reduce((a, b) => a + b, 0) / 5)
      rows.push(
        `${currentYear(s)} (${currentEra(s).short}) wk${s.week}: $${Math.round(s.cash / 1000)}k rel ${s.releases.length} sold ${sold} rec ${rec}%`,
      )
    }
  }
  return rows
}

for (const year of [1950, 1983, 2010]) {
  console.log(`\n=== ${year} ===`)
  console.log(sim(year, 777, 1040).join('\n'))
}
