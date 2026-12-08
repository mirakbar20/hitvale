import { REGIONS } from '../../game/data'
import { currentEra, currentYear, rivalPressureFor } from '../../game/engine'
import { useGame, useGameActions, useGameState } from '../store'
import { Sparkline, Bars } from '../Charts'
import { ChallengeBanner } from '../components/ChallengeBanner'
import { genreName, logText, money, num, regionName } from '../format'
import { useT } from '../useLocale'

export function Office() {
  const game = useGameState()
  const actions = useGameActions()
  const setTab = useGame((s) => s.setTab)
  const t = useT()
  const era = currentEra(game)
  const year = currentYear(game)

  const topRegion = REGIONS.reduce(
    (best, r) => (game.recognition[r.id] > game.recognition[best.id] ? r : best),
    REGIONS[0],
  )

  const avgRec = REGIONS.reduce((a, r) => a + game.recognition[r.id], 0) / REGIONS.length

  return (
    <div className="stack-lg">
      <section className="hero card">
        <div className="row between wrap">
          <div>
            <div className="eyebrow">
              {t('office.eyebrow', {
                era: `@era.${era.id}.name`,
                year,
                week: game.week,
              })}
            </div>
            <h1>{game.artist.name}</h1>
            <p className="muted">
              {t('office.meta', {
                genre: `@genre.${game.artist.genre}`,
                region: `@region.${game.artist.homeRegion}`,
                top: `@region.${topRegion.id}`,
              })}
            </p>
          </div>
          <button className="primary big" onClick={actions.advance}>
            {t('office.nextWeek')}
          </button>
        </div>
        <div className="row">
          <button id="open-calendar" className="ghost" onClick={() => setTab('calendar')}>
            {t('calendar.open')}
          </button>
        </div>
      </section>

      <ChallengeBanner state={game} />

      <section className="card feed-card">
        <div className="row between wrap">
          <h3>{t('feed.title')}</h3>
          <span className="muted tiny">{t('feed.live')}</span>
        </div>
        {game.feed?.length ? (
          <ul className="feed-list">
            {game.feed.slice(0, 5).map((entry) => (
              <li key={entry.id} className={`feed-item ${entry.tone}`}>
                <span className="feed-dot" aria-hidden="true" />
                <div>
                  <p>{t(entry.key, entry.params)}</p>
                  <small className="muted tiny">{t('feed.week', { week: entry.week })}</small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t('feed.empty')}</p>
        )}
      </section>

      <div className="grid-cards">
        <div className="kpi card">
          <small>{t('office.cash')}</small>
          <b className={game.cash < 0 ? 'neg' : ''}>{money(game.cash)}</b>
          <Sparkline data={game.history} field="cash" height={40} />
        </div>
        <div className="kpi card">
          <small>{t('office.weeklyProfit')}</small>
          <b className={game.lastProfit < 0 ? 'neg' : 'pos'}>
            {game.lastProfit >= 0 ? '+' : ''}
            {money(game.lastProfit)}
          </b>
          <span className="muted tiny">
            {t('office.salesCosts', { sales: money(game.lastSales), costs: money(game.lastCosts) })}
          </span>
          {game.lastTax > 0 && (
            <span className="muted tiny">{t('office.taxIncluded', { tax: money(game.lastTax) })}</span>
          )}
        </div>
        <div className="kpi card">
          <small>{t('office.chartPosition')}</small>
          <b>{game.lastChart ? `#${game.lastChart}` : '—'}</b>
          <span className="muted tiny">{t('office.chartHint')}</span>
        </div>
        <div className="kpi card">
          <small>{t('office.unitsWeek')}</small>
          <b>{num(game.history[game.history.length - 1]?.units ?? 0)}</b>
          <span className="muted tiny">
            {t('office.avgRecognition', { value: avgRec.toFixed(1) })}
          </span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3>{t('office.dynamics')}</h3>
          <div className="stack">
            <Sparkline data={game.history} field="cash" label={t('office.cashLabel')} height={70} />
            <Bars data={game.history} field="sales" label={t('office.salesLabel')} />
            <Bars data={game.history} field="costs" label={t('office.costsLabel')} />
          </div>
        </section>

        <section className="card">
          <h3>{t('office.project')}</h3>
          {game.project ? (
            <div className="stack">
              <div className="row between">
                <b>{game.project.title}</b>
                <span className="pill">
                  {t('office.songsCount', {
                    done: game.project.songs.length,
                    total: game.project.targetSongs,
                  })}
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
                {game.project.done ? t('office.projectReady') : t('office.projectRecording')}
              </p>
              <button className="primary" onClick={() => setTab('project')}>
                {game.project.done ? t('office.releaseIt') : t('office.continueRecording')}
              </button>
            </div>
          ) : (
            <div className="stack">
              <p className="muted" style={{ margin: 0 }}>
                {t('office.noProject')}
              </p>
              <button className="primary" onClick={() => setTab('project')}>
                {t('office.openStudio')}
              </button>
            </div>
          )}
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3>{t('office.recognition')}</h3>
          <table>
            <tbody>
              {REGIONS.map((r) => (
                <tr key={r.id}>
                  <td>{regionName(r.id)}</td>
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
          <h3>{t('office.market')}</h3>
          <p className="muted tiny" style={{ margin: '0 0 10px' }}>
            {t('office.rivalPressure', { percent: Math.round(rivalPressureFor(game) * 100) })}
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
          <h3>{t('office.recent')}</h3>
          <div className="log compact">
            {game.log.slice(0, 6).map((entry, i) => (
              <div key={i} className={entry.kind}>
                <small>{t('common.weekN', { week: entry.week })}</small>
                {logText(entry)}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
