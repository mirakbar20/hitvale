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
import { money, num } from '../format'

export function Tour() {
  const game = useGameState()
  const actions = useGameActions()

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
        <div className="eyebrow">Гастроли · {year}</div>
        <h1>Тур и мерч</h1>
        <p className="muted">
          Концерты приносят живые деньги и повышают узнаваемость, но выматывают артиста. Мерч
          продаётся лучше во время тура.
        </p>
      </section>

      {tour ? (
        <section className="card">
          <div className="row between wrap">
            <div>
              <h3 style={{ marginBottom: 4 }}>Тур идёт</h3>
              <span className="muted tiny">
                Концерт {Math.min(tour.stopIndex + 1, tour.stops.length)} из {tour.stops.length} ·
                билет {money(tour.ticketPrice)}
              </span>
            </div>
            <span className="pill hot">
              {num(tour.attendance)} зрителей · {money(tour.gross)}
            </span>
          </div>

          <div className="bar" style={{ margin: '12px 0' }}>
            <i style={{ width: `${(tour.stopIndex / tour.stops.length) * 100}%` }} />
          </div>

          <div className="row between wrap">
            <span className="muted tiny">
              {tour.done
                ? 'Тур завершён. Можно планировать следующий.'
                : `Следующий город: ${REGIONS.find((r) => r.id === tour.stops[tour.stopIndex])?.name ?? '—'}`}
            </span>
            {!tour.done && (
              <button className="danger" onClick={actions.cancelTour}>
                Отменить тур
              </button>
            )}
          </div>
          {tour.done && (
            <div className="row" style={{ marginTop: 10 }}>
              <button onClick={actions.cancelTour}>Скрыть итоги</button>
            </div>
          )}
        </section>
      ) : (
        <section className="card">
          <h3>Запланировать тур</h3>
          <div className="stack">
            <div>
              <div className="muted tiny">Города (до {TOUR_MAX_STOPS})</div>
              <div className="row wrap" style={{ marginTop: 6 }}>
                {REGIONS.map((r) => (
                  <button
                    key={r.id}
                    className={stops.includes(r.id) ? 'active' : ''}
                    onClick={() => toggleStop(r.id)}
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="muted tiny">Цена билета</div>
              <div className="row" style={{ marginTop: 6 }}>
                {TOUR_TICKET_PRICES.map((p) => (
                  <button key={p} className={ticket === p ? 'active' : ''} onClick={() => setTicket(p)}>
                    {money(p)}
                  </button>
                ))}
              </div>
            </div>

            <div className="row between wrap">
              <span className="muted tiny">
                Бронирование: {money(bookingFee)} · недельные расходы {money(TOUR_WEEKLY_FIXED)}
                /город
              </span>
              <button className="primary" disabled={!canBook} onClick={() => actions.tour(stops, ticket)}>
                Начать тур
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="card">
        <h3>Мерч</h3>
        <div className="stack">
          <div className="choice-grid">
            {MERCH_TIERS.map((t, i) => (
              <button
                key={t.name}
                className={`choice ${merchTier === i ? 'active' : ''}`}
                onClick={() => setMerchTier(i)}
              >
                <b>{t.name}</b>
                <small>себестоимость {money(t.unitCost)}</small>
                <small>цена {money(t.price)}</small>
              </button>
            ))}
          </div>

          <div className="row wrap">
            {MERCH_RUNS.map((q) => (
              <button key={q} className={merchQty === q ? 'active' : ''} onClick={() => setMerchQty(q)}>
                {q} шт · {money(q * MERCH_TIERS[merchTier].unitCost)}
              </button>
            ))}
          </div>

          <div className="row between wrap">
            <span className="muted tiny">Тираж списывается со счёта сразу</span>
            <button
              className="primary"
              disabled={game.cash < merchQty * MERCH_TIERS[merchTier].unitCost}
              onClick={() => actions.merch(merchTier, merchQty)}
            >
              Заказать
            </button>
          </div>

          {game.merch.length > 0 && (
            <table>
              <tbody>
                {game.merch.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td className="right">{num(m.stock)} на складе</td>
                    <td className="right">{num(m.sold)} продано</td>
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
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="card">
        <h3>Свой фестиваль</h3>
        <div className="stack">
          <p className="muted tiny" style={{ margin: 0 }}>
            Раз в год: +4% узнаваемости во всех регионах, +6 к славе. Стоит {money(FESTIVAL_COST)} и
            выматывает артиста.
          </p>
          <div className="row between wrap">
            <span className="muted tiny">
              {festivalUsed ? 'Фестиваль в этом году уже проведён.' : 'Доступен один раз в год.'}
            </span>
            <button
              className="primary"
              disabled={festivalUsed || game.cash < FESTIVAL_COST || Boolean(tour && !tour.done)}
              onClick={actions.festival}
            >
              Провести за {money(FESTIVAL_COST)}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
