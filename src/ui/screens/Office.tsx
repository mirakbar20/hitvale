import { REGIONS } from '../../game/data'
import { currentEra, currentYear, rivalPressureFor } from '../../game/engine'
import { useGame, useGameActions, useGameState } from '../store'
import { Sparkline, Bars } from '../Charts'
import { money, num, genreName, regionName } from '../format'

export function Office() {
  const game = useGameState()
  const actions = useGameActions()
  const setTab = useGame((s) => s.setTab)
  const era = currentEra(game)
  const year = currentYear(game)

  const topRegion = REGIONS.reduce(
    (best, r) => (game.recognition[r.id] > game.recognition[best.id] ? r : best),
    REGIONS[0],
  )

  const avgRec =
    REGIONS.reduce((a, r) => a + game.recognition[r.id], 0) / REGIONS.length

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="row between wrap">
          <div>
            <div className="eyebrow">
              {era.name} · {year} год · неделя {game.week}
            </div>
            <h1>{game.artist.name}</h1>
            <p className="muted">
              {genreName(game.artist.genre)} · домашний регион: {regionName(game.artist.homeRegion)} ·
              главный рынок: {regionName(topRegion.id)}
            </p>
          </div>
          <button className="primary big" onClick={actions.advance}>
            Следующая неделя →
          </button>
        </div>
      </section>

      <div className="grid-cards">
        <div className="kpi card">
          <small>Кэш лейбла</small>
          <b className={game.cash < 0 ? 'neg' : ''}>{money(game.cash)}</b>
          <Sparkline data={game.history} field="cash" height={40} />
        </div>
        <div className="kpi card">
          <small>Прибыль за неделю</small>
          <b className={game.lastProfit < 0 ? 'neg' : 'pos'}>
            {game.lastProfit >= 0 ? '+' : ''}
            {money(game.lastProfit)}
          </b>
          <span className="muted tiny">
            продажи {money(game.lastSales)} · расходы {money(game.lastCosts)}
          </span>
          {game.lastTax > 0 && (
            <span className="muted tiny">в т.ч. налог {money(game.lastTax)}</span>
          )}
        </div>
        <div className="kpi card">
          <small>Позиция в чарте</small>
          <b>{game.lastChart ? `#${game.lastChart}` : '—'}</b>
          <span className="muted tiny">топ-40 по продажам за неделю</span>
        </div>
        <div className="kpi card">
          <small>Продано за неделю</small>
          <b>{num(game.history[game.history.length - 1]?.units ?? 0)}</b>
          <span className="muted tiny">средняя узнаваемость {avgRec.toFixed(1)}%</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3>Динамика</h3>
          <div className="stack">
            <Sparkline data={game.history} field="cash" label="Кэш" height={70} />
            <Bars data={game.history} field="sales" label="Продажи по неделям" />
            <Bars data={game.history} field="costs" label="Расходы по неделям" />
          </div>
        </section>

        <section className="card">
          <h3>Проект</h3>
          {game.project ? (
            <div className="stack">
              <div className="row between">
                <b>{game.project.title}</b>
                <span className="pill">
                  {game.project.songs.length}/{game.project.targetSongs} песен
                </span>
              </div>
              <div className="bar">
                <i
                  style={{
                    width: `${(game.project.songs.length / game.project.targetSongs) * 100}%`,
                  }}
                />
              </div>
              <p className="muted tiny">
                {game.project.done
                  ? 'Проект готов. Пора выпускать релиз.'
                  : 'Запись идёт. Каждая песня занимает неделю.'}
              </p>
              <button className="primary" onClick={() => setTab('project')}>
                {game.project.done ? 'Выпустить релиз' : 'Продолжить запись'}
              </button>
            </div>
          ) : (
            <div className="stack">
              <p className="muted" style={{ margin: 0 }}>
                Нет активного проекта. Начните запись в студии — это главный источник релизов.
              </p>
              <button className="primary" onClick={() => setTab('project')}>
                Открыть студию
              </button>
            </div>
          )}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3>Узнаваемость</h3>
          <table>
            <tbody>
              {REGIONS.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td style={{ width: '45%' }}>
                    <div className="bar">
                      <i style={{ width: `${game.recognition[r.id]}%` }} />
                    </div>
                  </td>
                  <td className="right">{game.recognition[r.id].toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h3>Рынок и конкуренты</h3>
          <p className="muted tiny" style={{ margin: '0 0 10px' }}>
            Соперники отъедают до {Math.round(rivalPressureFor(game) * 100)}% продаж.
          </p>
          <table>
            <tbody>
              {(game.rivals ?? []).map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td className="muted tiny">{genreName(r.genre)}</td>
                  <td style={{ width: '32%' }}>
                    <div className="bar">
                      <i style={{ width: `${r.power}%` }} />
                    </div>
                  </td>
                  <td className="right">{r.power}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h3>Последние события</h3>
          <div className="log compact">
            {game.log.slice(0, 6).map((entry, i) => (
              <div key={i} className={entry.kind}>
                <small>нед. {entry.week}</small>
                {entry.text}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
