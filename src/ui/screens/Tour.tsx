import { useState } from 'react'
import {
  FESTIVAL_COST,
  MERCH_RUNS,
  MERCH_TIERS,
  REGIONS,
  TOUR_MAX_STOPS,
  TOUR_TICKET_PRICES,
  TOUR_TRAVEL_COST,
  TOUR_WEEKLY_FIXED,
} from '../../game/data'
import { currentYear } from '../../game/engine'
import type { RegionId } from '../../game/types'
import { useGameActions, useGameState } from '../store'
import { money, num, regionName } from '../format'
import { useT } from '../useLocale'

export function Tour() {
  const game = useGameState()
  const actions = useGameActions()
  const t = useT()

  const [stops, setStops] = useState<RegionId[]>(['ru'])
  const [ticket, setTicket] = useState<number>(TOUR_TICKET_PRICES[1])
  const [merchTier, setMerchTier] = useState(0)
  const [merchQty, setMerchQty] = useState<number>(MERCH_RUNS[1])

  const tour = game.tour
  const year = currentYear(game)
  const festivalUsed = game.lastFestivalYear === year

  function toggleStop(id: RegionId) {
    setStops((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id)
      if (prev.length >= TOUR_MAX_STOPS) return prev
      return [...prev, id]
    })
  }

  const bookingFee = stops.length * TOUR_TRAVEL_COST
  const canBook = !tour && stops.length > 0 && game.cash >= bookingFee

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="eyebrow">{t('tour.eyebrow', { year })}</div>
        <h1>{t('tour.title')}</h1>
        <p className="muted">{t('tour.intro')}</p>
      </section>

      {tour ? (
        <section className="card">
          <div className="row between wrap">
            <div>
              <h3 style={{ marginBottom: 4 }}>{t('tour.active')}</h3>
              <span className="muted tiny">
                {t('tour.stopOf', {
                  index: Math.min(tour.stopIndex + 1, tour.stops.length),
                  total: tour.stops.length,
                  price: money(tour.ticketPrice),
                })}
              </span>
            </div>
            <span className="pill hot">
              {t('tour.attendancePill', {
                count: num(tour.attendance),
                gross: money(tour.gross),
              })}
            </span>
          </div>

          <div className="bar" style={{ margin: '12px 0' }}>
            <i style={{ width: `${(tour.stopIndex / tour.stops.length) * 100}%` }} />
          </div>

          <div className="row between wrap">
            <span className="muted tiny">
              {tour.done
                ? t('tour.done')
                : t('tour.nextCity', {
                    city: tour.stops[tour.stopIndex]
                      ? regionName(tour.stops[tour.stopIndex])
                      : '—',
                  })}
            </span>
            {!tour.done && (
              <button className="danger" onClick={actions.cancelTour}>
                {t('tour.cancel')}
              </button>
            )}
          </div>
          {tour.done && (
            <div className="row" style={{ marginTop: 10 }}>
              <button onClick={actions.cancelTour}>{t('tour.hideResults')}</button>
            </div>
          )}
        </section>
      ) : (
        <section className="card">
          <h3>{t('tour.plan')}</h3>
          <div className="stack">
            <div>
              <div className="muted tiny">{t('tour.cities', { max: TOUR_MAX_STOPS })}</div>
              <div className="row wrap" style={{ marginTop: 6 }}>
                {REGIONS.map((r) => (
                  <button
                    key={r.id}
                    className={stops.includes(r.id) ? 'active' : ''}
                    onClick={() => toggleStop(r.id)}
                  >
                    {regionName(r.id)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="muted tiny">{t('tour.ticketPrice')}</div>
              <div className="row" style={{ marginTop: 6 }}>
                {TOUR_TICKET_PRICES.map((p) => (
                  <button
                    key={p}
                    className={ticket === p ? 'active' : ''}
                    onClick={() => setTicket(p)}
                  >
                    {money(p)}
                  </button>
                ))}
              </div>
            </div>

            <div className="row between wrap">
              <span className="muted tiny">
                {t('tour.booking', {
                  fee: money(bookingFee),
                  weekly: money(TOUR_WEEKLY_FIXED),
                })}
              </span>
              <button className="primary" disabled={!canBook} onClick={() => actions.tour(stops, ticket)}>
                {t('tour.start')}
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="card">
        <h3>{t('tour.merch')}</h3>
        <div className="stack">
          <div className="choice-grid">
            {MERCH_TIERS.map((merch, i) => (
              <button
                key={merch.name}
                className={`choice ${merchTier === i ? 'active' : ''}`}
                onClick={() => setMerchTier(i)}
              >
                <b>{t(`merch.${i}.name`)}</b>
                <small>{t('tour.merchCost', { cost: money(merch.unitCost) })}</small>
                <small>{t('tour.merchPrice', { price: money(merch.price) })}</small>
              </button>
            ))}
          </div>

          <div className="row wrap">
            {MERCH_RUNS.map((q) => (
              <button
                key={q}
                className={merchQty === q ? 'active' : ''}
                onClick={() => setMerchQty(q)}
              >
                {t('tour.qtyPrice', {
                  qty: q,
                  cost: money(q * MERCH_TIERS[merchTier].unitCost),
                })}
              </button>
            ))}
          </div>

          <div className="row between wrap">
            <span className="muted tiny">{t('tour.merchNote')}</span>
            <button
              className="primary"
              disabled={game.cash < merchQty * MERCH_TIERS[merchTier].unitCost}
              onClick={() => actions.merch(merchTier, merchQty)}
            >
              {t('tour.order')}
            </button>
          </div>

          {game.merch.length > 0 && (
            <table>
              <tbody>
                {game.merch.map((m) => {
                  const merchIndex = MERCH_TIERS.findIndex((x) => x.name === m.name)
                  return (
                    <tr key={m.id}>
                      <td>{merchIndex >= 0 ? t(`merch.${merchIndex}.name`) : m.name}</td>
                      <td className="right">{t('tour.stock', { count: num(m.stock) })}</td>
                      <td className="right">{t('tour.sold', { count: num(m.sold) })}</td>
                      <td className="right">
                        <span className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            className="tiny-btn"
                            onClick={() => actions.setMerchPrice(m.id, m.price - 2)}
                          >
                            −
                          </button>
                          {money(m.price)}
                          <button
                            className="tiny-btn"
                            onClick={() => actions.setMerchPrice(m.id, m.price + 2)}
                          >
                            +
                          </button>
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="card">
        <h3>{t('tour.festival')}</h3>
        <div className="stack">
          <p className="muted tiny" style={{ margin: 0 }}>
            {t('tour.festivalDesc', { cost: money(FESTIVAL_COST) })}
          </p>
          <div className="row between wrap">
            <span className="muted tiny">
              {festivalUsed ? t('tour.festivalUsed') : t('tour.festivalAvailable')}
            </span>
            <button
              className="primary"
              disabled={festivalUsed || game.cash < FESTIVAL_COST || Boolean(tour && !tour.done)}
              onClick={actions.festival}
            >
              {t('tour.festivalRun', { cost: money(FESTIVAL_COST) })}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
