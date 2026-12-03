import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  campaignCost,
  createInitialState,
  fireStaff,
  hasStaff,
  hireStaff,
  normalizeState,
  orderMerch,
  releaseProject,
  reissueRelease,
  setPolicy,
  staffSalary,
  startCampaign,
  startProject,
  taxRate,
  workWeek,
} from '../src/game/engine'
import {
  INCOME_TAX,
  REISSUE_COOLDOWN_WEEKS,
  STAFF_ROLES,
  START_CASH,
} from '../src/game/data'

function game(cash = 60000) {
  return { ...createInitialState(41, 1990), cash }
}

function readyProject(seed = 41) {
  let s = game()
  s = startProject(s, 'M5', 3, 1, 1)
  for (let i = 0; i < 3; i += 1) s = workWeek(s)
  return s
}

describe('staff', () => {
  it('hires and fires staff, tracking weekly salary', () => {
    const s = game()
    expect(staffSalary(s)).toBe(0)
    const hired = hireStaff(s, 'promo')
    expect(hasStaff(hired, 'promo')).toBe(true)
    expect(staffSalary(hired)).toBe(STAFF_ROLES.find((r) => r.id === 'promo')!.salary)

    const fired = fireStaff(hired, 'promo')
    expect(hasStaff(fired, 'promo')).toBe(false)
    expect(staffSalary(fired)).toBe(0)
  })

  it('rejects duplicate hires and firing absent staff', () => {
    const s = game()
    const hired = hireStaff(s, 'accountant')
    expect(hireStaff(hired, 'accountant').staff).toHaveLength(1)
    expect(fireStaff(s, 'accountant')).toBe(s)
  })

  it('charges staff salaries every week', () => {
    const s = hireStaff(game(), 'promo')
    const w = advanceWeek(s)
    expect(w.cash).toBeLessThan(s.cash)
    expect(w.lastCosts).toBeGreaterThanOrEqual(STAFF_ROLES.find((r) => r.id === 'promo')!.salary)
  })

  it('promo manager reduces campaign cost', () => {
    const plain = game()
    const withPromo = hireStaff(plain, 'promo')
    expect(campaignCost(plain, 0)).toBe(2000)
    expect(campaignCost(withPromo, 0)).toBe(1600)
    expect(startCampaign(withPromo, 'eu', 0).cash).toBe(withPromo.cash - 1600)
  })

  it('accountant lowers the profit tax', () => {
    const plain = game()
    const withAcc = hireStaff(plain, 'accountant')
    expect(taxRate(plain)).toBe(INCOME_TAX)
    expect(taxRate(withAcc)).toBeCloseTo(INCOME_TAX - 0.05)
    expect(taxRate(withAcc)).toBeLessThan(INCOME_TAX)
  })

  it('staff producer waives the producer advance', () => {
    const plain = game()
    const withProducer = hireStaff(plain, 'producer')
    const a = startProject(plain, 'A', 2, 0, 2)
    const b = startProject(withProducer, 'A', 2, 0, 2)
    expect(plain.cash - a.cash).toBe(3500)
    expect(withProducer.cash - b.cash).toBe(0)
  })

  it('lawyer reduces reissue cost', () => {
    let base = readyProject()
    base = releaseProject(base, 'album', 'cd', 12, 'own')
    for (let i = 0; i < REISSUE_COOLDOWN_WEEKS + 1; i += 1) base = advanceWeek(base)
    base.releases[0].totalSold = 5000
    const cheap = hireStaff(base, 'lawyer')
    const plainCost = base.cash - reissueRelease(base, base.releases[0].id).cash
    const lawyerCost = cheap.cash - reissueRelease(cheap, cheap.releases[0].id).cash
    expect(lawyerCost).toBeLessThan(plainCost)
    expect(lawyerCost).toBe(Math.round(plainCost * 0.7))
  })
})

describe('taxes', () => {
  it('charges income tax only on profitable weeks', () => {
    const s = game()
    const w = advanceWeek(s)
    const taxable = w.lastSales - (w.lastCosts - w.lastTax)
    if (taxable > 0) {
      expect(w.lastTax).toBe(Math.round(taxable * INCOME_TAX))
    } else {
      expect(w.lastTax).toBe(0)
    }
  })

  it('tax is included in reported costs', () => {
    const s = game()
    const w = advanceWeek(s)
    expect(w.lastCosts).toBeGreaterThanOrEqual(w.lastTax)
  })
})

describe('policies', () => {
  it('toggles policies and persists them through save normalization', () => {
    const s = game()
    const withPolicy = setPolicy(s, 'autoMerch', true)
    expect(withPolicy.policies.autoMerch).toBe(true)

    const legacy = { ...s } as Record<string, unknown>
    delete legacy.policies
    const normalized = normalizeState(legacy as never)
    expect(normalized.policies.autoMerch).toBe(false)
  })

  it('autoRest sends the artist to chill and back', () => {
    let s = game()
    s = setPolicy(s, 'autoRest', true)
    s.artist.stats.stress = 90
    s = advanceWeek(s)
    expect(s.artist.mode).toBe('chill')
    s.artist.stats.stress = 0
    s = advanceWeek(s)
    expect(s.artist.mode).toBe('work')
  })

  it('autoMerch orders stock when the warehouse is empty', () => {
    let s = game()
    s = setPolicy(s, 'autoMerch', true)
    s.recognition[s.artist.homeRegion] = 40
    s = advanceWeek(s)
    expect(s.merch.length).toBeGreaterThan(0)
    expect(s.merch[0].stock).toBeGreaterThan(0)
  })

  it('autoPromo starts a campaign when affordable and idle', () => {
    let s = game(30000)
    s = setPolicy(s, 'autoPromo', true)
    s = advanceWeek(s)
    expect(s.campaigns.length).toBe(1)
    expect(s.cash).toBeLessThan(30000)
  })

  it('autoReissue reissues an eligible release', () => {
    let s = readyProject()
    s = releaseProject(s, 'album', 'cd', 12, 'own')
    for (let i = 0; i < REISSUE_COOLDOWN_WEEKS + 1; i += 1) s = advanceWeek(s)
    s.releases[0].totalSold = 5000
    s = setPolicy(s, 'autoReissue', true)
    s = advanceWeek(s)
    expect(s.releases[0].reissues).toBe(1)
  })
})

describe('save migration m5', () => {
  it('normalizes legacy saves missing staff, policies and tax', () => {
    const legacy = { ...createInitialState(7, 1990) } as Record<string, unknown>
    delete legacy.staff
    delete legacy.policies
    delete legacy.lastTax
    const normalized = normalizeState(legacy as never)
    expect(normalized.staff).toEqual([])
    expect(normalized.policies).toBeDefined()
    expect(normalized.lastTax).toBe(0)
  })

  it('starts a new game with full cash and no staff', () => {
    const s = createInitialState(7, 1990)
    expect(s.cash).toBe(START_CASH)
    expect(s.staff).toHaveLength(0)
    expect(s.merch).toHaveLength(0)
  })
})
