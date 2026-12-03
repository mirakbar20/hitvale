import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  createInitialState,
  currentEra,
  releaseProject,
  reissueRelease,
  startCampaign,
  startProject,
  workWeek,
} from '../src/game/engine'
import { PUBLISHER_ADVANCE, PUBLISHER_CUT, PUBLISHER_REACH, REISSUE_COOLDOWN_WEEKS } from '../src/game/data'

function readyProject(seed = 3) {
  let s = createInitialState(seed, 1990)
  s = startProject(s, 'M3', 3, 2, 1)
  for (let i = 0; i < 3; i += 1) s = workWeek(s)
  return s
}

describe('distribution', () => {
  it('own distribution charges only release cost', () => {
    const s = readyProject()
    const released = releaseProject(s, 'album', 'cd', 12, 'own')
    expect(released.cash).toBe(s.cash - 1500)
  })

  it('publisher pays an advance but keeps a share', () => {
    const s = readyProject()
    const released = releaseProject(s, 'album', 'cd', 12, 'publisher')
    expect(released.cash).toBe(s.cash - 1500 + PUBLISHER_ADVANCE)
    expect(released.releases[0].distribution).toBe('publisher')
  })

  it('publisher releases sell more units but earn less per unit', () => {
    const own = advanceWeek(releaseProject(readyProject(9), 'album', 'cd', 12, 'own'))
    const pub = advanceWeek(releaseProject(readyProject(9), 'album', 'cd', 12, 'publisher'))
    expect(pub.releases[0].lastWeekSold).toBeGreaterThan(own.releases[0].lastWeekSold)
    const ownPerUnit = own.lastSales / own.releases[0].lastWeekSold
    const pubPerUnit = pub.lastSales / pub.releases[0].lastWeekSold
    expect(pubPerUnit).toBeLessThan(ownPerUnit)
    expect(PUBLISHER_REACH).toBeGreaterThan(1)
    expect(PUBLISHER_CUT).toBeGreaterThan(0)
  })
})

describe('campaigns', () => {
  it('spends budget and registers an active campaign', () => {
    const s = createInitialState(11, 1990)
    const withCampaign = startCampaign(s, 'eu', 0)
    expect(withCampaign.campaigns).toHaveLength(1)
    expect(withCampaign.campaigns[0].region).toBe('eu')
    expect(withCampaign.cash).toBe(s.cash - 2000)
  })

  it('campaigns expire after their duration', () => {
    let s = createInitialState(11, 1990)
    s = startCampaign(s, 'eu', 0)
    for (let i = 0; i < 4; i += 1) s = advanceWeek(s)
    expect(s.campaigns).toHaveLength(0)
  })

  it('campaign boosts sales in the targeted region only', () => {
    const base = readyProject(13)
    const released = { ...releaseProject(base, 'album', 'cd', 12, 'own'), cash: 50000 }

    const plain = advanceWeek(released)
    let boosted = startCampaign(released, 'us', 2)
    expect(boosted.campaigns).toHaveLength(1)
    boosted = advanceWeek(boosted)

    expect(boosted.releases[0].unitsByRegion.us).toBeGreaterThan(
      plain.releases[0].unitsByRegion.us,
    )
    expect(boosted.releases[0].unitsByRegion.latam).toBe(
      plain.releases[0].unitsByRegion.latam,
    )
  })

  it('refuses campaign when cash is insufficient', () => {
    const s = { ...createInitialState(11, 1990), cash: 100 }
    expect(startCampaign(s, 'eu', 2)).toBe(s)
  })
})

describe('reissues', () => {
  function agedRelease(seed = 5) {
    let s = readyProject(seed)
    s = releaseProject(s, 'album', 'cd', 12, 'own')
    for (let i = 0; i < REISSUE_COOLDOWN_WEEKS + 1; i += 1) s = advanceWeek(s)
    return s
  }

  it('rejects reissue before cooldown', () => {
    const s = readyProject(5)
    const released = releaseProject(s, 'album', 'cd', 12, 'own')
    expect(reissueRelease(released, released.releases[0].id)).toBe(released)
  })

  it('reissues eligible release and resets weeks on market', () => {
    let s = agedRelease()
    const rel = s.releases[0]
    s = { ...s, cash: 50000 }
    if (!rel.certification && rel.totalSold < 3000) {
      s.releases[0].totalSold = 5000
    }
    const before = s.cash
    const after = reissueRelease(s, rel.id)
    expect(after.releases[0].weeksOnMarket).toBe(0)
    expect(after.releases[0].reissues).toBe(1)
    expect(after.cash).toBeLessThan(before)
  })

  it('caps reissues at two', () => {
    let s = agedRelease()
    s = { ...s, cash: 500000 }
    s.releases[0].totalSold = 5000
    s = reissueRelease(s, s.releases[0].id)
    s.releases[0].totalSold = 5000
    s.releases[0].weeksOnMarket = REISSUE_COOLDOWN_WEEKS
    s = reissueRelease(s, s.releases[0].id)
    expect(s.releases[0].reissues).toBe(2)
    s.releases[0].weeksOnMarket = REISSUE_COOLDOWN_WEEKS
    const blocked = reissueRelease(s, s.releases[0].id)
    expect(blocked).toBe(s)
  })

  it('rejects sales volume too low for reissue', () => {
    let s = agedRelease(17)
    s = { ...s, cash: 50000 }
    s.releases[0].totalSold = 100
    s.releases[0].certification = null
    expect(reissueRelease(s, s.releases[0].id)).toBe(s)
  })
})

describe('save migration', () => {
  it('survives a long run with all M3 features', () => {
    let s = readyProject(21)
    const baseline = s.history.length
    s = releaseProject(s, 'album', 'cd', 12, 'publisher')
    s = startCampaign(s, 'eu', 1)
    for (let i = 0; i < 30; i += 1) s = advanceWeek(s)
    expect(currentEra(s).id).toBe('cd')
    expect(s.history.length).toBe(baseline + 30)
  })
})
