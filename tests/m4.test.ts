import { describe, expect, it } from 'vitest'
import {
  advanceWeek,
  cancelTour,
  createInitialState,
  orderMerch,
  runFestival,
  setMerchPrice,
  startTour,
} from '../src/game/engine'
import {
  FESTIVAL_COST,
  MERCH_TIERS,
  TOUR_TICKET_PRICES,
  TOUR_TRAVEL_COST,
  TOUR_WEEKLY_FIXED,
} from '../src/game/data'

function game(state = createInitialState(31, 1990)) {
  return { ...state, cash: 60000 }
}

describe('tours', () => {
  it('books a tour and charges a travel fee per city', () => {
    const s = game()
    const t = startTour(s, ['ru', 'eu'], TOUR_TICKET_PRICES[0])
    expect(t.tour).not.toBeNull()
    expect(t.tour!.stops).toEqual(['ru', 'eu'])
    expect(t.cash).toBe(s.cash - 2 * TOUR_TRAVEL_COST)
  })

  it('rejects empty stops and bad ticket prices', () => {
    const s = game()
    expect(startTour(s, [], 20)).toBe(s)
    expect(startTour(s, ['ru'], 50)).toBe(s)
    expect(startTour(s, ['ru'], 20).tour!.stops).toHaveLength(1)
  })

  it('deduplicates repeated cities', () => {
    const s = game()
    const t = startTour(s, ['ru', 'ru', 'ru'], TOUR_TICKET_PRICES[0])
    expect(t.tour!.stops).toEqual(['ru'])
    expect(t.cash).toBe(s.cash - TOUR_TRAVEL_COST)
  })

  it('plays one city per week and pays concert costs', () => {
    const s = game()
    const home = s.artist.homeRegion
    let t = startTour(s, [home, 'us'], TOUR_TICKET_PRICES[1])
    const cashAfterBooking = t.cash
    t = advanceWeek(t)
    expect(t.tour!.stopIndex).toBe(1)
    expect(t.tour!.attendance).toBeGreaterThan(0)
    expect(t.tour!.gross).toBeGreaterThan(0)
    expect(t.cash).not.toBe(cashAfterBooking)
    expect(t.artist.stats.energy).toBeLessThan(s.artist.stats.energy)
  })

  it('completes after the last stop and stops generating income', () => {
    const s = game()
    let t = startTour(s, [s.artist.homeRegion], TOUR_TICKET_PRICES[2])
    t = advanceWeek(t)
    expect(t.tour!.done).toBe(true)
    expect(t.tour!.gross).toBeGreaterThan(TOUR_WEEKLY_FIXED)
    const afterDone = advanceWeek(t)
    expect(afterDone.tour!.attendance).toBe(t.tour!.attendance)
    expect(afterDone.tour!.gross).toBe(t.tour!.gross)
  })

  it('cancels an active tour without refunding the booking fee', () => {
    const s = game()
    const t = startTour(s, [s.artist.homeRegion, 'eu'], TOUR_TICKET_PRICES[0])
    const c = cancelTour(t)
    expect(c.tour).toBeNull()
    expect(c.cash).toBe(t.cash)
    expect(cancelTour(c)).toBe(c)
  })

  it('dismisses finished tour results', () => {
    const s = game()
    let t = startTour(s, [s.artist.homeRegion], TOUR_TICKET_PRICES[0])
    t = advanceWeek(t)
    expect(t.tour!.done).toBe(true)
    const closed = cancelTour(t)
    expect(closed.tour).toBeNull()
  })
})

describe('merch', () => {
  it('orders stock and charges production cost', () => {
    const s = game()
    const m = orderMerch(s, 0, 250)
    expect(m.merch).toHaveLength(1)
    expect(m.merch[0].stock).toBe(250)
    expect(m.cash).toBe(s.cash - 250 * MERCH_TIERS[0].unitCost)
  })

  it('restocks an existing line instead of duplicating it', () => {
    const s = game()
    let m = orderMerch(s, 1, 500)
    m = orderMerch(m, 1, 250)
    expect(m.merch).toHaveLength(1)
    expect(m.merch[0].stock).toBe(750)
  })

  it('refuses orders without enough cash', () => {
    const s = { ...createInitialState(31, 1990), cash: 10 }
    expect(orderMerch(s, 0, 250)).toBe(s)
  })

  it('sells stock every week and adds revenue', () => {
    const s = game()
    const m = orderMerch(s, 0, 250)
    const w = advanceWeek(m)
    expect(w.merch[0].sold).toBeGreaterThan(0)
    expect(w.merch[0].stock).toBeLessThan(250)
    expect(w.lastSales).toBeGreaterThan(0)
  })

  it('sells more during an active tour', () => {
    const s = game()
    const withStock = orderMerch(s, 0, 2500)
    const plain = advanceWeek(withStock)
    const touring = advanceWeek(
      startTour(withStock, [s.artist.homeRegion, 'eu', 'us'], TOUR_TICKET_PRICES[0]),
    )
    expect(touring.merch[0].sold).toBeGreaterThan(plain.merch[0].sold)
  })

  it('changes the price and clamps it to a minimum', () => {
    const s = game()
    const m = orderMerch(s, 0, 250)
    const id = m.merch[0].id
    expect(setMerchPrice(m, id, 30).merch[0].price).toBe(30)
    expect(setMerchPrice(m, id, -5).merch[0].price).toBe(1)
    expect(setMerchPrice(m, 'nope', 30)).toBe(m)
  })
})

describe('festival', () => {
  it('charges the fee and boosts recognition everywhere', () => {
    const s = game()
    const f = runFestival(s)
    expect(f.cash).toBe(s.cash - FESTIVAL_COST)
    expect(f.lastFestivalYear).toBe(1990)
    for (const id of Object.keys(f.recognition) as Array<keyof typeof f.recognition>) {
      expect(f.recognition[id]).toBeGreaterThan(s.recognition[id])
    }
    expect(f.artist.fame).toBeGreaterThan(s.artist.fame)
  })

  it('allows only one festival per year', () => {
    const s = game()
    const f = runFestival(s)
    expect(runFestival(f)).toBe(f)
  })

  it('refuses the festival during an active tour or without cash', () => {
    const s = game()
    const touring = startTour(s, ['ru'], TOUR_TICKET_PRICES[0])
    expect(runFestival(touring)).toBe(touring)
    const poor = { ...createInitialState(31, 1990), cash: 100 }
    expect(runFestival(poor)).toBe(poor)
  })
})
